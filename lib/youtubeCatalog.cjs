'use strict';

/**
 * YouTube Music catalog for Lilt.
 *
 * Talks to YouTube Music's InnerTube API from the main process and turns the
 * deeply nested responses into the small Track / Collection objects the
 * renderer uses. No API key or external dependency is needed.
 */

const INNERTUBE_HOST = 'https://music.youtube.com/youtubei/v1/';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const PROFILES = {
  WEB_REMIX: {
    client: { clientName: 'WEB_REMIX', clientVersion: '1.20241127.01.00', hl: 'en', gl: 'US' },
    headerName: '67',
    origin: 'https://music.youtube.com',
  },
  WEB: {
    client: { clientName: 'WEB', clientVersion: '2.20241127.01.00', hl: 'en', gl: 'US' },
    headerName: '1',
    origin: 'https://www.youtube.com',
  },
};

// InnerTube filter params for search. The song filter is the important one;
// the others let search return albums, artists and playlists too.
const SEARCH_FILTERS = {
  songs: 'EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D',
  albums: 'EgWKAQIYAWoKEAkQChAFEAMQBA%3D%3D',
  artists: 'EgWKAQIgAWoKEAkQChAFEAMQBA%3D%3D',
  playlists: 'EgWKAQIoAWoKEAkQChAFEAMQBA%3D%3D',
};

const TYPE_WORDS = new Set(['song', 'video', 'album', 'single', 'ep', 'playlist', 'artist', 'mix']);
const COLLECTION_KINDS = new Set([
  'album',
  'single',
  'ep',
  'playlist',
  'artist',
  'mix',
  'podcast',
  'audiobook',
  'other',
]);
const DURATION_RE = /^\d{1,2}:\d{2}(?::\d{2})?$/;
const COUNT_RE = /^\d[\d.,]*\s*(?:[KMBT](?:\+)?\s*)?(?:views?|plays?|monthly audience|subscribers?)$/i;
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function walk(node, visit) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) walk(item, visit);
    return;
  }
  for (const key of Object.keys(node)) {
    const value = node[key];
    visit(key, value, node);
    if (value && typeof value === 'object') walk(value, visit);
  }
}

function findAll(node, key, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const item of node) findAll(item, key, out);
    return out;
  }
  if (Object.prototype.hasOwnProperty.call(node, key)) out.push(node[key]);
  for (const k of Object.keys(node)) {
    const value = node[k];
    if (value && typeof value === 'object') findAll(value, key, out);
  }
  return out;
}

function findFirst(node, key) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const hit = findFirst(item, key);
      if (hit) return hit;
    }
    return null;
  }
  if (node[key]) return node[key];
  for (const k of Object.keys(node)) {
    const value = node[k];
    if (value && typeof value === 'object') {
      const hit = findFirst(value, key);
      if (hit) return hit;
    }
  }
  return null;
}

function textOf(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(textOf).join('');
  if (typeof value.simpleText === 'string') return value.simpleText;
  if (typeof value.content === 'string') return value.content;
  if (Array.isArray(value.runs)) return value.runs.map((run) => run && run.text ? run.text : '').join('');
  return '';
}

function cleanText(value) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripVideoPrefix(trackId) {
  if (!trackId) return '';
  return String(trackId).replace(/^yt:/, '').trim();
}

function videoIdFromValue(value) {
  const candidate = stripVideoPrefix(value);
  return VIDEO_ID_RE.test(candidate) ? candidate : null;
}

function parseDuration(value) {
  const text = cleanText(value);
  if (!text) return null;
  const colon = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (colon) {
    if (colon[3] !== undefined) {
      return Number(colon[1]) * 3600 + Number(colon[2]) * 60 + Number(colon[3]);
    }
    return Number(colon[1]) * 60 + Number(colon[2]);
  }
  const words = text.match(/^(?:(\d+)\s*hours?\s*)?(?:(\d+)\s*min(?:ute)?s?\s*)?(?:(\d+)\s*sec(?:ond)?s?\s*)?$/i);
  if (words && (words[1] || words[2] || words[3])) {
    return Number(words[1] || 0) * 3600 + Number(words[2] || 0) * 60 + Number(words[3] || 0);
  }
  return null;
}

