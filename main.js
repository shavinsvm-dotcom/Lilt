'use strict';

const { app, BrowserWindow, ipcMain, protocol, screen, session, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const { Readable } = require('node:stream');

const { createYouTubeCatalog } = require('./lib/youtubeCatalog.cjs');
const { createYouTubeProvider } = require('./lib/youtubeProvider.cjs');
const { createResolver } = require('./lib/resolver.cjs');
const { createMediaCache } = require('./lib/mediaCache.cjs');
const { nodeFetch } = require('./lib/nodeFetch.cjs');
const { createCoverFinder } = require('./lib/coverFinder.cjs');
const lyricsService = require('./lib/lyricsService.cjs');

const APP_SCHEME = 'app';
const APP_HOST = 'lilt';
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
const STATIC_FILES = new Map([
  ['/index.html', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/styles.css', { file: 'styles.css', type: 'text/css; charset=utf-8' }],
  ['/renderer.js', { file: 'renderer.js', type: 'text/javascript; charset=utf-8' }],
  ['/automix.js', { file: 'automix.js', type: 'text/javascript; charset=utf-8' }],
  ['/assets/lilt-mark.png', { file: 'assets/lilt-mark.png', type: 'image/png' }],
  ['/assets/lilt-wordmark.png', { file: 'assets/lilt-wordmark.png', type: 'image/png' }],
  ['/assets/lilt-mark-flat.svg', { file: 'assets/lilt-mark-flat.svg', type: 'image/svg+xml' }],
  ['/assets/lilt-wordmark-flat.svg', { file: 'assets/lilt-wordmark-flat.svg', type: 'image/svg+xml' }],
  ['/assets/lilt-icon.png', { file: 'assets/lilt-icon.png', type: 'image/png' }],
]);

// Must run before app is ready so ES modules, fetch, and media work on app://.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

let servicesPromise = null;
const autoCacheJobs = new Map();
const lyricsCache = new Map();
const proxyStreams = new Map();

function cleanIpcMessage(error, fallback = 'Something went wrong.') {
  let message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  message = message
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^(?:Error:\s*)+/i, '')
    .trim();
  return message || fallback;
}

async function createServices() {
  const baseDir = path.join(app.getPath('userData'), 'Offline', 'Providers');
  const cache = createMediaCache({ baseDir, fetchImpl: nodeFetch });
  await cache.init();

  const catalog = createYouTubeCatalog();
  const provider = createYouTubeProvider();
  const resolver = createResolver({ provider });
  // Cover finder ported from the MusicWebsite repo (Deezer + iTunes Search).
  const coverFinder = createCoverFinder({
    cacheFile: path.join(app.getPath('userData'), 'cover-cache.json'),
  });

  return { cache, catalog, provider, resolver, coverFinder };
}

function ensureServices() {
  if (!servicesPromise) servicesPromise = createServices();
  return servicesPromise;
}

function normalizeTrackInput(track) {
  if (!track || typeof track !== 'object') {
    throw new Error('No track was provided.');
  }
  const id = String(track.providerTrackID || track.id || '').trim();
  if (!/^yt:[A-Za-z0-9_-]{11}$/.test(id)) {
    throw new Error('This track cannot be played.');
  }
  return {
    ...track,
    id,
    providerTrackID: id,
    source: 'youtube',
    title: String(track.title || 'Unknown title'),
    artist: String(track.artist || 'Unknown artist'),
    album: track.album == null || track.album === '' ? null : String(track.album),
    duration: Number.isFinite(Number(track.duration)) ? Number(track.duration) : null,
    artwork: track.artwork || null,
  };
}

function streamFromCache(entry) {
  return {
    url: `${APP_ORIGIN}/offline/${encodeURIComponent(entry.id)}`,
    source: 'cache',
    providerTrackID: entry.id,
    codec: entry.codec || 'aac',
    mimeType: 'audio/mp4',
    isHLS: false,
    expiresAt: null,
    contentLength: entry.bytes || null,
    cached: true,
  };
}

function broadcastCache() {
  return ensureServices().then(async ({ cache }) => {
    const payload = await cache.list();
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send('lilt:cache-changed', payload);
    }
    return payload;
  });
}

