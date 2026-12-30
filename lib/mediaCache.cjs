'use strict';

const fsp = require('node:fs/promises');
const path = require('node:path');

const CHUNK_SIZE = 1024 * 1024;
const REQUEST_TIMEOUT_MS = 60 * 1000;
const TOTAL_TIMEOUT_MS = 600 * 1000;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 250;
const AUDIO_FILE = 'audio.m4a';
const TEMP_FILE = 'audio.m4a.tmp';
const INDEX_FILE = 'index.json';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isGoogleVideoUrl(url) {
  try {
    return new URL(url).hostname.endsWith('.googlevideo.com');
  } catch {
    return false;
  }
}

function withRangeQuery(url, start, end) {
  const parsed = new URL(url);
  parsed.searchParams.set('range', `${start}-${end}`);
  return parsed.toString();
}

function toIso(value, fallback) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return fallback ? new Date(fallback).toISOString() : new Date().toISOString();
  }
  return date.toISOString();
}

function timeValue(iso) {
  const value = Date.parse(iso || '');
  return Number.isNaN(value) ? 0 : value;
}

function trackIdOf(trackOrId) {
  if (typeof trackOrId === 'string') return trackOrId.trim();
  if (!trackOrId || typeof trackOrId !== 'object') return '';
  return String(
    trackOrId.providerTrackID || trackOrId.providerId || trackOrId.id || trackOrId.key || ''
  ).trim();
}

function safeFolderName(providerTrackID) {
  const safe = String(providerTrackID).replace(/[^a-zA-Z0-9._-]/g, '-');
  return safe && safe !== '.' && safe !== '..' ? safe : `track-${Buffer.from(String(providerTrackID)).toString('hex').slice(0, 24)}`;
}