function isMetaToken(token) {
  const value = token.trim();
  if (!value) return true;
  if (DURATION_RE.test(value)) return true;
  if (COUNT_RE.test(value)) return true;
  if (/^\d{4}$/.test(value)) return true;
  if (TYPE_WORDS.has(value.toLowerCase())) return true;
  if (/^\d[\d.,]*\s*(?:[KMBT]|million|billion)?\s*(?:views?|plays?|monthly audience)$/i.test(value)) return true;
  return false;
}

function splitTokens(text) {
  return cleanText(text)
    .split(/\s*[•·]\s*/)
    .map((token) => token.trim())
    .filter(Boolean);
}

function validId(id) {
  return typeof id === 'string' && id.length >= 4;
}

function videoIdFromNode(node) {
  if (!node) return null;
  const candidates = [];
  walk(node, (key, value) => {
    if (key === 'videoId' && typeof value === 'string') candidates.push(value);
  });
  for (const candidate of candidates) {
    if (VIDEO_ID_RE.test(candidate)) return candidate;
  }
  for (const watch of findAll(node, 'watchEndpoint')) {
    if (watch && VIDEO_ID_RE.test(String(watch.videoId || ''))) return watch.videoId;
  }
  return null;
}

function thumbnailsFrom(node) {
  if (!node) return [];
  let best = [];
  walk(node, (key, value) => {
    if (key === 'thumbnails' && Array.isArray(value) && value.length > best.length) {
      const usable = value.filter((t) => t && typeof t.url === 'string');
      if (usable.length) best = usable;
    }
  });
  return best;
}

function pickArtwork(node, fallbackVideoId = null) {
  const thumbs = thumbnailsFrom(node)
    .slice()
    .sort((a, b) => (Number(b.width) || 0) - (Number(a.width) || 0));
  const best = thumbs.find((t) => (Number(t.width) || 0) >= 400) || thumbs[0];
  if (best && best.url) {
    let url = best.url;
    if (/googleusercontent\.com/.test(url)) {
      url = url.replace(/=w\d+-h\d+/, '=w544-h544').replace(/=s\d+/, '=s544');
    } else if (/ytimg\.com/.test(url) && fallbackVideoId) {
      // The plain hqdefault file is stable and does not carry signed query args.
      url = `https://i.ytimg.com/vi/${fallbackVideoId}/hqdefault.jpg`;
    }
    return url;
  }
  if (fallbackVideoId) return `https://i.ytimg.com/vi/${fallbackVideoId}/hqdefault.jpg`;
  return null;
}

function pageKindFromConfig(config) {
  const pageType = String(config?.pageType || '');
  if (!pageType.startsWith('MUSIC_PAGE_TYPE_')) return null;
  const raw = pageType.slice('MUSIC_PAGE_TYPE_'.length).toLowerCase();
  if (raw === 'album') return 'album';
  if (raw === 'playlist') return 'playlist';
  if (raw === 'artist') return 'artist';
  if (raw === 'ep') return 'ep';
  if (raw === 'single') return 'single';
  if (raw === 'mix' || raw === 'radio') return 'mix';
  if (raw === 'podcast' || raw === 'show') return 'podcast';
  if (raw === 'audiobook') return 'audiobook';
  if (raw === 'user_channel' || raw === 'artist_bio') return null;
  return COLLECTION_KINDS.has(raw) ? raw : null;
}

function kindFromBrowseId(browseId) {
  if (!browseId) return null;
  if (browseId.startsWith('MPREb_')) return 'album';
  if (browseId.startsWith('VL') || browseId.startsWith('RD')) return 'playlist';
  if (browseId.startsWith('UC')) return 'artist';
  return null;
}

function browseEndpointInfo(endpoint) {
  if (!endpoint || !validId(endpoint.browseId)) return null;
  const config = endpoint.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig;
  const rawKind = typeof config?.pageType === 'string' ? config.pageType : '';
  return {
    browseId: endpoint.browseId,
    kind: pageKindFromConfig(config) || kindFromBrowseId(endpoint.browseId),
    rawKind,
  };
}