// Copy a freshly resolved stream into the local cache without blocking play.
function queueAutoCache(track, stream) {
  if (!stream || stream.isHLS || !/^https?:\/\//i.test(String(stream.url || ''))) return;
  if (autoCacheJobs.has(track.id)) return;

  const job = (async () => {
    const { cache } = await ensureServices();
    if (await cache.get(track.id)) return;
    await cache.download(track, stream, { pinned: false });
    await broadcastCache();
  })();

  autoCacheJobs.set(track.id, job);
  job
    .catch((error) => {
      // A failed background copy only means the next play resolves again.
      console.warn('[cache] auto-cache skipped:', cleanIpcMessage(error));
    })
    .finally(() => {
      autoCacheJobs.delete(track.id);
    });
}

function cachedProxyStream(id) {
  const entry = proxyStreams.get(id);
  if (entry && (!entry.expiresAt || entry.expiresAt - Date.now() > 60000)) return entry.stream;
  return null;
}

async function handleResolve(trackInput) {
  const { cache, resolver } = await ensureServices();
  const track = normalizeTrackInput(trackInput);

  const existing = await cache.get(track.id);
  if (existing) {
    await cache.touch(track.id).catch(() => {});
    return streamFromCache(existing);
  }

  // AutoMix prefetches the next track, so the stream is already warm.
  const prefetched = cachedProxyStream(track.id);
  if (prefetched) {
    return {
      ...prefetched,
      url: `${APP_ORIGIN}/stream/${encodeURIComponent(track.id)}`,
      cached: false,
    };
  }

  const stream = await resolver.resolve(track);
  proxyStreams.set(track.id, {
    stream,
    expiresAt: stream.expiresAt ? Date.parse(stream.expiresAt) : null,
  });
  queueAutoCache(track, stream);
  return {
    ...stream,
    url: `${APP_ORIGIN}/stream/${encodeURIComponent(track.id)}`,
    cached: false,
  };
}

// Lyrics transport for the ported LRCLIB service (desktop/src/js/lyricsService.js
// in the MusicWebsite repo).
async function lyricsTransport(request) {
  const response = await fetch(request.url, {
    method: request.method || 'GET',
    headers: request.headers || {},
    signal: AbortSignal.timeout(request.timeoutMs || 15000),
  });
  return { status: response.status, bodyText: await response.text() };
}

async function fetchLyrics(params) {
  const title = String(params.title || '').trim();
  const artist = String(params.artist || '').trim();
  const album = String(params.album || '').trim();
  const duration = Number(params.duration) > 0 ? Number(params.duration) : null;
  if (!title || !artist) return null;

  const key = `${title.toLowerCase()}|${artist.toLowerCase()}|${album.toLowerCase()}|${Math.round(duration || 0)}`;
  if (lyricsCache.has(key)) return lyricsCache.get(key);

  let record = null;
  try {
    record = await lyricsService.findLyrics(
      { title, artist, album, duration },
      { audioDuration: duration, transport: lyricsTransport },
    );
  } catch (error) {
    console.warn('[lyrics] lookup failed:', cleanIpcMessage(error));
  }

  if (!record) {
    lyricsCache.set(key, null);
    return null;
  }

  // Parse LRCLIB synced lyrics and Lyricsfile YAML in the main process so the
  // renderer gets ready-to-use timed lines.
  const doc = lyricsService.parseDocument({ lyrics: record.syncedLyrics, lyricsFile: record.lyricsfile });
  const lines = (doc.lines || [])
    .map((line) => ({ time: line.timestamp == null ? null : line.timestamp, text: String(line.text || '').trim() }))
    .filter((line) => line.text);
  const payload = {
    id: record.id || null,
    trackName: record.trackName || title,
    artistName: record.artistName || artist,
    albumName: record.albumName || album || null,
    duration: record.duration || null,
    syncedLyrics: record.syncedLyrics || null,
    plainLyrics: record.plainLyrics || lyricsService.lyricsText(record) || null,
    lyricsfile: record.lyricsfile || null,
    instrumental: Boolean(record.instrumental),
    syncLevel: lyricsService.recordSyncLevel(record),
    wordSynced: Boolean(doc.isWordSynced),
    synced: Boolean(doc.isSynced),
    lines,
  };
  lyricsCache.set(key, payload);
  return payload;
}

async function handleCacheDownload(trackInput) {
  const { cache, resolver } = await ensureServices();
  const track = normalizeTrackInput(trackInput);

  let entry = await cache.get(track.id);
  if (entry) {
    if (!entry.pinned) {
      entry = (await cache.setPinned(track.id, true)) || entry;
    }
    await cache.touch(track.id).catch(() => {});
    const payload = await broadcastCache();
    return { ...payload, entry };
  }

  const stream = await resolver.resolve(track);
  entry = await cache.download(track, stream, { pinned: true });
  const payload = await broadcastCache();
  return { ...payload, entry };
}

async function handleCatalog(request = {}) {
  const action = String(request.action || '');
  const params = request.params && typeof request.params === 'object' ? request.params : {};

  if (action === 'cacheList') {
    const { cache } = await ensureServices();
    return cache.list();
  }
  if (action === 'cacheRemove') {
    const { cache } = await ensureServices();
    await cache.remove(String(params.id || ''));
    return broadcastCache();
  }
  if (action === 'cacheClear') {
    const { cache } = await ensureServices();
    await cache.clear();
    return broadcastCache();
  }
  if (action === 'cacheDownload') {
    return handleCacheDownload(params.track);
  }
  if (action === 'resolve') {
    return handleResolve(params.track);
  }
  if (action === 'lyrics') {
    return fetchLyrics(params);
  }
  if (action === 'cover') {
    const { coverFinder } = await ensureServices();
    const artworkURL = await coverFinder.cover({
      title: params.title,
      artist: params.artist,
      album: params.album,
    });
    return { artworkURL: artworkURL || null };
  }
  if (action === 'artistPhoto') {
    const { coverFinder } = await ensureServices();
    const artworkURL = await coverFinder.artistPhoto(params.name);
    return { artworkURL: artworkURL || null };
  }

  const { catalog } = await ensureServices();

  switch (action) {
    case 'search': {
      const query = String(params.query || '').trim();
      if (!query) return { tracks: [], collections: [] };
      return catalog.search(query);
    }
    case 'featured':
      return catalog.home(params.limit || 4);
    case 'collection': {
      const kind = String(params.kind || '').toLowerCase();
      const browseId = String(params.browseId || '').trim();
      if (!browseId) throw new Error('This collection has no id.');
      if (kind === 'artist') return catalog.artist(browseId);
      return catalog.details(browseId, kind);
    }
    case 'track':
      return catalog.track(String(params.trackId || ''));
    case 'radio': {
      const tracks = await catalog.radio(params.trackId, params.limit || 25);
      return { tracks };
    }
    default:
      throw new Error(`Unknown catalog action: ${action || '(none)'}`);
  }
}

async function handleNetRequest(request = {}) {
  const url = String(request.url || '');
  let target;
  try {
    target = new URL(url);
  } catch {
    throw new Error('Invalid URL.');
  }
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    throw new Error('Only http and https URLs are allowed.');
  }

  const method = String(request.method || 'GET').toUpperCase();
  if (!['GET', 'HEAD', 'POST'].includes(method)) {
    throw new Error('Method not allowed.');
  }
  const headers = {};
  if (request.headers && typeof request.headers === 'object') {
    for (const [key, value] of Object.entries(request.headers)) {
      if (typeof value === 'string') headers[key] = value;
    }
  }

  const response = await fetch(target, {
    method,
    headers,
    body: method === 'GET' || method === 'HEAD' ? undefined : request.body == null ? undefined : String(request.body),
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });

  const text = await response.text();
  return {
    ok: response.ok,
    status: response.status,
    statusText: response.statusText,
    text: text.length > 4_000_000 ? text.slice(0, 4_000_000) : text,
  };
}

