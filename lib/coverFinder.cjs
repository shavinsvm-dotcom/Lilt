'use strict';

// Cover finding ported from the MusicWebsite repo (ios/MOTIF/TrackEnrichment.swift
// ArtworkFinder + ios/MOTIF/MotifCover.swift). Deezer is asked first because it
// answers remixes, live takes and uploads that the iTunes album lookup misses.
// iTunes Search API is the second source with strict artist/title/album gates.
// No API key is needed.

const fs = require('node:fs');

// Apple answers mobile User-Agents with a musics:// redirect. A desktop
// User-Agent keeps the response as JSON.
const LOOKUP_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';

const MINIMUM_SCORE = 5;
const COMPILATION_ARTISTS = new Set([
  'various artists',
  'various',
  'va',
  'v a',
  'unknown',
  'unknown artist',
  'soundtrack',
  'original soundtrack',
  'ost',
]);

async function requestJson(fetchImpl, url, timeoutMs = 15000) {
  try {
    const response = await fetchImpl(url, {
      headers: { Accept: 'application/json', 'User-Agent': LOOKUP_USER_AGENT },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response || !response.ok) return null;
    return await response.json();
  } catch (_error) {
    return null;
  }
}

async function deezerArtwork(fetchImpl, title, artist) {
  const query = [artist, title]
    .map((value) => String(value || '').trim())
    .filter(Boolean)
    .join(' ');
  if (!query) return null;
  const url = new URL('https://api.deezer.com/search');
  url.searchParams.set('q', query);
  url.searchParams.set('limit', '1');
  const payload = await requestJson(fetchImpl, url, 20000);
  const first = payload && Array.isArray(payload.data) ? payload.data[0] : null;
  const album = first && first.album ? first.album : null;
  const cover = album ? album.cover_big || album.cover_medium : '';
  return typeof cover === 'string' && cover ? cover : null;
}

async function deezerArtistPhoto(fetchImpl, name) {
  const query = String(name || '').trim();
  if (!query) return null;
  const url = new URL('https://api.deezer.com/search/artist');
  url.searchParams.set('q', query);
  url.searchParams.set('limit', '1');
  const payload = await requestJson(fetchImpl, url, 20000);
  const first = payload && Array.isArray(payload.data) ? payload.data[0] : null;
  const picture = first ? first.picture_big || first.picture_medium : '';
  return typeof picture === 'string' && picture ? picture : null;
}

/* ------------------------------------------------------------------ */
/* iTunes ArtworkFinder                                                */
/* ------------------------------------------------------------------ */

function replacing(value, pattern, flags = 'i') {
  return String(value || '')
    .replace(new RegExp(pattern, flags), '')
    .trim();
}

function cleanTitle(value) {
  let result = String(value || '').trim();
  result = replacing(result, '\\s*\\[[^\\]]+\\]\\s*$');
  result = replacing(result, '\\s*\\([^)]*(?:official|lyrics|audio|video|mv|hd|4k)[^)]*\\)\\s*$');
  result = replacing(
    result,
    '\\s*[\\(\\[](?:[^\\)\\]]*(?:\\b(?:remaster|remastered|re-?recorded|version|edit|mix|remix|deluxe|reissue|mono|stereo|slowed|sped\\s*up|explicit|clean|bonus|anniversary|live|acoustic|unplugged|demo|instrumental|karaoke|extended|radio|album|single|feat|ft|with)\\b|\\b(?:19|20)\\d{2}\\b)[^\\)\\]]*)[\\)\\]]\\s*$',
  );
  return result.trim();
}

function isJunkArtist(value) {
  const trimmed = String(value || '').replace(/\u0000/g, '').trim();
  if (!trimmed) return true;
  if (trimmed.toLowerCase() === 'unknown') return true;
  if (trimmed.toLowerCase() === 'unknown artist') return true;
  if (/^(?:various|various\s*artists|va|uncredited|unknown|track|artist|soundtrack|composer|none|null|\?|mixed\s*by|dj)$/i.test(trimmed)) {
    return true;
  }
  if (/^(?:https?:|www\.)|youtube|youtu\.be|@|(?:feat\.?|ft\.?)\s*$|^\s*[-–—~|]\s*$/i.test(trimmed)) {
    return true;
  }
  if (trimmed === trimmed.toLowerCase() && trimmed.length <= 40 && trimmed === trimmed.toLowerCase() && trimmed.includes(' ')) {
    if (trimmed.split(/\s+/).length > 4) return true;
  }
  return false;
}

function primaryArtist(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  const pieces = trimmed.split(/[;,/&]/);
  for (const piece of pieces) {
    const withoutFeatures = replacing(piece, '\\s+(?:feat\\.?|ft\\.?|featuring|with)\\s+.*$').trim();
    if (withoutFeatures && !isJunkArtist(withoutFeatures)) return withoutFeatures;
  }
  const first = pieces[0] ? pieces[0].trim() : '';
  return first || trimmed;
}

function isCompilation(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return false;
  return (
    /\b(?:hits?|top\s*\d+|top\s*songs?|charts?|greatest|best\s*of|essential|anthology|compilation|playlist|mixtape|various|va)\b/i.test(trimmed) ||
    /\bnow\s*(?:that'?s|\d)/i.test(trimmed) ||
    /\b\d{2,4}s\b/i.test(trimmed)
  );
}

function isBroadcastCredit(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return false;
  return /\b(?:radio\s*(?:\d|one|two|1|2|fm|station|disney|bbc|live|session|mix|broadcast)|(?:bbc|npr)\b|iheart(?:radio)?\b|siriusxm?\b|(?:capital|kiss|nova|energy)\s+(?:fm|radio)\b|podcast|broadcast|live\s*lounge)\b/i.test(
    trimmed,
  );
}

function isNonOfficialCredit(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return false;
  return /\b(?:tribute|karaoke|in\s+the\s+style\s+of|made\s+famous|originally\s+performed|cover\s+band|session\s+band|playback)\b/i.test(
    trimmed,
  );
}

function norm(value) {
  const folded = String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const cleaned = folded.replace(/[^\p{L}\p{N}]+/gu, ' ');
  return cleaned.split(/\s+/).filter(Boolean).join(' ');
}

function nameTokens(value) {
  const normalized = norm(value);
  if (!normalized) return [];
  return normalized.split(' ').filter((token) => token.length > 1 || /^\d+$/.test(token));
}

function tokenOverlap(lhs, rhs) {
  const a = new Set(lhs);
  const b = new Set(rhs);
  const union = new Set([...a, ...b]);
  if (!union.size) return 0;
  let shared = 0;
  for (const token of a) if (b.has(token)) shared += 1;
  return shared / union.size;
}

function highResolutionArtworkURL(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  const upgraded = raw.replace(/100x100bb/g, '600x600bb').replace(/60x60bb/g, '600x600bb');
  try {
    const parsed = new URL(upgraded);
    return parsed.protocol === 'https:' ? parsed.href : null;
  } catch (_error) {
    return null;
  }
}

function artworkScore(item, title, artist, album) {
  const nTitle = norm(title);
  const artistCore = primaryArtist(artist);
  const nArtist = isJunkArtist(artist) || !artistCore ? '' : norm(artistCore);
  const nAlbum = norm(album);

  const candidateTitleRaw = item.trackName || '';
  const candidateArtistRaw = item.artistName || '';
  const candidateArtist = norm(candidateArtistRaw);
  const candidateAlbum = norm(item.collectionName || '');
  const candidateTitle = norm(cleanTitle(candidateTitleRaw));

  const titleSimilarity = !nTitle || !candidateTitle ? 0 : tokenOverlap(nameTokens(candidateTitle), nameTokens(title));
  const titleExact = Boolean(nTitle) && candidateTitle === nTitle;
  const albumExact = Boolean(nAlbum) && candidateAlbum === nAlbum;
  const albumSimilarity = !nAlbum || !candidateAlbum ? 0 : tokenOverlap(nameTokens(candidateAlbum), nameTokens(album));

  const compilation = isCompilation(album);
  const candidateCredit = item.collectionArtistName || '';
  const candidateVA = COMPILATION_ARTISTS.has(norm(candidateCredit));
  const candidateArtistName = item.artistName || '';
  const candidateAlbumName = item.collectionName || '';

  if (
    isBroadcastCredit(candidateArtistName) ||
    isBroadcastCredit(candidateAlbumName) ||
    isBroadcastCredit(candidateCredit) ||
    isNonOfficialCredit(candidateArtistName) ||
    isNonOfficialCredit(candidateAlbumName)
  ) {
    return -1000000000;
  }

  const sameCompilation = compilation && Boolean(nAlbum) && candidateAlbum === nAlbum;
  const artistOk =
    Boolean(nArtist) &&
    (candidateArtist === nArtist || norm(primaryArtist(candidateArtistRaw)) === norm(primaryArtist(artist)));

  let score = 0;
  let pass = true;

  if (titleExact) score += 6;
  else if (titleSimilarity >= 0.8) score += 3;
  else if (titleSimilarity >= 0.5) score += 1;

  if (nArtist) {
    if (artistOk) score += 6;
    else pass = false;
  } else {
    // Without a reliable artist tag, a title alone is not identity.
    if (!titleExact || !albumExact) pass = false;
    if (candidateVA || isJunkArtist(candidateArtistName) || isCompilation(candidateAlbumName)) pass = false;
  }

  if (!(titleExact || titleSimilarity >= 0.5) && !(albumExact && artistOk)) pass = false;

  if (!compilation || !sameCompilation) {
    if (albumExact) score += 3;
    else if (albumSimilarity >= 0.7) score += 2;
  }

  if (compilation) {
    if (sameCompilation) score -= 6;
    if (candidateVA) score -= 3;
  }

  return pass ? score : -1000000000;
}

function chooseItunesItem(items, title, artist, album) {
  let best = null;
  let bestScore = -Infinity;
  for (const item of items || []) {
    if (!item || !item.artworkUrl100) continue;
    const score = artworkScore(item, title, artist, album);
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  if (bestScore < MINIMUM_SCORE || !best) return null;
  const artworkURL = highResolutionArtworkURL(best.artworkUrl100);
  if (!artworkURL) return null;
  return {
    artworkURL,
    trackName: best.trackName || title,
    artistName: best.artistName || artist,
    albumName: best.collectionName || album,
  };
}

async function searchItunes(fetchImpl, term) {
  const url = new URL('https://itunes.apple.com/search');
  url.searchParams.set('term', term);
  url.searchParams.set('media', 'music');
  url.searchParams.set('entity', 'song');
  url.searchParams.set('limit', '25');
  const payload = await requestJson(fetchImpl, url);
  return payload && Array.isArray(payload.results) ? payload.results : [];
}

async function findItunesArtwork(fetchImpl, { title, artist, album }) {
  const cleanedTitle = cleanTitle(title);
  if (!cleanedTitle) return null;

  const rawArtist = String(artist || '').trim();
  const artistCore = primaryArtist(rawArtist);
  const cleanAlbum = String(album || '').trim();
  const albumIsCompilation = isCompilation(cleanAlbum);

  const terms = [];
  let base = cleanedTitle;
  if (artistCore) base += ` ${artistCore}`;
  if (cleanAlbum && !albumIsCompilation) terms.push(`${base} ${cleanAlbum}`);
  terms.push(base);
  if (artistCore) terms.push(`${artistCore} ${cleanedTitle}`);

  const seen = new Set();
  for (const term of terms) {
    const key = norm(term);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const items = await searchItunes(fetchImpl, term);
    const match = chooseItunesItem(items, cleanedTitle, rawArtist, cleanAlbum);
    if (match) return match;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Finder with cache                                                   */
/* ------------------------------------------------------------------ */

function createCoverFinder({ fetchImpl, cacheFile = null } = {}) {
  const doFetch = fetchImpl || globalThis.fetch;
  const resolved = new Map();
  const missed = new Set();
  const inflight = new Map();
  const artistPhotos = new Map();
  let saveTimer = null;

  if (cacheFile) {
    try {
      const raw = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      if (raw && typeof raw === 'object') {
        for (const [key, value] of Object.entries(raw)) {
          if (typeof value === 'string' && value) resolved.set(key, value);
        }
      }
    } catch (_error) {
      // No cache file yet.
    }
  }

  function scheduleSave() {
    if (!cacheFile) return;
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      try {
        const entries = [...resolved.entries()].slice(-2000);
        fs.promises
          .mkdir(require('node:path').dirname(cacheFile), { recursive: true })
          .then(() => fs.promises.writeFile(cacheFile, JSON.stringify(Object.fromEntries(entries))))
          .catch(() => {});
      } catch (_error) {
        // Cache writes must never break a lookup.
      }
    }, 600);
    if (typeof saveTimer.unref === 'function') saveTimer.unref();
  }

  function cacheKey(title, artist, album) {
    return [artist, album, title]
      .map((value) => String(value || '').trim().toLowerCase())
      .join('|');
  }

  async function cover({ title, artist, album } = {}) {
    const cleanT = String(title || '').trim();
    const cleanA = String(artist || '').trim();
    const cleanAlbum = String(album || '').trim();
    if (!cleanT) return null;
    const key = cacheKey(cleanT, cleanA, cleanAlbum);
    if (resolved.has(key)) return resolved.get(key);
    if (missed.has(key)) return null;

    const jobKey = `${cleanA.toLowerCase()}|${cleanT.toLowerCase()}`;
    if (inflight.has(jobKey)) return inflight.get(jobKey);

    const job = (async () => {
      const deezer = await deezerArtwork(doFetch, cleanT, cleanA);
      if (deezer) return deezer;
      const match = await findItunesArtwork(doFetch, {
        title: cleanT,
        artist: cleanA,
        album: cleanAlbum || cleanT,
      });
      return match ? match.artworkURL : null;
    })();

    inflight.set(jobKey, job);
    try {
      const url = await job;
      if (url) {
        resolved.set(key, url);
        scheduleSave();
      } else {
        missed.add(key);
      }
      return url;
    } finally {
      inflight.delete(jobKey);
    }
  }

  async function artistPhoto(name) {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const key = clean.toLowerCase();
    if (artistPhotos.has(key)) return artistPhotos.get(key);
    const photo = await deezerArtistPhoto(doFetch, clean);
    if (photo) {
      artistPhotos.set(key, photo);
      return photo;
    }
    return null;
  }

  return { cover, artistPhoto };
}

module.exports = {
  createCoverFinder,
  deezerArtwork,
  deezerArtistPhoto,
  findItunesArtwork,
  cleanTitle,
  primaryArtist,
  artworkScore,
  chooseItunesItem,
  MINIMUM_SCORE,
};