function browseInfoFrom(node) {
  // The title link is the item itself. Other links in the same row (for
  // example the artist link on an album row) must not win over it.
  const titleRuns = node?.title?.runs || [];
  for (const run of titleRuns) {
    const info = browseEndpointInfo(run?.navigationEndpoint?.browseEndpoint);
    if (info) return info;
  }
  const direct = browseEndpointInfo(node?.navigationEndpoint?.browseEndpoint);
  if (direct) return direct;

  const endpoints = findAll(node, 'browseEndpoint');
  for (const endpoint of endpoints) {
    const info = browseEndpointInfo(endpoint);
    if (info && info.kind) return info;
  }
  for (const endpoint of endpoints) {
    const info = browseEndpointInfo(endpoint);
    if (info) return info;
  }
  return null;
}

function makeTrack(videoId, fields) {
  const id = `yt:${videoId}`;
  const title = cleanText(fields.title);
  if (!title) return null;
  return {
    id,
    providerTrackID: id,
    source: 'youtube',
    title,
    artist: cleanText(fields.artist) || 'Unknown artist',
    album: fields.album ? cleanText(fields.album) : null,
    duration: Number.isFinite(fields.duration) ? fields.duration : null,
    artwork: fields.artwork || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    year: fields.year ? String(fields.year) : null,
    explicit: Boolean(fields.explicit),
  };
}

function makeCollection(fields) {
  const browseId = fields.browseId;
  if (!validId(browseId)) return null;
  const title = cleanText(fields.title);
  if (!title) return null;
  const kind = COLLECTION_KINDS.has(String(fields.kind || '').toLowerCase())
    ? String(fields.kind).toLowerCase()
    : kindFromBrowseId(browseId) || 'other';
  return {
    browseId,
    id: browseId,
    kind,
    title,
    subtitle: cleanText(fields.subtitle) || '',
    artwork: fields.artwork || null,
    year: fields.year ? String(fields.year) : null,
  };
}

function typeFromTokens(tokens) {
  if (!tokens.length) return null;
  const first = tokens[0].toLowerCase();
  if (first === 'album') return 'album';
  if (first === 'single') return 'single';
  if (first === 'ep') return 'ep';
  if (first === 'playlist') return 'playlist';
  if (first === 'artist') return 'artist';
  if (first === 'song' || first === 'video') return null;
  return null;
}