/* ------------------------------------------------------------------ */
/* YouTube network headers                                             */
/* ------------------------------------------------------------------ */

// Same approach as the reference app: YouTube and googlevideo requests from
// the renderer (including <audio> range requests) get a YouTube Origin and
// Referer, and their responses get permissive CORS headers.
function registerYouTubeNetwork() {
  const filter = { urls: ['*://*.youtube.com/*', '*://*.googlevideo.com/*'] };
  const ses = session.defaultSession;

  ses.webRequest.onBeforeSendHeaders(filter, (details, callback) => {
    const requestHeaders = {};
    for (const [name, value] of Object.entries(details.requestHeaders || {})) {
      const lower = name.toLowerCase();
      if (lower === 'origin' || lower === 'referer') continue;
      requestHeaders[name] = value;
    }
    const origin = details.url.includes('://www.youtube.com/')
      ? 'https://www.youtube.com'
      : 'https://music.youtube.com';
    requestHeaders.Origin = origin;
    requestHeaders.Referer = `${origin}/`;
    callback({ requestHeaders });
  });

  ses.webRequest.onHeadersReceived(filter, (details, callback) => {
    const responseHeaders = { ...(details.responseHeaders || {}) };
    for (const name of Object.keys(responseHeaders)) {
      if (name.toLowerCase().startsWith('access-control-')) delete responseHeaders[name];
    }
    responseHeaders['Access-Control-Allow-Origin'] = ['*'];
    responseHeaders['Access-Control-Allow-Methods'] = ['GET, HEAD, POST, OPTIONS'];
    responseHeaders['Access-Control-Allow-Headers'] = [
      'range, content-type, x-liner-user-agent, x-goog-visitor-id',
    ];
    responseHeaders['Access-Control-Expose-Headers'] = [
      'content-range, content-length, accept-ranges',
    ];
    callback({ responseHeaders });
  });
}