function parseContentRange(value) {
  const match = /^bytes\s+(\d+)-(\d+)\/(\d+|\*)$/i.exec(String(value || '').trim());
  if (!match) return null;
  return {
    start: Number(match[1]),
    end: Number(match[2]),
    total: match[3] === '*' ? null : Number(match[3]),
  };
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function createMediaCache({ baseDir, fetchImpl = globalThis.fetch, now = () => Date.now() } = {}) {
  if (!baseDir || typeof baseDir !== 'string') {
    throw new TypeError('createMediaCache needs a baseDir');
  }
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('createMediaCache needs a fetch implementation');
  }

  const root = path.resolve(baseDir);
  const indexPath = path.join(root, INDEX_FILE);
  let entries = [];
  let initPromise = null;
  let writeChain = Promise.resolve();
  let tempCounter = 0;
  const inflight = new Map();

  function insideRoot(target) {
    const resolved = path.resolve(target);
    return resolved === root || resolved.startsWith(root + path.sep);
  }

  function absPathFor(entry) {
    if (!entry || !entry.filePath) return null;
    const abs = path.resolve(root, ...String(entry.filePath).split(/[\\/]+/));
    return insideRoot(abs) ? abs : null;
  }

  async function fileExists(abs) {
    if (!abs) return false;
    try {
      const stat = await fsp.stat(abs);
      return stat.isFile();
    } catch {
      return false;
    }
  }

  function normalizeEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id || raw.providerTrackID || raw.providerId || raw.key || '').trim();
    if (!id) return null;

    let rel = raw.filePath || raw.path || '';
    if (path.isAbsolute(rel)) {
      const abs = path.resolve(rel);
      if (!insideRoot(abs)) return null;
      rel = path.relative(root, abs);
    }
    rel = String(rel).replace(/\\/g, '/');
    if (!rel) return null;
    const abs = absPathFor({ filePath: rel });
    if (!abs) return null;

    const created = toIso(raw.createdAt || raw.created || raw.addedAt, now());
    const played = toIso(raw.lastPlayedAt || raw.lastPlayed || created, created);
    const duration = Number(raw.duration);

    return {
      id,
      key: id,
      source: String(raw.source || 'youtube'),
      providerTrackID: id,
      title: String(raw.title || 'Unknown title'),
      artist: String(raw.artist || 'Unknown artist'),
      album: raw.album == null || raw.album === '' ? null : String(raw.album),
      artwork: raw.artwork == null || raw.artwork === '' ? null : String(raw.artwork),
      duration: Number.isFinite(duration) && duration > 0 ? duration : null,
      bytes: Number.isFinite(Number(raw.bytes)) ? Number(raw.bytes) : 0,
      pinned: Boolean(raw.pinned),
      createdAt: created,
      lastPlayedAt: played,
      codec: String(raw.codec || 'aac'),
      isHls: Boolean(raw.isHls || raw.hls),
      filePath: rel,
    };
  }

  function clone(entry) {
    return entry ? { ...entry } : null;
  }

  function computeStats() {
    let bytes = 0;
    let pinnedCount = 0;
    for (const entry of entries) {
      bytes += Number(entry.bytes) || 0;
      if (entry.pinned) pinnedCount += 1;
    }
    return { count: entries.length, pinnedCount, bytes };
  }

  function sortedEntries() {
    return [...entries].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return timeValue(b.createdAt) - timeValue(a.createdAt) || a.id.localeCompare(b.id);
    });
  }

  function snapshot() {
    return { entries: sortedEntries().map(clone), stats: computeStats() };
  }

  function findEntry(trackOrId) {
    const id = trackIdOf(trackOrId);
    if (!id) return null;
    return entries.find((entry) => entry.id === id || entry.key === id || entry.providerTrackID === id) || null;
  }

  async function writeIndexNow(list) {
    await fsp.mkdir(root, { recursive: true });
    tempCounter += 1;
    const tmp = path.join(root, `.${INDEX_FILE}.${process.pid}.${tempCounter}.tmp`);
    const payload = `${JSON.stringify(list, null, 2)}\n`;
    await fsp.writeFile(tmp, payload, 'utf8');
    try {
      await fsp.rename(tmp, indexPath);
    } catch (error) {
      if (error && (error.code === 'EEXIST' || error.code === 'EPERM')) {
        await fsp.rm(indexPath, { force: true });
        await fsp.rename(tmp, indexPath);
      } else {
        await fsp.rm(tmp, { force: true }).catch(() => {});
        throw error;
      }
    }
  }

  function persist() {
    writeChain = writeChain
      .catch(() => {})
      .then(() => writeIndexNow(entries));
    return writeChain;
  }

  async function loadIndex() {
    let text;
    try {
      text = await fsp.readFile(indexPath, 'utf8');
    } catch (error) {
      if (error && error.code === 'ENOENT') return { list: [], repaired: true };
      throw error;
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { list: [], repaired: true };
    }

    const rawList = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed && parsed.entries)
        ? parsed.entries
        : null;
    if (!rawList) return { list: [], repaired: true };

    const kept = [];
    let dropped = false;
    for (const raw of rawList) {
      const entry = normalizeEntry(raw);
      if (!entry) {
        dropped = true;
        continue;
      }
      const abs = absPathFor(entry);
      if (!(await fileExists(abs))) {
        dropped = true;
        continue;
      }
      if (kept.some((item) => item.id === entry.id)) {
        dropped = true;
        continue;
      }
      kept.push(entry);
    }
    return { list: kept, repaired: dropped || !Array.isArray(parsed) };
  }

  async function doInit() {
    await fsp.mkdir(root, { recursive: true });
    const { list } = await loadIndex();
    entries = list;
    await writeIndexNow(entries);
  }

  function ensureInit() {
    if (!initPromise) {
      initPromise = doInit().catch((error) => {
        initPromise = null;
        throw error;
      });
    }
    return initPromise;
  }

  async function fetchChunk(url, start, end, deadline) {
    let lastError = null;
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
      const remaining = deadline - now();
      if (remaining <= 0) {
        const timeout = new Error('Download timed out');
        timeout.code = 'ETIMEDOUT';
        throw timeout;
      }

      let response;
      try {
        const signal = AbortSignal.timeout(Math.max(1, Math.min(REQUEST_TIMEOUT_MS, remaining)));
        // Reference approach: googlevideo chunks use the `range` query parameter
        // and return HTTP 200 with only the requested slice.
        const queryRanged = isGoogleVideoUrl(url);
        const requestUrl = queryRanged ? withRangeQuery(url, start, end) : url;
        const requestHeaders = {
          Accept: '*/*',
          Referer: 'https://music.youtube.com/',
        };
        if (queryRanged) {
          requestHeaders.Origin = 'https://music.youtube.com';
        } else {
          requestHeaders.Range = `bytes=${start}-${end}`;
        }
        response = await fetchImpl(requestUrl, {
          method: 'GET',
          headers: requestHeaders,
          redirect: 'follow',
          signal,
        });

        if (response.status !== 200 && response.status !== 206) {
          if (response.body && typeof response.body.cancel === 'function') {
            await response.body.cancel().catch(() => {});
          }
          const error = new Error(
            response.status === 403
              ? 'The audio server refused the download (HTTP 403)'
              : `The audio server returned HTTP ${response.status}`
          );
          error.status = response.status;
          throw error;
        }

        const buffer = Buffer.from(await response.arrayBuffer());
        if (!buffer.length) throw new Error('The audio server returned no data');

        const headers = response.headers;
        const contentRange = parseContentRange(headers.get('content-range'));
        const headerLength = Number(headers.get('content-length'));
        return {
          status: response.status,
          buffer,
          contentRange,
          queryRanged,
          headerLength: Number.isFinite(headerLength) && headerLength > 0 ? headerLength : null,
          attempts: attempt,
        };
      } catch (error) {
        lastError = error;
        if (attempt < MAX_RETRIES) {
          const pause = Math.min(RETRY_DELAY_MS * attempt, Math.max(0, deadline - now()));
          if (pause > 0) await sleep(pause);
        }
      }
    }
    const reason = lastError && lastError.message ? lastError.message : 'unknown error';
    const wrapped = new Error(`Download failed after ${MAX_RETRIES} attempts: ${reason}`);
    wrapped.cause = lastError;
    throw wrapped;
  }

  async function fetchProgressive(url, tempPath, stream, onProgress) {
    const deadline = now() + TOTAL_TIMEOUT_MS;
    let total =
      Number.isFinite(Number(stream.contentLength)) && Number(stream.contentLength) > 0
        ? Number(stream.contentLength)
        : null;
    let received = 0;
    let handle = null;
    let lastReported = -1;

    const report = (force = false) => {
      if (typeof onProgress !== 'function') return;
      const percent = total ? Math.min(100, Math.round((received / total) * 100)) : null;
      if (!force && percent !== null && percent === lastReported) return;
      lastReported = percent === null ? lastReported : percent;
      try {
        onProgress({ received, total, percent });
      } catch {
        // Progress callbacks must never break a download.
      }
    };

    try {
      handle = await fsp.open(tempPath, 'w');
      for (;;) {
        if (total !== null && received >= total) break;
        const start = received;
        const end = start + CHUNK_SIZE - 1;
        const result = await fetchChunk(url, start, end, deadline);
        const { status, buffer, contentRange, headerLength } = result;
        // queryRanged 200 responses carry only the requested slice.

        if (status === 200) {
          if (result.queryRanged) {
            const slice = total !== null ? Math.min(CHUNK_SIZE, total - start) : CHUNK_SIZE;
            if (!buffer.length) throw new Error('The audio server returned no data');
            if (buffer.length > slice) {
              throw new Error('The audio server returned more bytes than requested');
            }
            if (total !== null && buffer.length < slice) {
              throw new Error('The audio server returned an incomplete range');
            }
            await handle.write(buffer, 0, buffer.length);
            received += buffer.length;
            if (total === null && buffer.length < CHUNK_SIZE) total = received;
            report(total !== null && received >= total);
            if (total === null && buffer.length < CHUNK_SIZE) break;
            if (total !== null && received >= total) break;
            continue;
          }
          if (start > 0) {
            throw new Error('The audio server ignored the range request');
          }
          const expected = headerLength || total || buffer.length;
          if (buffer.length < expected) {
            throw new Error(
              `Incomplete download: received ${buffer.length} of ${expected} bytes`
            );
          }
          await handle.write(buffer, 0, buffer.length);
          received = buffer.length;
          total = Math.max(expected, buffer.length);
          report(true);
          break;
        }

        // Partial content. Check that the server returned the requested slice.
        if (contentRange) {
          if (contentRange.start !== start) {
            throw new Error('The audio server returned an unexpected byte range');
          }
          const expectedChunk = contentRange.end - contentRange.start + 1;
          if (buffer.length > expectedChunk) {
            throw new Error('The audio server returned more bytes than requested');
          }
          if (contentRange.total !== null) {
            if (total !== null && total !== contentRange.total) {
              throw new Error('The audio server changed the total file size during download');
            }
            total = contentRange.total;
          }
        } else if (total === null && headerLength) {
          total = start + headerLength;
        }

        await handle.write(buffer, 0, buffer.length);
        received += buffer.length;

        if (total === null && buffer.length < CHUNK_SIZE) {
          total = received;
        }
        if (total !== null && received > total) {
          throw new Error('The audio server sent more bytes than the file size');
        }
        report(false);

        if (total === null) {
          // The server did not tell us the total size. Keep requesting until a
          // short chunk arrives, then treat what we have as the full file.
          if (buffer.length < CHUNK_SIZE) break;
        } else if (received >= total) {
          break;
        }
      }

      await handle.sync();
      await handle.close();
      handle = null;

      if (received <= 0) throw new Error('The downloaded audio file is empty');
      if (total !== null && received < total) {
        throw new Error(`Incomplete download: received ${received} of ${total} bytes`);
      }
      report(true);
      return { bytes: received, total };
    } catch (error) {
      if (handle) await handle.close().catch(() => {});
      throw error;
    }
  }

  async function downloadNew(track, stream, { pinned = false, onProgress } = {}) {
    const id = trackIdOf(track);
    if (!id) throw new Error('A track with a provider ID is needed to cache audio');
    if (!stream || typeof stream !== 'object') throw new Error('A resolved stream is needed to cache audio');
    if (stream.isHLS) throw new Error('Only progressive audio can be cached');
    if (typeof stream.url !== 'string' || !/^https?:\/\//i.test(stream.url)) {
      throw new Error('Only progressive audio can be cached');
    }

    const folderName = safeFolderName(id);
    const folderPath = path.join(root, folderName);
    if (!insideRoot(folderPath)) throw new Error('Invalid cache path');
    const tempPath = path.join(folderPath, TEMP_FILE);
    const finalPath = path.join(folderPath, AUDIO_FILE);

    await fsp.mkdir(folderPath, { recursive: true });
    await fsp.rm(tempPath, { force: true });

    let downloaded;
    try {
      downloaded = await fetchProgressive(stream.url, tempPath, stream, onProgress);
    } catch (error) {
      await fsp.rm(tempPath, { force: true }).catch(() => {});
      await fsp.rmdir(folderPath).catch(() => {});
      throw error;
    }

    try {
      await fsp.rm(finalPath, { force: true });
      await fsp.rename(tempPath, finalPath);
      const stat = await fsp.stat(finalPath);
      const expected = Number.isFinite(Number(stream.contentLength)) && Number(stream.contentLength) > 0
        ? Number(stream.contentLength)
        : downloaded.total;
      if (expected && stat.size < expected) {
        throw new Error(`Incomplete download: saved ${stat.size} of ${expected} bytes`);
      }
      if (!stat.size) throw new Error('The downloaded audio file is empty');
    } catch (error) {
      await fsp.rm(tempPath, { force: true }).catch(() => {});
      await fsp.rm(finalPath, { force: true }).catch(() => {});
      await fsp.rmdir(folderPath).catch(() => {});
      throw error;
    }

    const timestamp = new Date(now()).toISOString();
    const durationValue = Number(track.duration);
    const entry = normalizeEntry({
      id,
      source: track.source || 'youtube',
      title: track.title || 'Unknown title',
      artist: track.artist || 'Unknown artist',
      album: track.album == null || track.album === '' ? null : track.album,
      artwork: track.artwork == null || track.artwork === '' ? null : track.artwork,
      duration: Number.isFinite(durationValue) && durationValue > 0 ? durationValue : null,
      bytes: (await fsp.stat(finalPath)).size,
      pinned: Boolean(pinned),
      createdAt: timestamp,
      lastPlayedAt: timestamp,
      codec: stream.codec || 'aac',
      isHls: false,
      filePath: `${folderName}/${AUDIO_FILE}`,
    });

    entries = entries.filter((item) => item.id !== id);
    entries.push(entry);
    await persist();
    return clone(entry);
  }

  async function download(track, stream, options = {}) {
    await ensureInit();
    const { pinned = false, onProgress } = options;
    const id = trackIdOf(track);
    if (!id) throw new Error('A track with a provider ID is needed to cache audio');

    let existing = findEntry(id);
    if (existing) {
      existing.lastPlayedAt = new Date(now()).toISOString();
      if (pinned && !existing.pinned) existing.pinned = true;
      await persist();
      return clone(existing);
    }

    if (inflight.has(id)) {
      const shared = inflight.get(id);
      await shared;
      existing = findEntry(id);
      if (existing) {
        existing.lastPlayedAt = new Date(now()).toISOString();
        if (pinned && !existing.pinned) existing.pinned = true;
        await persist();
        return clone(existing);
      }
      throw new Error('The download finished without a cache entry');
    }

    const job = downloadNew(track, stream, { pinned, onProgress });
    inflight.set(id, job);
    try {
      return await job;
    } finally {
      if (inflight.get(id) === job) inflight.delete(id);
    }
  }

  async function init() {
    return ensureInit();
  }

  async function list() {
    await ensureInit();
    return snapshot();
  }

  async function stats() {
    await ensureInit();
    return computeStats();
  }

  async function get(providerTrackID) {
    await ensureInit();
    const entry = findEntry(providerTrackID);
    if (!entry) return null;
    if (!(await fileExists(absPathFor(entry)))) {
      entries = entries.filter((item) => item.id !== entry.id);
      await persist();
      return null;
    }
    return clone(entry);
  }

  async function touch(trackOrId) {
    await ensureInit();
    const entry = findEntry(trackOrId);
    if (!entry) return;
    entry.lastPlayedAt = new Date(now()).toISOString();
    await persist();
  }

  async function setPinned(providerTrackID, pinned) {
    await ensureInit();
    const entry = findEntry(providerTrackID);
    if (!entry) return null;
    entry.pinned = Boolean(pinned);
    await persist();
    return clone(entry);
  }

  async function remove(providerTrackID) {
    await ensureInit();
    const entry = findEntry(providerTrackID);
    if (!entry) return false;
    const abs = absPathFor(entry);
    if (abs) {
      const folder = path.dirname(abs);
      if (insideRoot(folder) && folder !== root) {
        await fsp.rm(folder, { recursive: true, force: true });
      } else {
        await fsp.rm(abs, { force: true });
      }
    }
    entries = entries.filter((item) => item.id !== entry.id);
    await persist();
    return true;
  }

  async function clear() {
    await ensureInit();
    const dirs = new Set();
    for (const entry of entries) {
      const abs = absPathFor(entry);
      if (abs) {
        const folder = path.dirname(abs);
        if (insideRoot(folder) && folder !== root) dirs.add(folder);
      }
    }
    for (const dir of dirs) {
      await fsp.rm(dir, { recursive: true, force: true });
    }
    // Remove any orphaned folders or temp files left by interrupted downloads.
    try {
      const children = await fsp.readdir(root, { withFileTypes: true });
      for (const child of children) {
        if (child.name === INDEX_FILE || child.name.startsWith(`.${INDEX_FILE}.`)) continue;
        const target = path.join(root, child.name);
        if (!insideRoot(target)) continue;
        if (child.isDirectory()) {
          await fsp.rm(target, { recursive: true, force: true });
        } else if (child.name.endsWith('.tmp')) {
          await fsp.rm(target, { force: true });
        }
      }
    } catch (error) {
      if (!error || error.code !== 'ENOENT') throw error;
    }
    entries = [];
    await persist();
    return { entries: [], stats: { count: 0, pinnedCount: 0, bytes: 0 } };
  }

  function getFilePath(providerTrackID) {
    const entry = findEntry(providerTrackID);
    if (!entry) return null;
    return absPathFor(entry);
  }

  return {
    baseDir: root,
    indexPath,
    init,
    list,
    stats,
    get,
    download,
    touch,
    setPinned,
    remove,
    clear,
    getFilePath,
  };
}

module.exports = { createMediaCache, formatBytes };