function explicitFrom(node) {
  try {
    const badges = Array.isArray(node?.badges) ? node.badges : [];
    return /EXPLICIT/i.test(JSON.stringify(badges));
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Row / card parsers                                                  */
/* ------------------------------------------------------------------ */

function parseTrackRow(renderer, context = {}) {
  if (!renderer) return null;
  const videoId = videoIdFromNode(renderer);
  if (!videoId) return null;

  const cols = (renderer.flexColumns || [])
    .map((column) => cleanText(textOf(column?.musicResponsiveListItemFlexColumnRenderer?.text)))
    .filter((text, index, all) => text || index === 0);
  const fixed = (renderer.fixedColumns || [])
    .map((column) => cleanText(textOf(column?.musicResponsiveListItemFixedColumnRenderer?.text)))
    .filter(Boolean);

  const title = cols[0] || '';
  let duration = null;
  for (const value of fixed) {
    const parsed = parseDuration(value);
    if (parsed !== null) {
      duration = parsed;
      break;
    }
  }
  if (duration === null) {
    // Search rows carry the duration as the last token of the metadata cell:
    // "Artist • Album • 5:38".
    outer: for (const value of cols) {
      for (const token of splitTokens(value)) {
        if (DURATION_RE.test(token)) {
          duration = parseDuration(token);
          break outer;
        }
      }
    }
  }

  let artist = '';
  let album = null;
  let year = null;
  let explicit = explicitFrom(renderer);

  const meta = cols[1] || '';
  const rawTokens = splitTokens(meta);

  if (rawTokens.length >= 2) {
    // Search rows: "Artist • Album • 5:38" (sometimes with a type word first).
    const tokens = rawTokens.filter((token) => !isMetaToken(token));
    artist = tokens[0] || '';
    album = tokens[1] || null;
  } else {
    // Album / playlist / artist rows: col 1 is the artist. Later columns may
    // hold play counts, the album name, and sometimes the duration.
    artist = rawTokens[0] || '';
    if (!artist && meta) artist = meta;
    for (let i = 2; i < cols.length; i += 1) {
      const cell = cols[i];
      if (!cell || parseDuration(cell) !== null || COUNT_RE.test(cell) || /^\d{4}$/.test(cell)) continue;
      if (isMetaToken(cell) && TYPE_WORDS.has(cell.toLowerCase())) continue;
      if (!album) album = cell;
    }
  }

  if (!album && context.album) album = context.album;
  if (!year) {
    const yearToken = rawTokens.find((token) => /^(?:19|20)\d{2}$/.test(token));
    if (yearToken) year = yearToken;
  }
  if (!year && context.year) year = String(context.year);
  if (!artist) {
    const byline = findFirst(renderer, 'shortBylineText') || findFirst(renderer, 'longBylineText');
    artist = cleanText(textOf(byline));
  }
  if (!/EXPLICIT/i.test(JSON.stringify(renderer.badges || '')) && /explicit/i.test(textOf(renderer.flexColumns?.[0]))) {
    explicit = true;
  }

  return makeTrack(videoId, {
    title,
    artist,
    album,
    duration,
    artwork: pickArtwork(renderer, videoId),
    year,
    explicit,
  });
}

function parsePlaylistPanelVideo(renderer) {
  if (!renderer) return null;
  const videoId = VIDEO_ID_RE.test(String(renderer.videoId || ''))
    ? renderer.videoId
    : videoIdFromNode(renderer);
  if (!videoId) return null;

  const title = textOf(renderer.title);
  const shortByline = cleanText(textOf(renderer.shortBylineText));
  const longByline = cleanText(textOf(renderer.longBylineText));
  const tokens = splitTokens(longByline);
  let artist = shortByline;
  let album = null;
  let year = null;

  if (!artist) artist = tokens[0] || '';
  if (tokens.length >= 3) {
    album = tokens[1] || null;
    if (/^(?:19|20)\d{2}$/.test(tokens[tokens.length - 1])) year = tokens[tokens.length - 1];
  } else if (tokens.length === 2 && !/^(?:19|20)\d{2}$/.test(tokens[1])) {
    album = tokens[1];
  }

  return makeTrack(videoId, {
    title,
    artist,
    album,
    duration: parseDuration(textOf(renderer.lengthText)),
    artwork: pickArtwork(renderer.thumbnail || renderer, videoId),
    year,
    explicit: explicitFrom(renderer),
  });
}

function parseCollectionRow(renderer) {
  if (!renderer) return null;
  const browse = browseInfoFrom(renderer);
  if (!browse) return null;

  const cols = (renderer.flexColumns || [])
    .map((column) => cleanText(textOf(column?.musicResponsiveListItemFlexColumnRenderer?.text)))
    .filter(Boolean);
  const title = cols[0] || '';
  const tokens = splitTokens(cols[1] || '');
  const typeWord = typeFromTokens(tokens);
  const rest = typeWord ? tokens.slice(1) : tokens;
  const yearToken = rest.find((token) => /^(?:19|20)\d{2}$/.test(token)) || null;
  const kind = typeWord || browse.kind || kindFromBrowseId(browse.browseId) || 'other';

  return makeCollection({
    browseId: browse.browseId,
    kind,
    title,
    subtitle: rest.filter((token) => !/^(?:19|20)\d{2}$/.test(token)).join(' • '),
    artwork: pickArtwork(renderer),
    year: yearToken,
  });
}

function parseTwoRowItem(renderer) {
  if (!renderer) return null;
  const browse = browseInfoFrom(renderer);
  if (!browse) return null;

  const title = cleanText(textOf(renderer.title));
  const rawSubtitle = cleanText(textOf(renderer.subtitle));
  const tokens = splitTokens(rawSubtitle);
  const typeWord = typeFromTokens(tokens);
  const rest = typeWord ? tokens.slice(1) : tokens;
  const yearToken = rest.find((token) => /^(?:19|20)\d{2}$/.test(token)) || null;
  const kind = typeWord || browse.kind || kindFromBrowseId(browse.browseId) || 'other';

  return makeCollection({
    browseId: browse.browseId,
    kind,
    title,
    subtitle: rest.join(' • '),
    artwork: pickArtwork(renderer.thumbnailRenderer || renderer.thumbnail || renderer),
    year: yearToken,
  });
}

function parseTwoRowOrCollection(item) {
  if (!item || typeof item !== 'object') return null;
  if (item.musicTwoRowItemRenderer) return parseTwoRowItem(item.musicTwoRowItemRenderer);
  if (item.musicResponsiveListItemRenderer) return parseCollectionRow(item.musicResponsiveListItemRenderer);
  return null;
}

function dedupeById(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* InnerTube transport                                                 */
/* ------------------------------------------------------------------ */

function createYouTubeCatalog() {
  let visitorData = null;
  let visitorPromise = null;

  async function fetchVisitorFrom(url) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en-US,en;q=0.9' },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) return null;
      const text = await res.text();
      const explicit = text.match(/"VISITOR_DATA"\s*:\s*"([^"]+)"/);
      if (explicit && explicit[1]) return explicit[1];
      const token = text.match(/"(Cg[A-Za-z0-9_%+-]{20,})"/);
      return token ? token[1] : null;
    } catch {
      return null;
    }
  }

  async function ensureVisitor() {
    if (visitorData) return visitorData;
    if (!visitorPromise) {
      visitorPromise = (async () => {
        const found = await Promise.race([
          fetchVisitorFrom('https://www.youtube.com/sw.js_data'),
          fetchVisitorFrom('https://www.youtube.com/'),
          new Promise((resolve) => setTimeout(() => resolve(null), 8000)),
        ]);
        if (found) visitorData = found;
        return visitorData;
      })().finally(() => {
        visitorPromise = null;
      });
    }
    return visitorPromise;
  }

  async function post(endpoint, payload, profileName = 'WEB_REMIX', allowRetry = true) {
    const profile = PROFILES[profileName] || PROFILES.WEB_REMIX;
    const visitor = await ensureVisitor();
    const client = {
      ...profile.client,
      ...(visitor ? { visitorData: visitor } : {}),
    };
    const body = { context: { client }, ...payload };

    let response;
    let text;
    try {
      response = await fetch(`${INNERTUBE_HOST}${endpoint}?prettyPrint=false`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-YouTube-Client-Name': profile.headerName,
          'X-YouTube-Client-Version': profile.client.clientVersion,
          'X-Origin': profile.origin,
          Origin: profile.origin,
          'User-Agent': USER_AGENT,
          'Accept-Language': 'en-US,en;q=0.9',
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      });
      text = await response.text();
    } catch (error) {
      if (allowRetry) return post(endpoint, payload, profileName, false);
      throw new Error('YouTube Music is unavailable. Check your connection and try again.');
    }

    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }

    const botCheck =
      response.status === 403 ||
      response.status === 429 ||
      /sign in to confirm|not a bot|bot check|LOGIN_REQUIRED/i.test(text.slice(0, 20000)) ||
      json?.error?.status === 'FAILED_PRECONDITION';

    if (json?.responseContext?.visitorData) visitorData = json.responseContext.visitorData;

    if (botCheck && allowRetry) {
      visitorData = null;
      await ensureVisitor();
      return post(endpoint, payload, profileName, false);
    }

    if (!response.ok || !json) {
      throw new Error(`YouTube Music request failed (HTTP ${response.status}).`);
    }
    return json;
  }

  /* ---------------------------------------------------------------- */
  /* Search                                                            */
  /* ---------------------------------------------------------------- */

  async function searchFiltered(query, filter) {
    const json = await post('search', { query, params: filter });
    const tracks = [];
    const collections = [];

    for (const row of findAll(json, 'musicResponsiveListItemRenderer')) {
      const title = cleanText(
        textOf(row.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text)
      );
      if (!title) continue;

      // A song row always has a playable video id. Album / artist / playlist
      // rows point at a browse page instead.
      const hasVideo = Boolean(findFirst(row, 'musicPlayButtonRenderer')) || Boolean(videoIdFromNode(row));
      const browse = browseInfoFrom(row);
      const isCollectionContext = filter !== SEARCH_FILTERS.songs;

      if (isCollectionContext || (!hasVideo && browse)) {
        const collection = parseCollectionRow(row);
        if (collection) collections.push(collection);
      } else {
        const track = parseTrackRow(row);
        if (track) tracks.push(track);
      }
    }
    return { tracks, collections };
  }

  async function search(query) {
    const text = cleanText(query);
    if (!text) return { tracks: [], collections: [] };

    const results = await Promise.allSettled([
      searchFiltered(text, SEARCH_FILTERS.songs),
      searchFiltered(text, SEARCH_FILTERS.albums),
      searchFiltered(text, SEARCH_FILTERS.artists),
      searchFiltered(text, SEARCH_FILTERS.playlists),
    ]);
    const [songRes, albumRes, artistRes, playlistRes] = results;

    const values = results
      .filter((result) => result.status === 'fulfilled')
      .map((result) => result.value);

    if (!values.length) {
      const reason = results.find((r) => r.status === 'rejected')?.reason;
      throw reason instanceof Error ? reason : new Error('YouTube Music search failed.');
    }

    const tracks = dedupeById(values.flatMap((value) => value.tracks)).slice(0, 40);

    // Keep a few of each kind so playlists and artists are not pushed out by
    // a long list of album results.
    const albums = albumRes.status === 'fulfilled' ? albumRes.value.collections.slice(0, 8) : [];
    const artistItems = artistRes.status === 'fulfilled' ? artistRes.value.collections.slice(0, 5) : [];
    const playlistItems = playlistRes.status === 'fulfilled' ? playlistRes.value.collections.slice(0, 8) : [];
    const collections = [];
    const seen = new Set();
    for (const collection of [...albums, ...artistItems, ...playlistItems]) {
      if (!collection || seen.has(collection.browseId)) continue;
      seen.add(collection.browseId);
      collections.push(collection);
    }

    return { tracks, collections: collections.slice(0, 21) };
  }

  /* ---------------------------------------------------------------- */
  /* Home / featured                                                   */
  /* ---------------------------------------------------------------- */

  async function fallbackSections(limit) {
    const queries = ['top hits', 'new music', 'chill music', 'electronic music', 'hip hop', 'indie'];
    const sections = [];
    for (const query of queries) {
      if (sections.length >= limit) break;
      try {
        const result = await search(query);
        const items = result.collections.slice(0, 10);
        if (items.length) {
          const title = query.replace(/\b\w/g, (m) => m.toUpperCase());
          sections.push({ title, items });
        }
      } catch {
        // Try the next query.
      }
    }
    return sections.slice(0, limit);
  }

  async function home(limit = 4) {
    const maxSections = Math.max(1, Math.min(8, Number(limit) || 4));
    let sections = [];
    try {
      const json = await post('browse', { browseId: 'FEmusic_home' });
      for (const shelf of findAll(json, 'musicCarouselShelfRenderer')) {
        const header = shelf.header?.musicCarouselShelfBasicHeaderRenderer;
        const title = cleanText(textOf(header?.title));
        const items = (shelf.contents || [])
          .map(parseTwoRowOrCollection)
          .filter(Boolean);
        if (title && items.length) {
          sections.push({ title, items: items.slice(0, 12) });
        }
      }
    } catch {
      sections = [];
    }

    if (!sections.length) sections = await fallbackSections(maxSections);
    return { sections: sections.slice(0, maxSections) };
  }

  /* ---------------------------------------------------------------- */
  /* Album / playlist / artist pages                                   */
  /* ---------------------------------------------------------------- */

  function headerInfo(json) {
    const header =
      findFirst(json, 'musicResponsiveHeaderRenderer') ||
      findFirst(json, 'musicDetailHeaderRenderer') ||
      findFirst(json, 'musicEditablePlaylistDetailHeaderRenderer') ||
      findFirst(json, 'musicVisualHeaderRenderer') ||
      findFirst(json, 'musicImmersiveHeaderRenderer') ||
      {};

    const title = cleanText(textOf(header.title));
    const descriptionRaw =
      textOf(header.description) ||
      cleanText(textOf(findFirst(json, 'musicDescriptionShelfRenderer')?.description));
    const description = cleanText(String(descriptionRaw).split(/\n\s*From Wikipedia/i)[0]).slice(0, 1200);
    const thumbnailNode = header.thumbnail || header.thumbnailRenderer || header;
    return { header, title, description, artwork: pickArtwork(thumbnailNode) };
  }

  async function details(browseId, kind = '') {
    const id = String(browseId || '').trim();
    if (!validId(id)) throw new Error('This album or playlist has no valid id.');
    if (String(kind).toLowerCase() === 'artist' || id.startsWith('UC')) {
      return artist(id);
    }

    const json = await post('browse', { browseId: id });
    const info = headerInfo(json);
    const subtitleText = cleanText(textOf(info.header.subtitle));
    const tokens = splitTokens(subtitleText);
    const typeWord = typeFromTokens(tokens);
    const rest = typeWord ? tokens.slice(1) : tokens;
    const yearToken = rest.find((token) => /^(?:19|20)\d{2}$/.test(token)) || null;

    const strapline = cleanText(textOf(info.header.straplineTextOne));
    const straplineTokens = splitTokens(strapline).filter((token) => !TYPE_WORDS.has(token.toLowerCase()));
    const subtitleParts = [];
    if (straplineTokens.length) subtitleParts.push(straplineTokens.join(' '));
    for (const token of rest) {
      if (/^(?:19|20)\d{2}$/.test(token)) continue;
      if (token === strapline) continue;
      subtitleParts.push(token);
    }
    if (!subtitleParts.length && yearToken) subtitleParts.push(yearToken);

    const pageKind = kindFromBrowseId(id) || (findFirst(json, 'musicPlaylistShelfRenderer') ? 'playlist' : 'album');
    const resolvedKind = typeWord || (COLLECTION_KINDS.has(String(kind).toLowerCase()) ? String(kind).toLowerCase() : pageKind);

    const title = info.title || 'Untitled';
    const isAlbumLike = ['album', 'single', 'ep'].includes(resolvedKind);
    const rows = findAll(json, 'musicResponsiveListItemRenderer');
    const tracks = [];
    for (const row of rows) {
      const track = parseTrackRow(row, { album: isAlbumLike ? title : null, year: yearToken });
      if (track) tracks.push(track);
    }

    return {
      browseId: id,
      id,
      kind: resolvedKind,
      title,
      subtitle: subtitleParts.join(' • '),
      artwork: info.artwork,
      year: yearToken,
      description: info.description,
      tracks: dedupeById(tracks).slice(0, 200),
    };
  }

  async function artist(browseId) {
    const id = String(browseId || '').trim();
    if (!validId(id)) throw new Error('This artist has no valid id.');
    const json = await post('browse', { browseId: id });
    const info = headerInfo(json);
    const shelf = findFirst(json, 'musicShelfRenderer');
    const rows = shelf ? (shelf.contents || []).map((item) => item.musicResponsiveListItemRenderer).filter(Boolean) : [];
    const tracks = [];
    for (const row of rows) {
      const track = parseTrackRow(row);
      if (track) tracks.push(track);
    }
    return {
      browseId: id,
      id,
      kind: 'artist',
      title: info.title || 'Artist',
      subtitle: 'Artist',
      artwork: info.artwork,
      year: null,
      description: info.description,
      tracks: dedupeById(tracks).slice(0, 60),
    };
  }

  /* ---------------------------------------------------------------- */
  /* Single track / radio                                              */
  /* ---------------------------------------------------------------- */

  async function track(trackId) {
    const videoId = videoIdFromValue(trackId);
    if (!videoId) throw new Error('This track has no valid YouTube id.');

    let panel = null;
    try {
      const json = await post('next', { videoId });
      const panels = findAll(json, 'playlistPanelVideoRenderer');
      panel = panels.find((item) => item.videoId === videoId) || panels[0] || null;
    } catch {
      panel = null;
    }

    if (panel) {
      const parsed = parsePlaylistPanelVideo(panel);
      if (parsed) return parsed;
    }

    // Last resort: YouTube's public oEmbed endpoint gives title and author.
    try {
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
        { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(10000) }
      );
      if (res.ok) {
        const data = await res.json();
        const found = makeTrack(videoId, {
          title: data.title,
          artist: data.author_name,
          artwork: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        });
        if (found) return found;
      }
    } catch {
      // Fall through to the readable error below.
    }

    throw new Error('YouTube Music could not find this track.');
  }

  async function radio(trackId, limit = 25) {
    const videoId = videoIdFromValue(trackId);
    if (!videoId) throw new Error('This track has no valid YouTube id.');
    const max = Math.max(1, Math.min(50, Number(limit) || 25));
    const json = await post('next', { videoId, playlistId: `RDAMVM${videoId}` });
    const panels = findAll(json, 'playlistPanelVideoRenderer');
    const tracks = panels
      .map(parsePlaylistPanelVideo)
      .filter((item) => item && item.id !== `yt:${videoId}`);
    return dedupeById(tracks).slice(0, max);
  }

  function resetVisitor() {
    visitorData = null;
  }

  return { search, home, details, artist, track, radio, resetVisitor };
}

module.exports = { createYouTubeCatalog, SEARCH_FILTERS };