/* ------------------------------------------------------------------ */
/* app:// protocol                                                     */
/* ------------------------------------------------------------------ */

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(String(header || '').trim());
  if (!match) return null;
  let start = match[1] === '' ? null : Number(match[1]);
  let end = match[2] === '' ? null : Number(match[2]);
  if (start === null && end === null) return { invalid: true };
  if (start === null) {
    const suffix = Math.max(0, end);
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else if (end === null || end >= size) {
    end = size - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
    return { invalid: true };
  }
  return { start, end };
}

async function getProxyStream(id, { forceFresh = false } = {}) {
  const now = Date.now();
  const entry = proxyStreams.get(id);
  if (!forceFresh && entry && (!entry.expiresAt || entry.expiresAt - now > 60000)) return entry.stream;

  const { resolver, provider } = await ensureServices();
  // A refused stream can come from a stale visitor token. Get a new one and
  // resolve again instead of reusing it.
  if (forceFresh && provider && typeof provider.resetVisitor === 'function') {
    try {
      provider.resetVisitor();
    } catch (_error) {
      // Ignore visitor reset errors.
    }
  }
  const track = normalizeTrackInput({ providerTrackID: id });
  const fresh = await resolver.resolve(track);
  proxyStreams.set(id, {
    stream: fresh,
    expiresAt: fresh.expiresAt ? Date.parse(fresh.expiresAt) : null,
  });
  return fresh;
}

async function serveProxyAudio(request, encodedId) {
  let id;
  try {
    id = decodeURIComponent(encodedId);
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  if (!/^yt:[A-Za-z0-9_-]{11}$/.test(id)) {
    return new Response('Bad request', { status: 400 });
  }

  const rangeHeader = request.headers.get('range');
  const upstreamHeaders = {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
    Accept: '*/*',
  };
  if (rangeHeader) upstreamHeaders.Range = rangeHeader;

  // A signed audio URL can expire or get refused. Drop it and resolve one
  // fresh URL before giving up, so a stale link does not fail the track.
  let stream = null;
  let upstream = null;
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (!stream) {
      try {
        stream = await getProxyStream(id, { forceFresh: attempt > 0 });
      } catch (error) {
        lastError = error;
        console.warn('[stream] resolve failed:', cleanIpcMessage(error));
      }
    }
    if (!stream) {
      proxyStreams.delete(id);
      continue;
    }
    try {
      upstream = await nodeFetch(stream.url, {
        method: request.method === 'HEAD' ? 'HEAD' : 'GET',
        headers: upstreamHeaders,
        signal: AbortSignal.timeout(10 * 60 * 1000),
      });
    } catch (error) {
      lastError = error;
      console.warn('[stream] upstream fetch failed:', cleanIpcMessage(error));
      upstream = null;
      stream = null;
      proxyStreams.delete(id);
      continue;
    }
    if (upstream.status === 200 || upstream.status === 206) break;

    const status = upstream.status;
    try {
      await upstream.body?.cancel();
    } catch (_error) {
      // Ignore body cleanup errors.
    }
    upstream = null;
    if (status === 403 || status === 404 || status === 410 || status === 429 || status >= 500) {
      lastError = new Error(`YouTube refused the audio stream (HTTP ${status}).`);
      stream = null;
      proxyStreams.delete(id);
      continue;
    }
    return new Response(null, { status });
  }

  if (!upstream) {
    console.warn('[stream] could not open audio:', cleanIpcMessage(lastError || new Error('Stream unavailable')));
    return new Response('Stream unavailable', { status: 502 });
  }

  const headers = {
    'Content-Type': upstream.headers.get('content-type') || stream.mimeType || 'audio/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
  };
  const contentRange = upstream.headers.get('content-range');
  const contentLength = upstream.headers.get('content-length');
  if (contentRange) headers['Content-Range'] = contentRange;
  if (contentLength) headers['Content-Length'] = contentLength;

  if (request.method === 'HEAD' || !upstream.body) {
    try {
      await upstream.body?.cancel();
    } catch (_error) {
      // Ignore body cleanup errors.
    }
    return new Response(null, { status: upstream.status, headers });
  }

  return new Response(upstream.body, { status: upstream.status, headers });
}

async function serveOfflineAudio(request, encodedId) {
  let id;
  try {
    id = decodeURIComponent(encodedId);
  } catch {
    return new Response('Bad request', { status: 400 });
  }

  const { cache } = await ensureServices();
  const filePath = cache.getFilePath(id);
  if (!filePath) return new Response('Not found', { status: 404 });

  let stat;
  try {
    stat = await fsp.stat(filePath);
  } catch {
    return new Response('Not found', { status: 404 });
  }
  if (!stat.isFile()) return new Response('Not found', { status: 404 });

  const baseHeaders = {
    'Content-Type': 'audio/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
  };
  const rangeHeader = request.headers.get('range');

  if (rangeHeader) {
    const range = parseRange(rangeHeader, stat.size);
    if (!range || range.invalid) {
      return new Response(null, {
        status: 416,
        headers: { ...baseHeaders, 'Content-Range': `bytes */${stat.size}` },
      });
    }
    const headers = {
      ...baseHeaders,
      'Content-Range': `bytes ${range.start}-${range.end}/${stat.size}`,
      'Content-Length': String(range.end - range.start + 1),
    };
    if (request.method === 'HEAD') return new Response(null, { status: 206, headers });
    const stream = fs.createReadStream(filePath, { start: range.start, end: range.end });
    return new Response(Readable.toWeb(stream), { status: 206, headers });
  }

  const headers = { ...baseHeaders, 'Content-Length': String(stat.size) };
  if (request.method === 'HEAD') return new Response(null, { status: 200, headers });
  return new Response(Readable.toWeb(fs.createReadStream(filePath)), { status: 200, headers });
}

async function handleAppRequest(request) {
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  if (url.host !== APP_HOST) return new Response('Not found', { status: 404 });

  const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
  if (pathname.startsWith('/offline/')) {
    return serveOfflineAudio(request, pathname.slice('/offline/'.length));
  }
  if (pathname.startsWith('/stream/')) {
    return serveProxyAudio(request, pathname.slice('/stream/'.length));
  }

  const asset = STATIC_FILES.get(pathname);
  if (!asset) return new Response('Not found', { status: 404 });

  try {
    const body = await fsp.readFile(path.join(__dirname, asset.file));
    return new Response(request.method === 'HEAD' ? null : body, {
      status: 200,
      headers: {
        'Content-Type': asset.type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('[app://] failed to serve', asset.file, error.message);
    return new Response('Not found', { status: 404 });
  }
}

/* ------------------------------------------------------------------ */
/* IPC                                                                 */
/* ------------------------------------------------------------------ */

ipcMain.handle('lilt:catalog-request', async (_event, request) => {
  try {
    return await handleCatalog(request);
  } catch (error) {
    throw new Error(cleanIpcMessage(error));
  }
});

ipcMain.handle('lilt:net-request', async (_event, request) => {
  try {
    return await handleNetRequest(request);
  } catch (error) {
    throw new Error(cleanIpcMessage(error));
  }
});

ipcMain.handle('lilt:info', () => ({
  electron: process.versions.electron,
  chrome: process.versions.chrome,
  node: process.versions.node,
}));

ipcMain.handle('lilt:open-external', async (_event, rawUrl) => {
  try {
    const target = new URL(String(rawUrl || ''));
    if (target.protocol !== 'http:' && target.protocol !== 'https:') {
      throw new Error('Only http and https links can be opened.');
    }
    await shell.openExternal(target.toString());
    return true;
  } catch (error) {
    throw new Error(cleanIpcMessage(error));
  }
});

/* ------------------------------------------------------------------ */
/* Window                                                              */
/* ------------------------------------------------------------------ */

function getWindowState(win) {
  return {
    isMaximized: win.isMaximized(),
    isFullScreen: win.isFullScreen(),
    isFocused: win.isFocused(),
  };
}

/* ------------------------------------------------------------------ */
/* Window state                                                        */
/* ------------------------------------------------------------------ */

const WINDOW_DEFAULTS = { width: 1120, height: 720 };
const WINDOW_MIN = { width: 620, height: 440 };

function windowStatePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function readWindowState() {
  try {
    const raw = JSON.parse(fs.readFileSync(windowStatePath(), 'utf8'));
    if (!raw || typeof raw !== 'object') return { ...WINDOW_DEFAULTS };
    const state = { ...WINDOW_DEFAULTS };
    for (const key of ['x', 'y', 'width', 'height']) {
      if (Number.isFinite(Number(raw[key]))) state[key] = Math.round(Number(raw[key]));
    }
    state.width = Math.max(WINDOW_MIN.width, state.width);
    state.height = Math.max(WINDOW_MIN.height, state.height);
    state.maximized = Boolean(raw.maximized);
    if (Number.isFinite(state.x) && Number.isFinite(state.y)) {
      // Only restore a position that still touches a connected display.
      const visible = screen.getAllDisplays().some((display) => {
        const area = display.workArea;
        return (
          state.x + state.width > area.x + 80 &&
          state.x < area.x + area.width - 80 &&
          state.y + 40 > area.y &&
          state.y < area.y + area.height - 40
        );
      });
      if (!visible) {
        delete state.x;
        delete state.y;
      }
    } else {
      delete state.x;
      delete state.y;
    }
    return state;
  } catch (_error) {
    return { ...WINDOW_DEFAULTS };
  }
}

function writeWindowState(win) {
  if (!win || win.isDestroyed() || win.isMinimized()) return;
  const bounds = win.getNormalBounds();
  const payload = {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    maximized: win.isMaximized(),
  };
  fs.promises.mkdir(app.getPath('userData'), { recursive: true })
    .then(() => fs.promises.writeFile(windowStatePath(), JSON.stringify(payload)))
    .catch(() => {});
}

function createWindow() {
  // A transparent frameless window lets CSS draw smooth rounded corners.
  // The black app surface, glass controls, and player are drawn in the page.
  const saved = readWindowState();
  const win = new BrowserWindow({
    x: saved.x,
    y: saved.y,
    width: saved.width,
    height: saved.height,
    minWidth: WINDOW_MIN.width,
    minHeight: WINDOW_MIN.height,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    roundedCorners: false,
    hasShadow: true,
    thickFrame: true,
    title: 'Lilt',
    icon: path.join(__dirname, 'assets', 'lilt-icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.setMenuBarVisibility(false);

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, targetUrl) => {
    if (!targetUrl.startsWith(`${APP_ORIGIN}/`)) event.preventDefault();
  });

  const sendState = () => {
    if (!win.isDestroyed()) {
      win.webContents.send('window:state', getWindowState(win));
    }
  };

  for (const event of [
    'maximize',
    'unmaximize',
    'enter-full-screen',
    'leave-full-screen',
    'focus',
    'blur',
    'restore',
  ]) {
    win.on(event, sendState);
  }

  win.once('ready-to-show', () => {
    if (saved.maximized) win.maximize();
    win.show();
  });

  let saveTimer = 0;
  const scheduleSave = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => writeWindowState(win), 350);
  };
  win.on('resize', scheduleSave);
  win.on('move', scheduleSave);
  win.on('maximize', scheduleSave);
  win.on('unmaximize', scheduleSave);
  win.on('close', () => {
    clearTimeout(saveTimer);
    writeWindowState(win);
  });

  win.loadURL(`${APP_ORIGIN}/index.html`);
}

ipcMain.on('window:minimize', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.minimize();
});

ipcMain.on('window:toggle-maximize', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;
  if (win.isMaximized()) {
    win.unmaximize();
  } else {
    win.maximize();
  }
});

ipcMain.on('window:close', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.close();
});

ipcMain.handle('window:get-state', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  return win ? getWindowState(win) : null;
});

app.setName('Lilt');

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  });

  app.whenReady().then(async () => {
    await ensureServices().catch((error) => {
      console.error('[services] failed to start:', cleanIpcMessage(error));
    });
    protocol.handle(APP_SCHEME, handleAppRequest);
    registerYouTubeNetwork();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
