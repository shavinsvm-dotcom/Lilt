(() => {
  'use strict';

  const winApi = window.windowControls || null;
  const lilt = window.lilt || null;
  const STORAGE_KEY = 'lilt.music.v1';
  const LEGACY_STORAGE_KEY = 'pane.music.v1';

  const $ = (id) => document.getElementById(id);

  const els = {
    app: $('app'),
    ambient: $('ambient'),
    ambientCover: $('ambient-cover'),
    minimizeBtn: $('minimize-btn'),
    maximizeBtn: $('maximize-btn'),
    closeBtn: $('close-btn'),
    navButtons: [...document.querySelectorAll('.nav-btn')],
    navCapsule: $('nav-capsule'),
    pages: [...document.querySelectorAll('.page')],

    libraryMeta: $('library-meta'),
    libraryEmpty: $('library-empty'),
    libraryEmptyAction: $('library-empty-action'),
    librarySavedSection: $('library-saved-section'),
    librarySaved: $('library-saved'),
    libraryRecentSection: $('library-recent-section'),
    libraryRecent: $('library-recent'),

    playlistsMeta: $('playlists-meta'),
    playlistNew: $('playlist-new'),
    playlistsEmpty: $('playlists-empty'),
    playlistsEmptyAction: $('playlists-empty-action'),
    playlistsGrid: $('playlists-grid'),
    playlistDetail: $('playlist-detail'),
    playlistDetailBack: $('playlist-detail-back'),
    playlistDetailHead: $('playlist-detail-head'),
    playlistDetailTracks: $('playlist-detail-tracks'),
    playlistMenu: $('playlist-menu'),
    playlistDialog: $('playlist-dialog'),
    playlistDialogBackdrop: $('playlist-dialog-backdrop'),
    playlistDialogTitle: $('playlist-dialog-title'),
    playlistDialogForm: $('playlist-dialog-form'),
    playlistDialogInput: $('playlist-dialog-input'),
    playlistDialogCancel: $('playlist-dialog-cancel'),
    playlistDialogSave: $('playlist-dialog-save'),

    searchForm: $('search-form'),
    searchInput: $('search-input'),
    searchClear: $('search-clear'),
    searchEmpty: $('search-empty'),
    searchEmptyAction: $('search-empty-action'),
    searchStatus: $('search-status'),
    searchRecent: $('search-recent'),
    searchSkeleton: $('search-skeleton'),
    searchResults: $('search-results'),
    searchCollectionsWrap: $('search-collections-wrap'),
    searchCollections: $('search-collections'),
    searchTracksWrap: $('search-tracks-wrap'),
    searchTracksTitle: $('search-tracks-title'),
    searchTracks: $('search-tracks'),

    foryouMeta: $('foryou-meta'),
    foryouRefresh: $('foryou-refresh'),
    foryouEmpty: $('foryou-empty'),
    foryouEmptyAction: $('foryou-empty-action'),
    foryouStatus: $('foryou-status'),
    foryouSkeleton: $('foryou-skeleton'),
    foryouSections: $('foryou-sections'),

    catalogueTitle: $('catalogue-title'),
    catalogueMeta: $('catalogue-meta'),
    catalogueStatus: $('catalogue-status'),
    catalogueSkeleton: $('catalogue-skeleton'),
    catalogueFeatured: $('catalogue-featured'),
    catalogueDetail: $('catalogue-detail'),
    catalogueBack: $('catalogue-back'),
    catalogueDetailHead: $('catalogue-detail-head'),
    catalogueDetailTracks: $('catalogue-detail-tracks'),

    cacheMeta: $('cache-meta'),
    cacheClear: $('cache-clear'),
    cacheEmpty: $('cache-empty'),
    cacheEmptyAction: $('cache-empty-action'),
    cacheList: $('cache-list'),

    player: $('player'),
    playerGlow: $('player-glow'),
    playerArt: $('player-art'),
    playerArtImg: $('player-art-img'),
    playerTitle: $('player-title'),
    playerArtist: $('player-artist'),
    playerFavorite: $('player-favorite'),
    playerPrev: $('player-prev'),
    playerToggle: $('player-toggle'),
    playerNext: $('player-next'),
    playerCurrent: $('player-current'),
    playerProgress: $('player-progress'),
    playerProgressFill: $('player-progress-fill'),
    playerDuration: $('player-duration'),
    playerStatus: $('player-status'),
    playerMute: $('player-mute'),
    playerVolume: $('player-volume'),
    playerExpand: $('player-expand'),
    playerDownload: $('player-download'),
    playerAutoMix: $('player-automix'),

    fullscreenPlayer: $('fullscreen-player'),
    fullscreenBg: $('fullscreen-bg'),
    fullscreenClose: $('fullscreen-close'),
    fullscreenFavorite: $('fullscreen-favorite'),
    fullscreenArt: $('fullscreen-art'),
    fullscreenArtImg: $('fullscreen-art-img'),
    fullscreenTitle: $('fullscreen-title'),
    fullscreenArtist: $('fullscreen-artist'),
    fullscreenProgress: $('fullscreen-progress'),
    fullscreenProgressFill: $('fullscreen-progress-fill'),
    fullscreenCurrent: $('fullscreen-current'),
    fullscreenDuration: $('fullscreen-duration'),
    fullscreenPrev: $('fullscreen-prev'),
    fullscreenToggle: $('fullscreen-toggle'),
    fullscreenNext: $('fullscreen-next'),
    fullscreenShuffle: $('fullscreen-shuffle'),
    fullscreenRepeat: $('fullscreen-repeat'),
    fullscreenMute: $('fullscreen-mute'),
    fullscreenVolume: $('fullscreen-volume'),
    lyricsNotchSpinner: $('lyrics-notch-spinner'),
    lyricsNotchIcon: $('lyrics-notch-icon'),
    lyricsNotchDivider: $('lyrics-notch-divider'),
    lyricsOffsetGroup: $('lyrics-offset-group'),
    lyricsEarlier: $('lyrics-earlier'),
    lyricsLater: $('lyrics-later'),
    lyricsOffsetValue: $('lyrics-offset-value'),
    lyricsResetOffset: $('lyrics-reset-offset'),
    lyricsViewport: $('lyrics-viewport'),
    lyricsSource: $('lyrics-source'),
    lyricsScroll: $('lyrics-scroll'),
    lyricsContent: $('lyrics-content'),

    queuePanel: $('queue-panel'),
    queueBody: $('queue-body'),
    queueCount: $('queue-count'),
    queueClear: $('queue-clear'),
    queueClose: $('queue-close'),
    queueBadge: $('queue-badge'),
    queueBtn: $('queue-btn'),
    fullscreenQueue: $('fullscreen-queue'),
    sleepButtons: [...document.querySelectorAll('[data-sleep-toggle]')],
    sleepMenu: $('sleep-menu'),
    sleepOptions: [...document.querySelectorAll('.sleep-option')],
    sleepChip: $('sleep-chip'),
    sleepChipText: $('sleep-chip-text'),
    fullscreenSleepLabel: $('fullscreen-sleep-label'),
    fullscreenSleep: $('fullscreen-sleep'),
    shortcutsLayer: $('shortcuts-layer'),
    shortcutsBackdrop: $('shortcuts-backdrop'),
    shortcutsClose: $('shortcuts-close'),
    shortcutsBtn: $('shortcuts-btn'),

    toast: $('toast'),
    audio: $('audio'),
  };

  const PAGE_TITLES = {
    foryou: 'For you',
    library: 'Library',
    playlists: 'Playlists',
    search: 'Search',
    catalogue: 'Catalogue',
    cache: 'Cache',
  };

  const SVG_OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true">';
  const ICONS = {
    play: `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-play"/></svg>`,
    heart: `<svg class="sf heart-outline" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-heart"/></svg><svg class="sf heart-solid" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-heart-fill"/></svg>`,
    download: `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-download"/></svg>`,
    trash: `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-trash"/></svg>`,
    check: `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-check"/></svg>`,
    queue: `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-queue"/></svg>`,
    playlistAdd: `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-text-badge-plus"/></svg>`,
    playlist: `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-music-note-list"/></svg>`,
    pencil: `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-pencil"/></svg>`,
  };

  const state = {
    saved: [],
    recent: [],
    plays: {},
    recentSearches: [],
    recommend: { status: 'idle', sections: [], key: '', seedCount: 0, error: '' },
    recommendSerial: 0,
    queueCurrentId: '',
    playlists: [],
    playlistDetailId: null,
    playlistMenu: { open: false, track: null },
    playlistDialog: { mode: null, track: null, playlistId: null },
    autoMix: true,
    automix: {
      ctx: null,
      gain: null,
      filter: null,
      active: null,
      spare: null,
      blend: null,
      analysis: {},
      analyzing: new Map(),
      prepared: new Map(),
      nextLock: null,
      analyser: null,
      buffer: null,
      graphFailed: false,
      fadeOutFor: null,
      fadedInFor: null,
      prefetchFor: null,
      measureTrackId: null,
      sumSquares: 0,
      sampleCount: 0,
      settled: false,
    },

    cacheEntries: [],
    cacheStats: { count: 0, pinnedCount: 0, bytes: 0 },
    cacheLoaded: false,
    downloadsInFlight: new Set(),

    currentTrack: null,
    queue: [],
    queueIndex: -1,
    currentStream: null,
    resolveSerial: 0,
    attemptSerial: 0,
    resolving: false,
    audioRetried: false,
    skipStreak: 0,
    radioLoading: false,
    seekPointer: null,
    volume: 1,
    muted: false,
    shuffle: false,
    repeat: 'off',
    fullscreenOpen: false,
    fullscreenSeekPointer: null,
    lyrics: { trackId: null, status: 'idle', lines: [], synced: false, activeIndex: -1 },
    lyricsSerial: 0,
    lyricsFreeUntil: 0,
    lyricsFollowTimer: 0,
    lyricsFrame: 0,
    lyricsIdleTimer: 0,
    lyricsMotion: { position: 0, glides: [] },
    lyricsFollower: { committed: [], pinned: null, lastTimeMs: null, forced: true },
    lyricsBoxes: [],
    lyricsFlingVel: 0,
    lyricsFlingLast: 0,
    lyricsPop: { index: -1, moving: false },
    lyricsOffsetMs: 0,
    lyricsMap: new Map(),

    featured: [],
    featuredLoaded: false,
    featuredLoading: false,

    detail: null,
    collectionSerial: 0,

    searchData: null,
    searchSerial: 0,
    searchTimer: 0,

    toastTimer: 0,
    route: 'library',

    queueOpen: false,
    sleep: { mode: 'off', endsAt: 0 },
    sleepInterval: 0,
    sleepMenuOpen: false,
    shortcutsOpen: false,
  };

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */

  function normalizeTrack(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id || raw.providerTrackID || '').trim();
    const title = String(raw.title || '').trim();
    if (!id || !title) return null;
    const durationValue = Number(raw.duration);
    return {
      id,
      providerTrackID: String(raw.providerTrackID || id),
      source: String(raw.source || 'youtube'),
      title,
      artist: String(raw.artist || '').trim() || 'Unknown artist',
      album: raw.album ? String(raw.album) : '',
      duration: Number.isFinite(durationValue) && durationValue > 0 ? durationValue : null,
      artwork: typeof raw.artwork === 'string' && raw.artwork ? raw.artwork : null,
      year: raw.year ? String(raw.year) : '',
      explicit: Boolean(raw.explicit),
    };
  }

  function normalizeTracks(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const item of list) {
      const track = normalizeTrack(item);
      if (track && !seen.has(track.id)) {
        seen.add(track.id);
        out.push(track);
      }
    }
    return out;
  }

  function normalizeCollection(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const browseId = String(raw.browseId || raw.id || '').trim();
    const title = String(raw.title || '').trim();
    if (!browseId || !title) return null;
    return {
      browseId,
      id: String(raw.id || browseId),
      kind: String(raw.kind || 'album').toLowerCase(),
      title,
      subtitle: String(raw.subtitle || '').trim(),
      artwork: typeof raw.artwork === 'string' && raw.artwork ? raw.artwork : null,
      year: raw.year ? String(raw.year) : '',
    };
  }

  function normalizeSections(data) {
    const sections = data && Array.isArray(data.sections) ? data.sections : [];
    const out = [];
    for (const section of sections) {
      if (!section || typeof section !== 'object') continue;
      const title = String(section.title || '').trim() || 'Browse';
      const items = [];
      const seen = new Set();
      for (const raw of Array.isArray(section.items) ? section.items : []) {
        const collection = normalizeCollection(raw);
        if (collection && !seen.has(collection.browseId)) {
          seen.add(collection.browseId);
          items.push(collection);
        }
      }
      if (items.length) out.push({ title, items });
    }
    return out;
  }

  function normalizeCacheEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id || raw.providerTrackID || raw.key || '').trim();
    if (!id) return null;
    const bytes = Number(raw.bytes);
    return {
      id,
      key: String(raw.key || id),
      source: String(raw.source || 'youtube'),
      providerTrackID: String(raw.providerTrackID || id),
      title: String(raw.title || '').trim() || 'Unknown title',
      artist: String(raw.artist || '').trim() || 'Unknown artist',
      album: raw.album ? String(raw.album) : '',
      artwork: typeof raw.artwork === 'string' && raw.artwork ? raw.artwork : null,
      duration: Number.isFinite(Number(raw.duration)) ? Number(raw.duration) : null,
      bytes: Number.isFinite(bytes) && bytes > 0 ? bytes : 0,
      pinned: Boolean(raw.pinned),
      createdAt: raw.createdAt || null,
      lastPlayedAt: raw.lastPlayedAt || null,
    };
  }

  function computeStats(stats, entries) {
    const countValue = Number(stats && stats.count);
    const pinnedValue = Number(stats && stats.pinnedCount);
    const bytesValue = Number(stats && stats.bytes);
    return {
      count: Number.isFinite(countValue) ? countValue : entries.length,
      pinnedCount: Number.isFinite(pinnedValue)
        ? pinnedValue
        : entries.filter((entry) => entry.pinned).length,
      bytes: Number.isFinite(bytesValue) && bytesValue >= 0
        ? bytesValue
        : entries.reduce((sum, entry) => sum + entry.bytes, 0),
    };
  }

  function applyCacheData(data) {
    if (!data || typeof data !== 'object') return;
    const entries = Array.isArray(data.entries)
      ? data.entries.map(normalizeCacheEntry).filter(Boolean)
      : state.cacheEntries;
    state.cacheEntries = entries;
    state.cacheStats = computeStats(data.stats, entries);
    state.cacheLoaded = true;
  }

  function cacheEntryFor(trackId) {
    if (!trackId) return null;
    return (
      state.cacheEntries.find(
        (entry) => entry.id === trackId || entry.providerTrackID === trackId || entry.key === trackId,
      ) || null
    );
  }

  function cacheEntryToTrack(entry) {
    return normalizeTrack({
      id: entry.id,
      providerTrackID: entry.providerTrackID || entry.id,
      source: entry.source || 'youtube',
      title: entry.title,
      artist: entry.artist,
      album: entry.album,
      duration: entry.duration,
      artwork: entry.artwork,
    });
  }

  function safeImageUrl(value) {
    if (typeof value !== 'string') return '';
    let url = value.trim();
    if (!url) return '';
    if (url.startsWith('//')) url = `https:${url}`;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' ? parsed.href : '';
    } catch (_error) {
      return '';
    }
  }

  function formatTime(seconds) {
    const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const pad = (value) => String(value).padStart(2, '0');
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(secs)}` : `${minutes}:${pad(secs)}`;
  }

  function formatBytes(bytes) {
    const value = Number(bytes);
    if (!Number.isFinite(value) || value <= 0) return '0 B';
    if (value < 1024) return `${Math.round(value)} B`;
    const units = ['KB', 'MB', 'GB', 'TB'];
    let size = value / 1024;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
      size /= 1024;
      unit += 1;
    }
    return `${size >= 100 ? size.toFixed(0) : size.toFixed(1)} ${units[unit]}`;
  }

  function cleanErrorMessage(error) {
    let message = '';
    if (typeof error === 'string') {
      message = error;
    } else if (error && typeof error.message === 'string') {
      message = error.message;
    }
    if (!message.trim()) return 'Something went wrong.';
    message = message
      .replace(/^Error invoking remote method '[^']*':\s*/i, '')
      .replace(/^Error occurred in handler for '[^']*':\s*/i, '')
      .replace(/^(?:Error:\s*)+/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    return message || 'Something went wrong.';
  }

  function kindLabel(kind) {
    const text = String(kind || '').replace(/[_-]+/g, ' ').trim();
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function trackSubtitle(track) {
    if (!track) return '';
    const artist = String(track.artist || '').trim() || 'Unknown artist';
    const album = String(track.album || '').trim();
    return album && album.toLowerCase() !== artist.toLowerCase() ? `${artist} · ${album}` : artist;
  }

  function collectionSubtitle(collection) {
    if (!collection) return '';
    return String(collection.subtitle || '').trim() || kindLabel(collection.kind);
  }

  function showToast(message) {
    if (!els.toast) return;
    const text = String(message || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    els.toast.textContent = text.length > 180 ? `${text.slice(0, 177)}…` : text;
    els.toast.classList.add('is-visible');
    els.toast.setAttribute('aria-hidden', 'false');
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 3200);
  }

  async function catalog(action, params) {
    if (!lilt || !lilt.catalog || typeof lilt.catalog.request !== 'function') {
      throw new Error('Music service unavailable.');
    }
    return lilt.catalog.request({ action, params });
  }

  /* ------------------------------------------------------------------ */
  /* Artwork helpers                                                     */
  /* ------------------------------------------------------------------ */

  function fallbackArtMarkup(size) {
    const px = Number(size) || 22;
    return `<svg class="art-fallback sf" width="${px}" height="${px}" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-note"/></svg>`;
  }

  let ambientSerial = 0;

  function rgbHue({ r, g, b }) {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    if (!d) return 0;
    let h;
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    return h < 0 ? h + 360 : h;
  }

  function hueDistance(a, b) {
    const d = Math.abs(a - b) % 360;
    return Math.min(d, 360 - d);
  }

  // Lift cover colors so they still read as color on a black background.
  function vividColor({ r, g, b }, amount = 1.25) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    const d = max - min;
    let h = 0;
    let s = 0;
    if (d) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = ((gn - bn) / d) % 6;
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    // Dark, moody versions of the cover colors: the background stays dim.
    s = Math.min(0.8, Math.max(0.38, s * amount));
    const light = Math.min(0.3, Math.max(0.16, 0.16 + l * 0.16));
    const c = (1 - Math.abs(2 * light - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = light - c / 2;
    let out;
    if (h < 60) out = [c, x, 0];
    else if (h < 120) out = [x, c, 0];
    else if (h < 180) out = [0, c, x];
    else if (h < 240) out = [0, x, c];
    else if (h < 300) out = [x, 0, c];
    else out = [c, 0, x];
    return {
      r: Math.round((out[0] + m) * 255),
      g: Math.round((out[1] + m) * 255),
      b: Math.round((out[2] + m) * 255),
    };
  }

  // Blurred cover art fills the whole app for as long as the song plays,
  // the same look the fullscreen player uses.
  function applyAmbient(artwork) {
    const serial = ++ambientSerial;
    if (!els.ambient) return;
    const cover = els.ambientCover;
    if (!artwork || !cover) {
      if (cover) cover.style.removeProperty('background-image');
      els.app.classList.remove('has-cover');
      return;
    }
    // Wait for the image so the old background stays until the new one is ready.
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (serial !== ambientSerial) return;
      cover.style.backgroundImage = `url(${JSON.stringify(artwork)})`;
      els.app.classList.add('has-cover');
    };
    img.onerror = () => {
      if (serial === ambientSerial) els.app.classList.remove('has-cover');
    };
    img.src = artwork;
  }

  // Fills a container with artwork + fallback. `imgSize` is the fallback icon size.
  function fillArtwork(container, artwork, { eager = false, fallbackSize = 22 } = {}) {
    const url = safeImageUrl(artwork);
    container.replaceChildren();
    if (!url) {
      container.insertAdjacentHTML('afterbegin', fallbackArtMarkup(fallbackSize));
      container.classList.add('is-empty');
      return;
    }
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    img.loading = eager ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      img.remove();
      container.classList.add('is-empty');
      container.insertAdjacentHTML('afterbegin', fallbackArtMarkup(fallbackSize));
    });
    img.src = url;
    container.replaceChildren(img);
    container.classList.remove('is-empty');
  }

  /* ------------------------------------------------------------------ */
  /* Cover finder (Deezer + iTunes Search, ported from MusicWebsite)      */
  /* ------------------------------------------------------------------ */

  const COVER_STORE_KEY = 'lilt.covers.v1';
  const coverCache = new Map();
  const coverPending = new Map();
  let coverStore = {};

  function loadCoverStore() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(COVER_STORE_KEY) || '{}');
      if (!raw || typeof raw !== 'object') return;
      for (const [key, value] of Object.entries(raw)) {
        if (typeof value === 'string' && value) {
          coverStore[key] = value;
          coverCache.set(key, value);
        }
      }
    } catch (_error) {
      coverStore = {};
    }
  }

  function saveCoverStore() {
    try {
      const entries = Object.entries(coverStore);
      coverStore = Object.fromEntries(entries.slice(-1200));
      window.localStorage.setItem(COVER_STORE_KEY, JSON.stringify(coverStore));
    } catch (_error) {
      // Storage can be full; covers still resolve for this session.
    }
  }

  function coverKey(track) {
    if (!track) return '';
    const norm = (value) =>
      String(value || '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    const title = norm(track.title);
    if (!title) return '';
    const prefix = track.coverKind === 'artist' ? 'artist:' : '';
    return `${prefix}${norm(track.artist)}|${title}`;
  }

  function resolveCover(track) {
    const key = coverKey(track);
    if (!key) return Promise.resolve(null);
    if (coverCache.has(key)) return Promise.resolve(coverCache.get(key) || null);
    if (coverPending.has(key)) return coverPending.get(key);
    const isArtist = track.coverKind === 'artist';
    const request = isArtist
      ? catalog('artistPhoto', { name: track.title })
      : catalog('cover', { title: track.title, artist: track.artist || '', album: track.album || '' });
    const promise = request
      .then((result) => {
        const url = safeImageUrl(result && result.artworkURL);
        coverCache.set(key, url || null);
        if (url) {
          coverStore[key] = url;
          saveCoverStore();
        }
        return url || null;
      })
      .catch(() => {
        coverCache.set(key, null);
        return null;
      })
      .finally(() => coverPending.delete(key));
    coverPending.set(key, promise);
    return promise;
  }

  // Swap the art image in place, keeping badges (for example .card-play).
  function upgradeArtwork(container, url, { eager = false, fallbackSize = 22 } = {}) {
    const existing = container.querySelector(':scope > img');
    if (existing && existing.src === url) return;
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    img.loading = eager ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      img.remove();
      if (container.querySelector(':scope > img')) return;
      container.classList.add('is-empty');
      if (!container.querySelector(':scope > .art-fallback')) {
        container.insertAdjacentHTML('afterbegin', fallbackArtMarkup(fallbackSize));
      }
    });
    img.src = url;
    const old = container.querySelector(':scope > img, :scope > .art-fallback');
    if (old) old.replaceWith(img);
    else container.prepend(img);
    container.classList.remove('is-empty');
  }

  function onTrackCover(track, url) {
    const current = state.currentTrack;
    if (!current || !track || track.id == null || current.id !== track.id) return;
    if (current.artwork !== url) current.artwork = url;
    applyNowPlayingArtwork(current);
    updateFullscreenUI();
  }

  // Fill with the provider thumbnail at once, then upgrade to the found cover.
  function fillCover(container, track, opts = {}) {
    const key = coverKey(track);
    if (!key) {
      fillArtwork(container, track && track.artwork, opts);
      return;
    }
    const cached = coverCache.get(key);
    if (cached) {
      if (track.artwork !== cached) track.artwork = cached;
      fillArtwork(container, cached, opts);
      container.dataset.coverKey = key;
      return;
    }
    fillArtwork(container, track.artwork, opts);
    container.dataset.coverKey = key;
    resolveCover(track).then((url) => {
      if (!url) return;
      if (track.artwork !== url) track.artwork = url;
      if (container.isConnected && container.dataset.coverKey === key) upgradeArtwork(container, url, opts);
      onTrackCover(track, url);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Library (saved + recent)                                            */
  /* ------------------------------------------------------------------ */

  function loadLibrary() {
    try {
      let raw = window.localStorage.getItem(STORAGE_KEY);
      let legacy = false;
      if (!raw) {
        raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
        legacy = Boolean(raw);
      }
      if (!raw) return;
      const parsed = JSON.parse(raw);
      state.saved = normalizeTracks(parsed && parsed.saved);
      state.recent = normalizeTracks(parsed && parsed.recent).slice(0, 12);
      state.plays = normalizePlays(parsed && parsed.plays);
      state.recentSearches = normalizeRecentSearches(parsed && parsed.searches);
      state.playlists = normalizePlaylists(parsed && parsed.playlists);
      if (parsed && typeof parsed.autoMix === 'boolean') state.autoMix = parsed.autoMix;
      if (legacy) saveLibrary();
    } catch (_error) {
      state.saved = [];
      state.recent = [];
      state.plays = {};
      state.recentSearches = [];
      state.playlists = [];
    }
  }

  function normalizePlays(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const [id, value] of Object.entries(raw)) {
      if (!value || typeof value !== 'object') continue;
      const track = normalizeTrack(value.track);
      if (!track) continue;
      out[track.id] = {
        count: Math.max(1, Math.round(Number(value.count) || 1)),
        last: Number(value.last) || 0,
        track,
      };
    }
    return out;
  }

  function normalizeRecentSearches(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const item of raw) {
      const text = String(item || '').trim().slice(0, 80);
      if (!text) continue;
      if (out.some((existing) => existing.toLowerCase() === text.toLowerCase())) continue;
      out.push(text);
      if (out.length >= 6) break;
    }
    return out;
  }

  function saveLibrary() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          saved: state.saved,
          recent: state.recent,
          plays: state.plays,
          searches: state.recentSearches,
          playlists: state.playlists,
          autoMix: state.autoMix,
        }),
      );
    } catch (_error) {
      // Storage can be unavailable or full; playback must keep working.
    }
  }

  function recordPlay(track) {
    const clean = normalizeTrack(track);
    if (!clean) return;
    const previous = state.plays[clean.id];
    state.plays[clean.id] = {
      count: Math.min(999, (previous ? previous.count : 0) + 1),
      last: Date.now(),
      track: clean,
    };
    const entries = Object.entries(state.plays);
    if (entries.length > 200) {
      entries.sort((a, b) => b[1].last - a[1].last);
      state.plays = Object.fromEntries(entries.slice(0, 200));
    }
    saveLibrary();
  }

  function normalizePlaylists(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const id = String(raw.id || '').trim();
      const name = String(raw.name || '').trim().slice(0, 60);
      if (!id || !name) continue;
      out.push({
        id,
        name,
        createdAt: Number(raw.createdAt) || Date.now(),
        tracks: normalizeTracks(raw.tracks),
      });
    }
    return out;
  }

  function isSaved(trackId) {
    return Boolean(trackId) && state.saved.some((track) => track.id === trackId);
  }

  function addRecent(track) {
    const clean = normalizeTrack(track);
    if (!clean) return;
    state.recent = [clean, ...state.recent.filter((item) => item.id !== clean.id)].slice(0, 12);
    saveLibrary();
    if (state.route === 'library') renderLibrary();
  }

  function toggleSaved(track) {
    const clean = normalizeTrack(track);
    if (!clean) return;
    if (isSaved(clean.id)) {
      state.saved = state.saved.filter((item) => item.id !== clean.id);
    } else {
      state.saved = [clean, ...state.saved];
    }
    saveLibrary();
    if (state.route === 'library') renderLibrary();
    syncSaveButtons();
    updatePlayerFavorite();
  }

  /* ------------------------------------------------------------------ */
  /* Dynamic list building                                               */
  /* ------------------------------------------------------------------ */

  function createIconButton(icon, label, action, trackId, { active = false, busy = false } = {}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'icon-btn';
    button.dataset.action = action;
    if (trackId) button.dataset.trackId = trackId;
    button.innerHTML = ICONS[icon] || '';
    button.title = label;
    button.setAttribute('aria-label', label);
    if (active) button.classList.add('is-active');
    if (busy) {
      button.classList.add('is-busy');
      button.disabled = true;
    }
    return button;
  }

  function downloadButtonFor(track) {
    const entry = cacheEntryFor(track.id);
    const busy = state.downloadsInFlight.has(track.id);
    const label = busy
      ? 'Downloading…'
      : entry
        ? entry.pinned
          ? 'Saved offline'
          : 'Cached'
        : 'Download';
    return createIconButton('download', label, 'download', track.id, {
      active: Boolean(entry),
      busy,
    });
  }

  function saveButtonFor(track) {
    const saved = isSaved(track.id);
    return createIconButton('heart', saved ? 'Remove from library' : 'Save to library', 'save', track.id, {
      active: saved,
    });
  }

  // Three small bars like the Apple Music now-playing marker. They move only
  // while audio plays and rest still when playback is paused.
  function createEqualizerBars() {
    const bars = document.createElement('span');
    bars.className = 'eq-bars';
    bars.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i += 1) bars.append(document.createElement('i'));
    return bars;
  }

  function createTrackRow(track, queue, options = {}) {
    const row = document.createElement('div');
    row.className = 'track-row';
    row.dataset.trackId = track.id;
    if (state.currentTrack && state.currentTrack.id === track.id) row.classList.add('is-playing');

    const artButton = document.createElement('button');
    artButton.type = 'button';
    artButton.className = 'track-art';
    artButton.dataset.action = 'play';
    artButton.dataset.trackId = track.id;
    artButton.title = `Play ${track.title}`;
    artButton.setAttribute('aria-label', `Play ${track.title}`);
    fillCover(artButton, track, { fallbackSize: 20 });
    artButton.append(createEqualizerBars());

    const main = document.createElement('div');
    main.className = 'track-main';
    const title = document.createElement('div');
    title.className = 'track-title';
    title.textContent = track.title;
    const sub = document.createElement('div');
    sub.className = 'track-sub';
    sub.textContent = trackSubtitle(track);
    main.append(title, sub);

    const duration = document.createElement('span');
    duration.className = 'track-duration';
    duration.textContent = track.duration ? formatTime(track.duration) : '';

    const actions = document.createElement('div');
    actions.className = 'track-actions';
    actions.append(
      createIconButton('playlistAdd', 'Add to playlist', 'playlist-add', track.id),
      createIconButton('queue', 'Add to queue', 'queue-add', track.id),
      saveButtonFor(track),
      downloadButtonFor(track),
    );
    if (options.playlist) {
      actions.append(createIconButton('trash', 'Remove from playlist', 'playlist-remove', track.id));
    }

    row.append(artButton, main, duration, actions);

    row.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
      if (target && row.contains(target)) {
        const action = target.dataset.action;
        if (action === 'play') playTrack(track, queue);
        else if (action === 'save') toggleSaved(track);
        else if (action === 'download') downloadTrack(track);
        else if (action === 'queue-add') {
          if (addToQueue(track)) pulseIcon(target);
        }
        else if (action === 'playlist-add') openPlaylistMenu(target, track);
        else if (action === 'playlist-remove' && options.playlist) {
          removeTrackFromPlaylist(options.playlist.id, track.id);
        }
        return;
      }
      if (event.target instanceof Element && event.target.closest('.track-main, .track-duration')) {
        playTrack(track, queue);
      }
    });

    return row;
  }

  function createCacheRow(entry, queue) {
    const track = cacheEntryToTrack(entry);
    const row = document.createElement('div');
    row.className = 'track-row';
    row.dataset.trackId = track.id;
    if (state.currentTrack && state.currentTrack.id === track.id) row.classList.add('is-playing');

    const artButton = document.createElement('button');
    artButton.type = 'button';
    artButton.className = 'track-art';
    artButton.dataset.action = 'play-cache';
    artButton.dataset.trackId = track.id;
    artButton.title = `Play ${track.title}`;
    artButton.setAttribute('aria-label', `Play ${track.title}`);
    fillCover(artButton, track, { fallbackSize: 20 });
    artButton.append(createEqualizerBars());

    const main = document.createElement('div');
    main.className = 'track-main';
    const title = document.createElement('div');
    title.className = 'track-title';
    title.textContent = track.title;
    const sub = document.createElement('div');
    sub.className = 'track-sub';
    sub.textContent = `${track.artist} · ${entry.pinned ? 'Offline' : 'Cached'} · ${formatBytes(entry.bytes)}`;
    main.append(title, sub);

    const duration = document.createElement('span');
    duration.className = 'track-duration';
    duration.textContent = track.duration ? formatTime(track.duration) : '';

    const actions = document.createElement('div');
    actions.className = 'track-actions';
    actions.append(createIconButton('trash', 'Remove from cache', 'remove-cache', entry.id));

    row.append(artButton, main, duration, actions);

    row.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
      if (target && row.contains(target)) {
        if (target.dataset.action === 'remove-cache') removeCacheEntry(entry.id);
        else if (target.dataset.action === 'play-cache') playTrack(track, queue);
        return;
      }
      if (event.target instanceof Element && event.target.closest('.track-main, .track-duration')) {
        playTrack(track, queue);
      }
    });

    return row;
  }

  function createCollectionCard(collection) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.title = collection.title;

    const art = document.createElement('div');
    art.className = 'card-art';
    const kind = String(collection.kind || '').toLowerCase();
    if (kind === 'album') {
      fillCover(art, { title: collection.title, artist: collection.subtitle || '', artwork: collection.artwork }, { fallbackSize: 30 });
    } else if (kind === 'artist') {
      fillCover(art, { title: collection.title, coverKind: 'artist', artwork: collection.artwork }, { fallbackSize: 30 });
    } else {
      fillArtwork(art, collection.artwork, { fallbackSize: 30 });
    }
    const playBadge = document.createElement('span');
    playBadge.className = 'card-play';
    playBadge.setAttribute('aria-hidden', 'true');
    playBadge.innerHTML = ICONS.play;
    art.append(playBadge);

    const title = document.createElement('div');
    title.className = 'card-title';
    title.textContent = collection.title;

    const sub = document.createElement('div');
    sub.className = 'card-sub';
    sub.textContent = collectionSubtitle(collection);

    card.append(art, title, sub);
    card.addEventListener('click', () => openCollection(collection));
    return card;
  }

  function createTrackCard(track, queue) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card track-card';
    card.dataset.trackId = track.id;
    card.title = `Play ${track.title}`;
    card.setAttribute('aria-label', `Play ${track.title} by ${track.artist}`);
    if (state.currentTrack && state.currentTrack.id === track.id) card.classList.add('is-playing');

    const art = document.createElement('div');
    art.className = 'card-art';
    fillCover(art, track, { fallbackSize: 30 });
    const playBadge = document.createElement('span');
    playBadge.className = 'card-play';
    playBadge.setAttribute('aria-hidden', 'true');
    playBadge.innerHTML = ICONS.play;
    art.append(playBadge);

    const title = document.createElement('div');
    title.className = 'card-title';
    title.textContent = track.title;

    const sub = document.createElement('div');
    sub.className = 'card-sub';
    sub.textContent = track.artist || 'Unknown artist';

    card.append(art, title, sub);
    card.addEventListener('click', () => playTrack(track, queue));
    return card;
  }

  function bindCardRail(row) {
    if (!row) return;
    const rail = row.parentElement;
    if (!rail || !rail.classList.contains('card-rail')) return;

    let momentumFrame = 0;
    let wheelTarget = null;
    let wheelFrame = 0;
    const stopMomentum = () => {
      if (momentumFrame) {
        cancelAnimationFrame(momentumFrame);
        momentumFrame = 0;
      }
    };
    const stopWheel = () => {
      if (wheelFrame) {
        cancelAnimationFrame(wheelFrame);
        wheelFrame = 0;
      }
      wheelTarget = null;
    };
    const stepWheel = () => {
      wheelFrame = 0;
      if (wheelTarget === null) return;
      const diff = wheelTarget - row.scrollLeft;
      if (Math.abs(diff) < 0.5) {
        row.scrollLeft = wheelTarget;
        wheelTarget = null;
        return;
      }
      row.scrollLeft += diff * 0.22;
      wheelFrame = requestAnimationFrame(stepWheel);
    };

    let prevBtn = rail.querySelector(':scope > .rail-btn.rail-prev');
    let nextBtn = rail.querySelector(':scope > .rail-btn.rail-next');
    if (!prevBtn || !nextBtn) {
      if (!prevBtn) {
        prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'rail-btn rail-prev';
        prevBtn.setAttribute('aria-label', 'Scroll left');
        prevBtn.title = 'Scroll left';
        prevBtn.innerHTML = '<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-back"/></svg>';
        rail.append(prevBtn);
      }
      if (!nextBtn) {
        nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'rail-btn rail-next';
        nextBtn.setAttribute('aria-label', 'Scroll right');
        nextBtn.title = 'Scroll right';
        nextBtn.innerHTML = '<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-chevron-right"/></svg>';
        rail.append(nextBtn);
      }
      const scrollRail = (direction) => {
        stopMomentum();
        stopWheel();
        const card = row.querySelector('.card');
        const step = card ? (card.offsetWidth + 18) * 3 : row.clientWidth * 0.8;
        row.scrollBy({ left: direction * step, behavior: 'smooth' });
      };
      prevBtn.addEventListener('click', () => scrollRail(-1));
      nextBtn.addEventListener('click', () => scrollRail(1));
    }

    const update = () => {
      const max = row.scrollWidth - row.clientWidth;
      const canLeft = row.scrollLeft > 4;
      const canRight = max - row.scrollLeft > 4;
      rail.classList.toggle('can-left', canLeft);
      rail.classList.toggle('can-right', canRight);
      if (prevBtn) prevBtn.disabled = !canLeft;
      if (nextBtn) nextBtn.disabled = !canRight;
    };

    row.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    row.addEventListener(
      'wheel',
      (event) => {
        if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
        const max = row.scrollWidth - row.clientWidth;
        if (max <= 0) return;
        stopMomentum();
        const base = wheelTarget === null ? row.scrollLeft : wheelTarget;
        let delta = event.deltaY;
        if (event.deltaMode === 1) delta *= 36;
        else if (event.deltaMode === 2) delta *= row.clientWidth;
        const next = Math.max(0, Math.min(max, base + delta));
        if (next !== row.scrollLeft || wheelTarget !== null) {
          wheelTarget = next;
          if (!wheelFrame) wheelFrame = requestAnimationFrame(stepWheel);
          event.preventDefault();
        }
      },
      { passive: false },
    );

    let drag = null;
    let suppressClick = false;

    const onPointerMove = (event) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const dx = event.clientX - drag.startX;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        row.classList.add('is-dragging');
      }
      if (!drag.moved) return;
      const now = performance.now();
      const dt = Math.max(1, now - drag.lastTime);
      drag.velocity = (event.clientX - drag.lastX) / dt;
      drag.lastX = event.clientX;
      drag.lastTime = now;
      const max = row.scrollWidth - row.clientWidth;
      row.scrollLeft = Math.max(0, Math.min(max, drag.startScroll - dx));
      event.preventDefault();
    };

    const endDrag = (event) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const finished = drag;
      drag = null;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      if (!finished.moved) return;
      row.classList.remove('is-dragging');
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 80);

      let velocity = finished.velocity * 10;
      if (Math.abs(velocity) < 0.4) return;
      const max = row.scrollWidth - row.clientWidth;
      const step = () => {
        velocity *= 0.9;
        if (Math.abs(velocity) < 0.35) {
          momentumFrame = 0;
          return;
        }
        const next = Math.max(0, Math.min(max, row.scrollLeft + velocity));
        if (next === row.scrollLeft) {
          momentumFrame = 0;
          return;
        }
        row.scrollLeft = next;
        momentumFrame = requestAnimationFrame(step);
      };
      momentumFrame = requestAnimationFrame(step);
    };

    row.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const max = row.scrollWidth - row.clientWidth;
      if (max <= 0) return;
      stopMomentum();
      stopWheel();
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startScroll: row.scrollLeft,
        lastX: event.clientX,
        lastTime: performance.now(),
        velocity: 0,
        moved: false,
      };
      window.addEventListener('pointermove', onPointerMove, { passive: false });
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    });

    row.addEventListener(
      'click',
      (event) => {
        if (!suppressClick) return;
        suppressClick = false;
        event.preventDefault();
        event.stopPropagation();
      },
      true,
    );

    requestAnimationFrame(update);
  }

  function replaceChildren(container, children) {
    if (!container) return;
    container.replaceChildren(...children);
  }

  /* ------------------------------------------------------------------ */
  /* Loading skeletons                                                   */
  /* ------------------------------------------------------------------ */

  function buildListSkeleton(container, { cards = 4, rows = 5 } = {}) {
    if (!container) return;
    if (container.dataset.built === '1') return;
    container.dataset.built = '1';
    const nodes = [];
    const make = (tag, className) => {
      const el = document.createElement(tag);
      el.className = className;
      return el;
    };
    if (cards) {
      nodes.push(make('div', 'sk-line sk-heading'));
      const rail = make('div', 'sk-cards');
      for (let i = 0; i < cards; i += 1) {
        const card = make('div', 'sk-card');
        card.append(
          make('div', 'sk-block sk-art'),
          make('div', 'sk-line sk-name'),
          make('div', 'sk-line sk-sub'),
        );
        rail.append(card);
      }
      nodes.push(rail);
    }
    if (rows) {
      nodes.push(make('div', 'sk-line sk-heading'));
      for (let i = 0; i < rows; i += 1) {
        const row = make('div', 'sk-row');
        const text = make('div', 'sk-row-text');
        text.append(make('div', 'sk-line sk-name'), make('div', 'sk-line sk-sub'));
        row.append(make('div', 'sk-block sk-row-art'), text);
        nodes.push(row);
      }
    }
    container.replaceChildren(...nodes);
  }

  /* ------------------------------------------------------------------ */
  /* Library page                                                        */
  /* ------------------------------------------------------------------ */

  function renderLibrary() {
    if (!els.librarySaved) return;

    replaceChildren(
      els.librarySaved,
      state.saved.map((track) => createTrackRow(track, state.saved)),
    );
    replaceChildren(
      els.libraryRecent,
      state.recent.map((track) => createTrackRow(track, state.recent)),
    );

    const hasSaved = state.saved.length > 0;
    const hasRecent = state.recent.length > 0;
    els.librarySavedSection.hidden = !hasSaved;
    els.libraryRecentSection.hidden = !hasRecent;
    els.libraryEmpty.hidden = hasSaved || hasRecent;

    if (hasSaved) {
      els.libraryMeta.textContent = `${state.saved.length} saved`;
    } else if (hasRecent) {
      els.libraryMeta.textContent = `${state.recent.length} recent`;
    } else {
      els.libraryMeta.textContent = '';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Search page                                                         */
  /* ------------------------------------------------------------------ */

  function setSearchStatus(message, isError = false) {
    if (!els.searchStatus) return;
    const text = message || '';
    els.searchStatus.textContent = text;
    els.searchStatus.hidden = !text;
    els.searchStatus.classList.toggle('is-error', Boolean(isError));
  }

  function rememberSearch(raw) {
    const text = String(raw || '').trim().slice(0, 80);
    if (!text) return;
    state.recentSearches = [
      text,
      ...state.recentSearches.filter((item) => item.toLowerCase() !== text.toLowerCase()),
    ].slice(0, 6);
    saveLibrary();
    renderRecentSearches();
  }

  function renderRecentSearches() {
    if (!els.searchRecent) return;
    const hasQuery = Boolean(els.searchInput && els.searchInput.value.trim());
    const items = state.recentSearches;
    if (hasQuery || !items.length) {
      els.searchRecent.hidden = true;
      replaceChildren(els.searchRecent, []);
      if (!hasQuery && !state.searchData) els.searchEmpty.hidden = false;
      return;
    }
    els.searchEmpty.hidden = true;
    const makeIcon = (name) => `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-${name}"/></svg>`;
    const head = document.createElement('div');
    head.className = 'search-recent-head';
    const label = document.createElement('h2');
    label.className = 'shelf-title';
    label.textContent = 'Recent searches';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'search-recent-clear';
    clear.textContent = 'Clear';
    clear.addEventListener('click', () => {
      state.recentSearches = [];
      saveLibrary();
      renderRecentSearches();
    });
    head.append(label, clear);

    const list = document.createElement('div');
    list.className = 'search-recent-list';
    for (const text of items) {
      const row = document.createElement('div');
      row.className = 'search-recent-item';
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'search-recent-go';
      go.innerHTML = makeIcon('clock');
      const word = document.createElement('span');
      word.textContent = text;
      go.append(word);
      go.addEventListener('click', () => {
        els.searchInput.value = text;
        els.searchClear.hidden = false;
        runSearch(text);
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-btn search-recent-x';
      remove.title = 'Remove';
      remove.setAttribute('aria-label', `Remove ${text} from recent searches`);
      remove.innerHTML = makeIcon('xmark');
      remove.addEventListener('click', () => {
        state.recentSearches = state.recentSearches.filter((item) => item !== text);
        saveLibrary();
        renderRecentSearches();
      });
      row.append(go, remove);
      list.append(row);
    }
    els.searchRecent.replaceChildren(head, list);
    els.searchRecent.hidden = false;
  }

  function renderSearchData() {
    const data = state.searchData;
    if (!data) return;

    const hasCollections = data.collections.length > 0;
    const hasTracks = data.tracks.length > 0;
    const hasAny = hasCollections || hasTracks;

    els.searchSkeleton.hidden = true;
    els.searchRecent.hidden = true;
    els.searchEmpty.hidden = hasAny;
    els.searchResults.hidden = !hasAny;
    els.searchCollectionsWrap.hidden = !hasCollections;
    els.searchTracksWrap.hidden = !hasTracks;

    if (hasCollections) {
      replaceChildren(
        els.searchCollections,
        data.collections.map((collection) => createCollectionCard(collection)),
      );
    } else {
      replaceChildren(els.searchCollections, []);
    }

    if (hasTracks) {
      els.searchTracksTitle.textContent = `Songs (${data.tracks.length})`;
      replaceChildren(
        els.searchTracks,
        data.tracks.map((track) => createTrackRow(track, data.tracks)),
      );
    } else {
      replaceChildren(els.searchTracks, []);
    }

    // Replay the staggered entrance for the new results.
    els.searchResults.classList.remove('is-fresh');
    void els.searchResults.offsetWidth;
    els.searchResults.classList.add('is-fresh');
  }

  async function runSearch(rawQuery) {
    const query = String(rawQuery || '').trim();
    const serial = ++state.searchSerial;
    window.clearTimeout(state.searchTimer);

    if (!query) {
      state.searchData = null;
      els.searchResults.hidden = true;
      els.searchSkeleton.hidden = true;
      setSearchStatus('');
      replaceChildren(els.searchCollections, []);
      replaceChildren(els.searchTracks, []);
      renderRecentSearches();
      return;
    }

    els.searchEmpty.hidden = true;
    els.searchRecent.hidden = true;
    els.searchResults.hidden = true;
    setSearchStatus('');
    buildListSkeleton(els.searchSkeleton, { cards: 4, rows: 5 });
    els.searchSkeleton.hidden = false;

    try {
      const data = await catalog('search', { query });
      if (serial !== state.searchSerial) return;
      const tracks = normalizeTracks(data && data.tracks);
      const seenCollections = new Set();
      const collections = [];
      for (const raw of Array.isArray(data && data.collections) ? data.collections : []) {
        const collection = normalizeCollection(raw);
        if (collection && !seenCollections.has(collection.browseId)) {
          seenCollections.add(collection.browseId);
          collections.push(collection);
        }
      }
      state.searchData = { tracks, collections };
      els.searchSkeleton.hidden = true;
      if (!tracks.length && !collections.length) {
        els.searchResults.hidden = true;
        els.searchEmpty.hidden = true;
        setSearchStatus('No results.');
        return;
      }
      setSearchStatus('');
      rememberSearch(query);
      renderSearchData();
    } catch (error) {
      if (serial !== state.searchSerial) return;
      state.searchData = null;
      els.searchSkeleton.hidden = true;
      els.searchResults.hidden = true;
      els.searchEmpty.hidden = true;
      setSearchStatus(cleanErrorMessage(error), true);
    }
  }

  function clearSearch() {
    els.searchInput.value = '';
    els.searchClear.hidden = true;
    runSearch('');
    els.searchInput.focus();
  }

  function focusSearchPage() {
    if (currentRoute() !== 'search') window.location.hash = '#/search';
    window.setTimeout(() => {
      els.searchInput.focus();
      if (els.searchInput.value) els.searchInput.select();
    }, 30);
  }

  /* ------------------------------------------------------------------ */
  /* For you page: personal picks from saved songs, playlists and plays  */
  /* ------------------------------------------------------------------ */

  function buildSeeds() {
    const scores = new Map();
    const add = (track, weight) => {
      const clean = normalizeTrack(track);
      if (!clean) return;
      const entry = scores.get(clean.id) || { track: clean, weight: 0 };
      entry.weight += weight;
      entry.track = clean;
      scores.set(clean.id, entry);
    };
    state.saved.forEach((track) => add(track, 5));
    state.playlists.forEach((playlist) => playlist.tracks.forEach((track) => add(track, 3)));
    Object.values(state.plays).forEach((entry) => add(entry.track, Math.min(5, entry.count)));
    state.recent.forEach((track) => add(track, 1));
    const ranked = [...scores.values()].sort((a, b) => {
      if (b.weight !== a.weight) return b.weight - a.weight;
      const lastA = state.plays[a.track.id] ? state.plays[a.track.id].last : 0;
      const lastB = state.plays[b.track.id] ? state.plays[b.track.id].last : 0;
      return lastB - lastA;
    });
    const seeds = [];
    const seenArtists = new Set();
    for (const entry of ranked) {
      const artist = (entry.track.artist || '').trim().toLowerCase();
      if (artist && artist !== 'unknown artist') {
        if (seenArtists.has(artist)) continue;
        seenArtists.add(artist);
      }
      seeds.push(entry.track);
      if (seeds.length >= 3) break;
    }
    return seeds;
  }

  async function loadForYou(force = false) {
    const seeds = buildSeeds();
    const key = seeds.map((track) => track.id).join('|');
    if (!seeds.length) {
      state.recommendSerial += 1;
      state.recommend = { status: 'empty', sections: [], key: '', seedCount: 0, error: '' };
      if (state.route === 'foryou') renderForYou();
      return;
    }
    if (!force && state.recommend.status === 'loading' && state.recommend.key === key) return;
    if (!force && state.recommend.status === 'ready' && state.recommend.key === key) {
      if (state.route === 'foryou') renderForYou();
      return;
    }
    const serial = ++state.recommendSerial;
    state.recommend = { status: 'loading', sections: [], key, seedCount: seeds.length, error: '' };
    if (state.route === 'foryou') renderForYou();

    const known = new Set();
    state.saved.forEach((track) => known.add(track.id));
    state.recent.forEach((track) => known.add(track.id));
    state.playlists.forEach((playlist) => playlist.tracks.forEach((track) => known.add(track.id)));
    Object.keys(state.plays).forEach((id) => known.add(id));
    seeds.forEach((track) => known.add(track.id));

    const results = await Promise.all(
      seeds.map(async (seed) => {
        let tracks = [];
        try {
          const data = await catalog('radio', { trackId: seed.id, limit: 20 });
          tracks = normalizeTracks(data && data.tracks);
        } catch (_error) {
          tracks = [];
        }
        if (!tracks.length) {
          try {
            const data = await catalog('search', { query: seed.artist || seed.title });
            tracks = normalizeTracks(data && data.tracks);
          } catch (_error) {
            tracks = [];
          }
        }
        return { seed, tracks };
      }),
    );
    if (serial !== state.recommendSerial) return;

    const used = new Set();
    const sections = [];
    for (const item of results) {
      const fresh = [];
      for (const track of item.tracks) {
        if (known.has(track.id) || used.has(track.id)) continue;
        used.add(track.id);
        fresh.push(track);
        if (fresh.length >= 12) break;
      }
      if (fresh.length) {
        const artist = (item.seed.artist || '').trim();
        sections.push({
          title: artist && artist !== 'Unknown artist' ? `More like ${artist}` : `More like “${item.seed.title}”`,
          seed: item.seed,
          tracks: fresh,
        });
      }
    }

    if (!sections.length) {
      const failed = results.every((item) => !item.tracks.length);
      state.recommend = {
        status: failed ? 'error' : 'ready',
        sections: [],
        key,
        seedCount: seeds.length,
        error: failed ? 'Could not load picks right now.' : '',
      };
    } else {
      const mix = [];
      const mixSeen = new Set();
      for (let i = 0; i < 12; i += 1) {
        let added = false;
        for (const section of sections) {
          const track = section.tracks[i];
          if (!track || mixSeen.has(track.id)) continue;
          mixSeen.add(track.id);
          mix.push(track);
          added = true;
          if (mix.length >= 18) break;
        }
        if (!added || mix.length >= 18) break;
      }
      state.recommend = {
        status: 'ready',
        sections: [{ title: 'Made for you', tracks: mix }, ...sections],
        key,
        seedCount: seeds.length,
        error: '',
      };
    }
    if (state.route === 'foryou') renderForYou();
  }

  function renderForYou() {
    if (!els.foryouSections) return;
    const rec = state.recommend;
    const hasSections = rec.sections.length > 0;
    const loading = rec.status === 'loading';
    els.foryouEmpty.hidden = rec.status !== 'empty';
    els.foryouSkeleton.hidden = !loading;
    els.foryouSections.hidden = rec.status !== 'ready' || !hasSections;
    els.foryouRefresh.hidden = rec.status === 'empty' || rec.status === 'idle';
    if (loading) buildListSkeleton(els.foryouSkeleton, { cards: 0, rows: 6 });

    if (loading) els.foryouMeta.textContent = 'Finding picks…';
    else if (rec.status === 'ready' && hasSections) els.foryouMeta.textContent = 'From your saved songs, playlists and plays';
    else els.foryouMeta.textContent = '';

    els.foryouStatus.replaceChildren();
    els.foryouStatus.classList.toggle('is-error', rec.status === 'error');
    if (rec.status === 'error' || (rec.status === 'ready' && !hasSections)) {
      const text = rec.status === 'error'
        ? rec.error || 'Could not load picks right now.'
        : 'No new picks right now. Play more songs or save a few.';
      const span = document.createElement('span');
      span.textContent = text;
      els.foryouStatus.append(span);
      if (rec.status === 'error') {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'glass-btn';
        retry.textContent = 'Retry';
        retry.addEventListener('click', () => loadForYou(true));
        els.foryouStatus.append(retry);
      }
      els.foryouStatus.hidden = false;
    } else {
      els.foryouStatus.hidden = true;
    }

    if (rec.status !== 'ready' || !hasSections) {
      replaceChildren(els.foryouSections, []);
      return;
    }
    const shelves = rec.sections.map((section) => {
      const shelf = document.createElement('div');
      shelf.className = 'shelf';
      const head = document.createElement('div');
      head.className = 'shelf-head';
      const title = document.createElement('h2');
      title.className = 'shelf-title';
      title.textContent = section.title;
      const playAll = document.createElement('button');
      playAll.type = 'button';
      playAll.className = 'glass-btn shelf-play';
      playAll.innerHTML = '<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-play"/></svg><span>Play all</span>';
      playAll.addEventListener('click', () => {
        if (section.tracks.length) playTrack(section.tracks[0], section.tracks);
      });
      head.append(title, playAll);
      const rail = document.createElement('div');
      rail.className = 'card-rail foryou-rail';
      const row = document.createElement('div');
      row.className = 'card-row';
      row.append(...section.tracks.map((track) => createTrackCard(track, section.tracks)));
      rail.append(row);
      bindCardRail(row);
      shelf.append(head, rail);
      return shelf;
    });
    els.foryouSections.replaceChildren(...shelves);
    syncAllRowStates();
  }

  /* ------------------------------------------------------------------ */
  /* Catalogue page                                                      */
  /* ------------------------------------------------------------------ */

  function setCatalogueStatus(message, { error = false, onRetry = null } = {}) {
    if (!els.catalogueStatus) return;
    const text = message || '';
    els.catalogueStatus.replaceChildren();
    els.catalogueStatus.classList.toggle('is-error', Boolean(error));
    if (!text) {
      els.catalogueStatus.hidden = true;
      return;
    }
    const label = document.createElement('span');
    label.textContent = text;
    els.catalogueStatus.append(label);
    if (typeof onRetry === 'function') {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'glass-btn';
      retry.textContent = 'Retry';
      retry.addEventListener('click', onRetry);
      els.catalogueStatus.append(retry);
    }
    els.catalogueStatus.hidden = false;
  }

  function renderFeatured() {
    const children = [];
    for (const section of state.featured) {
      const shelf = document.createElement('div');
      shelf.className = 'shelf';
      const heading = document.createElement('h2');
      heading.className = 'shelf-title';
      heading.textContent = section.title;
      const rail = document.createElement('div');
      rail.className = 'card-rail';
      const row = document.createElement('div');
      row.className = 'card-row';
      for (const collection of section.items) {
        row.append(createCollectionCard(collection));
      }
      rail.append(row);
      bindCardRail(row);
      shelf.append(heading, rail);
      children.push(shelf);
    }
    replaceChildren(els.catalogueFeatured, children);
  }

  async function loadFeatured(force = false) {
    if (state.featuredLoading) return;
    if (state.featuredLoaded && !force) {
      if (!state.detail) renderCatalogue();
      return;
    }

    state.featuredLoading = true;
    state.featuredLoaded = false;
    state.featured = [];

    if (!state.detail) {
      els.catalogueDetail.hidden = true;
      els.catalogueFeatured.hidden = true;
      replaceChildren(els.catalogueFeatured, []);
      setCatalogueStatus('');
      buildListSkeleton(els.catalogueSkeleton, { cards: 5, rows: 0 });
      els.catalogueSkeleton.hidden = false;
    }

    try {
      const data = await catalog('featured', { limit: 4 });
      state.featured = normalizeSections(data);
      state.featuredLoaded = true;
      state.featuredLoading = false;
      if (!state.detail) renderCatalogue();
    } catch (error) {
      state.featuredLoading = false;
      state.featuredLoaded = false;
      state.featured = [];
      if (!state.detail) {
        els.catalogueFeatured.hidden = true;
        els.catalogueSkeleton.hidden = true;
        setCatalogueStatus(cleanErrorMessage(error), {
          error: true,
          onRetry: () => loadFeatured(true),
        });
      }
    }
  }

  function renderDetail(detail) {
    els.catalogueDetail.hidden = false;
    els.catalogueFeatured.hidden = true;

    if (detail.loading) {
      replaceChildren(els.catalogueDetailHead, []);
      replaceChildren(els.catalogueDetailTracks, []);
      setCatalogueStatus('');
      buildListSkeleton(els.catalogueSkeleton, { cards: 3, rows: 6 });
      els.catalogueSkeleton.hidden = false;
      return;
    }
    els.catalogueSkeleton.hidden = true;

    if (detail.error) {
      replaceChildren(els.catalogueDetailHead, []);
      replaceChildren(els.catalogueDetailTracks, []);
      const retryCollection = {
        browseId: detail.browseId,
        kind: detail.kind,
        title: detail.title,
        subtitle: detail.subtitle,
        artwork: detail.artwork,
      };
      setCatalogueStatus(detail.error, {
        error: true,
        onRetry: () => openCollection(retryCollection),
      });
      return;
    }

    const head = [];
    const art = document.createElement('div');
    art.className = 'detail-art';
    const detailKind = String(detail.kind || '').toLowerCase();
    if (detailKind === 'album') {
      fillCover(art, { title: detail.title, artist: detail.subtitle || '', artwork: detail.artwork }, { fallbackSize: 40 });
    } else if (detailKind === 'artist') {
      fillCover(art, { title: detail.title, coverKind: 'artist', artwork: detail.artwork }, { fallbackSize: 40 });
    } else {
      fillArtwork(art, detail.artwork, { fallbackSize: 40 });
    }

    const copy = document.createElement('div');
    copy.className = 'detail-copy';

    const kind = document.createElement('div');
    kind.className = 'detail-kind';
    kind.textContent = kindLabel(detail.kind) || 'Album';
    copy.append(kind);

    const title = document.createElement('h2');
    title.className = 'detail-title';
    title.textContent = detail.title;
    copy.append(title);

    if (detail.subtitle) {
      const sub = document.createElement('div');
      sub.className = 'detail-sub';
      sub.textContent = detail.subtitle;
      copy.append(sub);
    }

    if (detail.description) {
      const desc = document.createElement('p');
      desc.className = 'detail-desc';
      desc.textContent = detail.description;
      copy.append(desc);
    }

    const actions = document.createElement('div');
    actions.className = 'detail-actions';
    const playAll = document.createElement('button');
    playAll.type = 'button';
    playAll.className = 'glass-btn';
    playAll.innerHTML = ICONS.play;
    playAll.append(document.createTextNode(' Play'));
    playAll.disabled = detail.tracks.length === 0;
    playAll.addEventListener('click', () => {
      if (detail.tracks.length) playTrack(detail.tracks[0], detail.tracks);
    });
    actions.append(playAll);
    copy.append(actions);

    head.push(art, copy);
    replaceChildren(els.catalogueDetailHead, head);

    if (detail.tracks.length) {
      setCatalogueStatus('');
      replaceChildren(
        els.catalogueDetailTracks,
        detail.tracks.map((track) => createTrackRow(track, detail.tracks)),
      );
    } else {
      setCatalogueStatus('No tracks.');
      replaceChildren(els.catalogueDetailTracks, []);
    }
  }

  function renderCatalogue() {
    if (state.detail) {
      renderDetail(state.detail);
      return;
    }

    els.catalogueDetail.hidden = true;
    if (!state.featuredLoading) els.catalogueSkeleton.hidden = true;
    if (state.featuredLoaded) {
      if (state.featured.length) {
        renderFeatured();
        setCatalogueStatus('');
        els.catalogueFeatured.hidden = false;
      } else {
        replaceChildren(els.catalogueFeatured, []);
        els.catalogueFeatured.hidden = true;
        setCatalogueStatus('Nothing to browse right now.');
      }
    }
    if (els.catalogueMeta) els.catalogueMeta.textContent = '';
  }

  async function loadCollection(seed, serial) {
    try {
      const data = await catalog('collection', { kind: seed.kind, browseId: seed.browseId });
      if (serial !== state.collectionSerial) return;
      const tracks = normalizeTracks(data && data.tracks);
      state.detail = {
        browseId: seed.browseId,
        kind: String((data && data.kind) || seed.kind || 'album').toLowerCase(),
        title: String((data && data.title) || seed.title || 'Untitled'),
        subtitle: String((data && data.subtitle) || seed.subtitle || ''),
        artwork: (data && data.artwork) || seed.artwork || null,
        description: data && typeof data.description === 'string' ? data.description.trim() : '',
        tracks,
        loading: false,
        error: null,
      };
      if (state.route === 'catalogue') renderCatalogue();
      syncAllRowStates();
    } catch (error) {
      if (serial !== state.collectionSerial) return;
      state.detail = {
        browseId: seed.browseId,
        kind: seed.kind,
        title: seed.title,
        subtitle: seed.subtitle,
        artwork: seed.artwork,
        tracks: [],
        loading: false,
        error: cleanErrorMessage(error),
      };
      if (state.route === 'catalogue') renderCatalogue();
    }
  }

  function openCollection(collection) {
    if (!collection || !collection.browseId) return;
    const seed = {
      browseId: collection.browseId,
      kind: String(collection.kind || 'album').toLowerCase(),
      title: collection.title || 'Untitled',
      subtitle: collection.subtitle || '',
      artwork: collection.artwork || null,
    };
    const serial = ++state.collectionSerial;
    state.detail = { ...seed, tracks: [], loading: true, error: null };

    if (currentRoute() !== 'catalogue') {
      window.location.hash = '#/catalogue';
    }
    renderCatalogue();
    loadCollection(seed, serial);
  }

  function closeDetail() {
    state.collectionSerial += 1;
    state.detail = null;
    if (!state.featuredLoaded) {
      loadFeatured(true);
    } else {
      renderCatalogue();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Cache page                                                          */
  /* ------------------------------------------------------------------ */

  function renderCache() {
    if (!els.cacheList) return;
    const entries = state.cacheEntries;
    const hasEntries = entries.length > 0;

    els.cacheEmpty.hidden = hasEntries;
    els.cacheClear.hidden = !hasEntries;
    els.cacheMeta.textContent = hasEntries
      ? `${state.cacheStats.count} cached · ${formatBytes(state.cacheStats.bytes)}`
      : '';

    if (!hasEntries) {
      replaceChildren(els.cacheList, []);
      return;
    }

    const queue = entries.map(cacheEntryToTrack).filter(Boolean);
    replaceChildren(
      els.cacheList,
      entries.map((entry) => createCacheRow(entry, queue)),
    );
  }

  async function refreshCache(showErrors = false) {
    if (!lilt) return;
    try {
      const data = await catalog('cacheList');
      applyCacheData(data);
      renderCache();
      syncDownloadButtons();
      updatePlayerDownload();
    } catch (error) {
      state.cacheLoaded = true;
      if (showErrors) showToast(cleanErrorMessage(error));
    }
  }

  async function removeCacheEntry(id) {
    if (!id) return;
    try {
      const data = await catalog('cacheRemove', { id });
      applyCacheData(data);
      renderCache();
      syncDownloadButtons();
      updatePlayerDownload();
    } catch (error) {
      showToast(cleanErrorMessage(error));
    }
  }

  async function clearCache() {
    try {
      const data = await catalog('cacheClear');
      applyCacheData(data && Array.isArray(data.entries) ? data : { entries: [], stats: {} });
      renderCache();
      syncDownloadButtons();
      updatePlayerDownload();
    } catch (error) {
      showToast(cleanErrorMessage(error));
    }
  }

  async function downloadTrack(track) {
    const clean = normalizeTrack(track);
    if (!clean || state.downloadsInFlight.has(clean.id)) return;

    const existing = cacheEntryFor(clean.id);
    if (existing && existing.pinned) {
      showToast('Already downloaded');
      return;
    }

    state.downloadsInFlight.add(clean.id);
    syncDownloadButtons();
    updatePlayerDownload();
    let downloaded = false;

    try {
      const data = await catalog('cacheDownload', { track: clean });
      if (data && (Array.isArray(data.entries) || data.stats)) {
        applyCacheData(data);
      }
      showToast(existing ? 'Saved offline' : 'Downloaded');
      renderCache();
      downloaded = true;
    } catch (error) {
      showToast(cleanErrorMessage(error));
    } finally {
      state.downloadsInFlight.delete(clean.id);
      syncDownloadButtons();
      updatePlayerDownload();
      if (downloaded) {
        document.querySelectorAll('[data-action="download"]').forEach((button) => {
          if (button.dataset.trackId === clean.id) pulseIcon(button);
        });
        if (state.currentTrack && state.currentTrack.id === clean.id) {
          pulseIcon(els.playerDownload);
        }
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Syncing row / player button states without re-rendering lists       */
  /* ------------------------------------------------------------------ */

  /* SF Symbols style bounce: one elastic scale pulse on the glyph when an
     action confirms. Used for saved, downloaded and queued icons. */
  function pulseIcon(button) {
    if (!button || prefersReducedMotion()) return;
    button.classList.remove('is-bouncing');
    void button.offsetWidth;
    button.classList.add('is-bouncing');
    button.addEventListener('animationend', () => button.classList.remove('is-bouncing'), { once: true });
  }

  function syncSaveButtons() {
    document.querySelectorAll('[data-action="save"]').forEach((button) => {
      const saved = isSaved(button.dataset.trackId);
      const wasActive = button.classList.contains('is-active');
      button.classList.toggle('is-active', saved);
      if (saved && !wasActive) pulseIcon(button);
      const label = saved ? 'Remove from library' : 'Save to library';
      button.title = saved ? 'Saved' : 'Save';
      button.setAttribute('aria-label', label);
    });
  }

  function syncDownloadButtons() {
    document.querySelectorAll('[data-action="download"]').forEach((button) => {
      const id = button.dataset.trackId;
      const entry = cacheEntryFor(id);
      const busy = state.downloadsInFlight.has(id);
      const label = busy
        ? 'Downloading…'
        : entry
          ? entry.pinned
            ? 'Saved offline'
            : 'Cached'
          : 'Download';
      button.classList.toggle('is-active', Boolean(entry));
      button.classList.toggle('is-busy', busy);
      button.disabled = busy;
      button.title = label;
      button.setAttribute('aria-label', label);
    });
  }

  function syncPlayingRows() {
    const id = state.currentTrack ? state.currentTrack.id : '';
    document.querySelectorAll('.track-row, .track-card').forEach((row) => {
      row.classList.toggle('is-playing', Boolean(id) && row.dataset.trackId === id);
    });
  }

  // Copy the player state to the app node so CSS can react to play/pause
  // (for example the now-playing equalizer bars).
  function watchPlaybackState() {
    if (!els.app || !els.player) return;
    const mirror = () => {
      els.app.dataset.playback = els.player.dataset.state || 'idle';
    };
    new MutationObserver(mirror).observe(els.player, {
      attributes: true,
      attributeFilter: ['data-state'],
    });
    mirror();
  }

  function syncAllRowStates() {
    syncSaveButtons();
    syncDownloadButtons();
    syncPlayingRows();
  }

  /* ------------------------------------------------------------------ */
  /* Playlists                                                           */
  /* ------------------------------------------------------------------ */

  function getPlaylist(id) {
    return state.playlists.find((playlist) => playlist.id === id) || null;
  }

  function playlistDuration(playlist) {
    return playlist.tracks.reduce((total, track) => total + (Number(track.duration) || 0), 0);
  }

  function createPlaylist(name, firstTrack) {
    const cleanName = String(name || '').trim().slice(0, 60);
    if (!cleanName) return null;
    const playlist = {
      id: `pl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      createdAt: Date.now(),
      tracks: [],
    };
    if (firstTrack) {
      const clean = normalizeTrack(firstTrack);
      if (clean) playlist.tracks.push(clean);
    }
    state.playlists = [playlist, ...state.playlists];
    saveLibrary();
    if (state.route === 'playlists') renderPlaylists();
    return playlist;
  }

  function renamePlaylist(id, name) {
    const playlist = getPlaylist(id);
    const cleanName = String(name || '').trim().slice(0, 60);
    if (!playlist || !cleanName) return;
    playlist.name = cleanName;
    saveLibrary();
    if (state.route === 'playlists') renderPlaylists();
  }

  function deletePlaylist(id) {
    const playlist = getPlaylist(id);
    if (!playlist) return;
    state.playlists = state.playlists.filter((item) => item.id !== id);
    if (state.playlistDetailId === id) state.playlistDetailId = null;
    saveLibrary();
    if (state.route === 'playlists') renderPlaylists();
    showToast(`Deleted playlist · ${playlist.name}`);
  }

  function addTrackToPlaylist(playlistId, track) {
    const playlist = getPlaylist(playlistId);
    const clean = normalizeTrack(track);
    if (!playlist || !clean) return false;
    if (playlist.tracks.some((item) => item.id === clean.id)) {
      showToast(`Already in ${playlist.name}`);
      return false;
    }
    playlist.tracks = playlist.tracks.concat([clean]);
    saveLibrary();
    if (state.route === 'playlists') renderPlaylists();
    showToast(`Added to ${playlist.name}`);
    return true;
  }

  function removeTrackFromPlaylist(playlistId, trackId) {
    const playlist = getPlaylist(playlistId);
    if (!playlist) return;
    playlist.tracks = playlist.tracks.filter((item) => item.id !== trackId);
    saveLibrary();
    if (state.route === 'playlists') renderPlaylists();
  }

  function fillPlaylistArt(container, playlist, fallbackSize = 34) {
    const seen = new Set();
    const covers = [];
    for (const track of playlist.tracks) {
      const url = safeImageUrl(track.artwork);
      if (!url || seen.has(url)) continue;
      seen.add(url);
      covers.push(url);
      if (covers.length >= 4) break;
    }
    container.classList.toggle('is-empty', covers.length === 0);
    if (!covers.length) {
      container.replaceChildren();
      container.insertAdjacentHTML('afterbegin', ICONS.playlist);
      return;
    }
    if (covers.length === 1) {
      fillArtwork(container, covers[0], { fallbackSize });
      return;
    }
    const mosaic = document.createElement('span');
    mosaic.className = 'playlist-mosaic';
    mosaic.dataset.count = String(covers.length);
    for (const url of covers) {
      const cell = document.createElement('span');
      cell.className = 'playlist-mosaic-cell';
      fillArtwork(cell, url, { fallbackSize });
      mosaic.append(cell);
    }
    container.replaceChildren(mosaic);
  }

  function createPlaylistCard(playlist) {
    const card = document.createElement('div');
    card.className = 'playlist-card';
    card.dataset.playlistId = playlist.id;

    const openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'playlist-card-main';
    openButton.title = `Open ${playlist.name}`;
    openButton.setAttribute('aria-label', `Open playlist ${playlist.name}`);

    const art = document.createElement('span');
    art.className = 'playlist-card-art';
    fillPlaylistArt(art, playlist, 34);

    const name = document.createElement('span');
    name.className = 'playlist-card-name';
    name.textContent = playlist.name;
    const sub = document.createElement('span');
    sub.className = 'playlist-card-sub';
    const count = playlist.tracks.length;
    sub.textContent = `${count} ${count === 1 ? 'song' : 'songs'}`;
    openButton.append(art, name, sub);
    openButton.addEventListener('click', () => {
      state.playlistDetailId = playlist.id;
      renderPlaylists();
    });

    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'playlist-card-play';
    play.title = `Play ${playlist.name}`;
    play.setAttribute('aria-label', `Play playlist ${playlist.name}`);
    play.innerHTML = ICONS.play;
    play.addEventListener('click', () => {
      if (!playlist.tracks.length) {
        showToast('This playlist has no songs yet.');
        return;
      }
      playTrack(playlist.tracks[0], playlist.tracks);
    });

    card.append(openButton, play);
    return card;
  }

  function renderPlaylistDetail(playlist) {
    const count = playlist.tracks.length;
    const total = playlistDuration(playlist);
    els.playlistDetailHead.replaceChildren();

    const art = document.createElement('div');
    art.className = 'playlist-detail-art';
    fillPlaylistArt(art, playlist, 40);

    const info = document.createElement('div');
    info.className = 'playlist-detail-info';
    const title = document.createElement('h2');
    title.className = 'playlist-detail-title';
    title.textContent = playlist.name;
    const meta = document.createElement('p');
    meta.className = 'playlist-detail-meta';
    meta.textContent = `${count} ${count === 1 ? 'song' : 'songs'}${total ? ` · ${Math.round(total / 60)} min` : ''}`;

    const actions = document.createElement('div');
    actions.className = 'playlist-detail-actions';
    const playAll = document.createElement('button');
    playAll.type = 'button';
    playAll.className = 'glass-btn playlist-play-all';
    playAll.innerHTML = `${ICONS.play}<span>Play all</span>`;
    playAll.disabled = count === 0;
    playAll.addEventListener('click', () => {
      if (!playlist.tracks.length) return;
      playTrack(playlist.tracks[0], playlist.tracks);
    });

    const shuffle = document.createElement('button');
    shuffle.type = 'button';
    shuffle.className = 'glass-btn';
    shuffle.innerHTML = `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-shuffle"/></svg><span>Shuffle</span>`;
    shuffle.disabled = count === 0;
    shuffle.addEventListener('click', () => {
      if (!playlist.tracks.length) return;
      const pick = playlist.tracks[Math.floor(Math.random() * playlist.tracks.length)];
      if (!state.shuffle) toggleShuffle();
      playTrack(pick, playlist.tracks);
    });

    const rename = document.createElement('button');
    rename.type = 'button';
    rename.className = 'icon-btn';
    rename.title = 'Rename playlist';
    rename.setAttribute('aria-label', `Rename playlist ${playlist.name}`);
    rename.innerHTML = ICONS.pencil;
    rename.addEventListener('click', () => openPlaylistDialog({ mode: 'rename', playlistId: playlist.id }));

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'icon-btn';
    remove.title = 'Delete playlist';
    remove.setAttribute('aria-label', `Delete playlist ${playlist.name}`);
    remove.innerHTML = ICONS.trash;
    remove.addEventListener('click', () => deletePlaylist(playlist.id));

    actions.append(playAll, shuffle, rename, remove);
    info.append(title, meta, actions);
    els.playlistDetailHead.append(art, info);

    if (count) {
      replaceChildren(
        els.playlistDetailTracks,
        playlist.tracks.map((track) => createTrackRow(track, playlist.tracks, { playlist })),
      );
    } else {
      const empty = document.createElement('div');
      empty.className = 'playlist-empty-hint';
      empty.textContent = 'No songs yet. Use the playlist button on any song to add it here.';
      replaceChildren(els.playlistDetailTracks, [empty]);
    }
  }

  function renderPlaylists() {
    if (!els.playlistsGrid) return;
    const totalSongs = state.playlists.reduce((sum, playlist) => sum + playlist.tracks.length, 0);
    if (els.playlistsMeta) {
      els.playlistsMeta.textContent = state.playlists.length
        ? `${state.playlists.length} ${state.playlists.length === 1 ? 'playlist' : 'playlists'} · ${totalSongs} ${totalSongs === 1 ? 'song' : 'songs'}`
        : '';
    }
    const active = state.playlistDetailId ? getPlaylist(state.playlistDetailId) : null;
    if (state.playlistDetailId && !active) state.playlistDetailId = null;

    if (active) {
      els.playlistsEmpty.hidden = true;
      els.playlistsGrid.hidden = true;
      els.playlistDetail.hidden = false;
      els.playlistDetail.classList.remove('is-entering');
      void els.playlistDetail.offsetWidth;
      els.playlistDetail.classList.add('is-entering');
      renderPlaylistDetail(active);
      return;
    }

    els.playlistDetail.hidden = true;
    if (!state.playlists.length) {
      els.playlistsEmpty.hidden = false;
      els.playlistsGrid.hidden = true;
      replaceChildren(els.playlistsGrid, []);
      return;
    }
    els.playlistsEmpty.hidden = true;
    els.playlistsGrid.hidden = false;
    replaceChildren(els.playlistsGrid, state.playlists.map(createPlaylistCard));
  }

  // Menus, panels and dialogs fade out briefly before they leave the layout.
  const exitTimers = new WeakMap();

  function hideWithExit(el) {
    if (!el || el.hidden) return;
    el.classList.remove('is-closing');
    void el.offsetWidth;
    el.classList.add('is-closing');
    window.clearTimeout(exitTimers.get(el));
    exitTimers.set(
      el,
      window.setTimeout(() => {
        if (!el.classList.contains('is-closing')) return;
        el.hidden = true;
        el.classList.remove('is-closing');
      }, prefersReducedMotion() ? 0 : 160),
    );
  }

  function showWithoutExit(el) {
    if (!el) return;
    window.clearTimeout(exitTimers.get(el));
    el.classList.remove('is-closing');
    el.hidden = false;
  }

  function closePlaylistMenu() {
    if (!state.playlistMenu.open) return;
    state.playlistMenu = { open: false, track: null };
    hideWithExit(els.playlistMenu);
  }

  function openPlaylistMenu(anchor, track) {
    if (!els.playlistMenu) return;
    closeSleepMenu();
    const clean = normalizeTrack(track);
    if (!clean) return;
    state.playlistMenu = { open: true, track: clean };

    const nodes = [];
    const title = document.createElement('div');
    title.className = 'sleep-menu-title';
    title.textContent = 'Add to playlist';
    nodes.push(title);

    state.playlists.forEach((playlist) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'sleep-option playlist-menu-option';
      option.setAttribute('role', 'menuitem');
      const label = document.createElement('span');
      label.className = 'playlist-menu-name';
      label.textContent = playlist.name;
      option.append(label);
      if (playlist.tracks.some((item) => item.id === clean.id)) {
        option.classList.add('is-in-playlist');
        option.insertAdjacentHTML('beforeend', ICONS.check);
      }
      option.addEventListener('click', () => {
        closePlaylistMenu();
        addTrackToPlaylist(playlist.id, clean);
      });
      nodes.push(option);
    });

    if (state.playlists.length) {
      const divider = document.createElement('div');
      divider.className = 'playlist-menu-divider';
      nodes.push(divider);
    }

    const create = document.createElement('button');
    create.type = 'button';
    create.className = 'sleep-option playlist-menu-new';
    create.setAttribute('role', 'menuitem');
    create.innerHTML = `<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><use href="#sf-plus"/></svg><span>New playlist…</span>`;
    create.addEventListener('click', () => {
      closePlaylistMenu();
      openPlaylistDialog({ mode: 'create', track: clean });
    });
    nodes.push(create);

    replaceChildren(els.playlistMenu, nodes);
    showWithoutExit(els.playlistMenu);
    els.playlistMenu.classList.remove('play-in');
    void els.playlistMenu.offsetWidth;
    els.playlistMenu.classList.add('play-in');

    const rect = anchor.getBoundingClientRect();
    const menuRect = els.playlistMenu.getBoundingClientRect();
    let left = Math.min(rect.left, window.innerWidth - menuRect.width - 12);
    let top = rect.bottom + 8;
    if (top + menuRect.height > window.innerHeight - 12) {
      top = Math.max(12, rect.top - menuRect.height - 8);
    }
    els.playlistMenu.style.left = `${Math.max(12, left)}px`;
    els.playlistMenu.style.top = `${top}px`;
  }

  function closePlaylistDialog() {
    if (!els.playlistDialog || els.playlistDialog.hidden) return;
    hideWithExit(els.playlistDialog);
    state.playlistDialog = { mode: null, track: null, playlistId: null };
  }

  function openPlaylistDialog({ mode, playlistId = null, track = null }) {
    if (!els.playlistDialog) return;
    state.playlistDialog = { mode, playlistId, track };
    const renaming = mode === 'rename';
    const playlist = renaming ? getPlaylist(playlistId) : null;
    els.playlistDialogTitle.textContent = renaming ? 'Rename playlist' : 'New playlist';
    els.playlistDialogSave.textContent = renaming ? 'Save' : 'Create';
    els.playlistDialogInput.value = playlist ? playlist.name : '';
    showWithoutExit(els.playlistDialog);
    els.playlistDialog.classList.remove('is-open');
    void els.playlistDialog.offsetWidth;
    els.playlistDialog.classList.add('is-open');
    window.setTimeout(() => {
      els.playlistDialogInput.focus();
      els.playlistDialogInput.select();
    }, 40);
  }

  function submitPlaylistDialog() {
    const name = els.playlistDialogInput.value.trim();
    if (!name) {
      els.playlistDialogInput.classList.remove('is-shaking');
      void els.playlistDialogInput.offsetWidth;
      els.playlistDialogInput.classList.add('is-shaking');
      return;
    }
    const { mode, playlistId, track } = state.playlistDialog;
    if (mode === 'rename' && playlistId) {
      renamePlaylist(playlistId, name);
      showToast(`Renamed to ${name}`);
    } else {
      const playlist = createPlaylist(name, track);
      if (playlist) showToast(track ? `Added to ${playlist.name}` : `Created playlist · ${playlist.name}`);
    }
    closePlaylistDialog();
  }

  /* ------------------------------------------------------------------ */
  /* Up next queue                                                       */
  /* ------------------------------------------------------------------ */

  function upcomingTracks() {
    if (state.queueIndex < 0) return [];
    return state.queue.slice(state.queueIndex + 1);
  }

  function syncQueueBadge() {
    const count = upcomingTracks().length;
    if (els.queueBadge) {
      els.queueBadge.hidden = count === 0;
      const nextText = count > 99 ? '99+' : String(count);
      if (els.queueBadge.textContent !== nextText) {
        els.queueBadge.textContent = nextText;
        if (count > 0 && !prefersReducedMotion()) {
          els.queueBadge.classList.remove('is-bumping');
          void els.queueBadge.offsetWidth;
          els.queueBadge.classList.add('is-bumping');
        }
      }
    }
    if (els.queueBtn) els.queueBtn.classList.toggle('is-active', count > 0 || state.queueOpen);
    if (els.fullscreenQueue) {
      els.fullscreenQueue.classList.toggle('is-active', count > 0 || state.queueOpen);
    }
  }

  function createQueueRow(track, { current = false } = {}) {
    const row = document.createElement('div');
    row.className = `queue-item${current ? ' is-current' : ''}`;

    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'queue-item-main';
    main.title = current ? track.title : `Play ${track.title}`;
    main.setAttribute('aria-label', current ? `Now playing: ${track.title}` : `Play ${track.title}`);
    if (current) main.disabled = true;

    const art = document.createElement('span');
    art.className = 'queue-art';
    fillCover(art, track, { fallbackSize: 16 });
    art.append(createEqualizerBars());

    const meta = document.createElement('span');
    meta.className = 'queue-meta';
    const title = document.createElement('span');
    title.className = 'queue-title';
    title.textContent = track.title;
    const sub = document.createElement('span');
    sub.className = 'queue-sub';
    sub.textContent = current ? `Now playing · ${track.artist}` : track.artist;
    meta.append(title, sub);
    main.append(art, meta);

    if (!current) {
      main.addEventListener('click', () => playTrack(track, state.queue));
    }
    row.append(main);

    if (!current) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-btn queue-remove';
      remove.title = 'Remove from queue';
      remove.setAttribute('aria-label', `Remove ${track.title} from queue`);
      remove.innerHTML = ICONS.trash;
      remove.addEventListener('click', () => removeFromQueue(track.id));
      row.append(remove);
    }

    return row;
  }

  function renderQueue() {
    if (!els.queueBody) return;
    const current = state.currentTrack
      ? state.queue[state.queueIndex] || state.currentTrack
      : null;
    const upcoming = upcomingTracks();
    if (els.queueCount) {
      els.queueCount.textContent = upcoming.length
        ? `${upcoming.length} ${upcoming.length === 1 ? 'track' : 'tracks'}`
        : '';
    }
    if (els.queueClear) els.queueClear.hidden = upcoming.length === 0;

    const nodes = [];
    if (current) nodes.push(createQueueRow(current, { current: true }));
    if (upcoming.length) {
      if (current) {
        const label = document.createElement('div');
        label.className = 'queue-section-label';
        label.textContent = 'Next';
        nodes.push(label);
      }
      upcoming.forEach((track) => nodes.push(createQueueRow(track)));
    } else {
      const empty = document.createElement('div');
      empty.className = 'queue-empty';
      const strong = document.createElement('strong');
      strong.textContent = 'Queue is empty';
      const hint = document.createElement('span');
      hint.textContent = 'Add songs from any list, or let the radio fill it.';
      empty.append(strong, hint);
      nodes.push(empty);
    }
    const currentId = current ? current.id : '';
    const switched = Boolean(currentId) && currentId !== state.queueCurrentId;
    state.queueCurrentId = currentId;
    // Keep the list where the user scrolled it when the queue is updated.
    const keepScroll = els.queueBody.scrollTop;
    replaceChildren(els.queueBody, nodes);
    if (keepScroll) els.queueBody.scrollTop = keepScroll;
    if (switched && state.queueOpen) {
      const active = els.queueBody.querySelector('.queue-item.is-current');
      if (active) active.classList.add('is-switching');
    }
    syncQueueBadge();
  }

  function openQueue() {
    if (!els.queuePanel) return;
    closeSleepMenu();
    renderQueue();
    state.queueOpen = true;
    showWithoutExit(els.queuePanel);
    syncQueueBadge();
  }

  function closeQueue() {
    if (!els.queuePanel || !state.queueOpen) return;
    state.queueOpen = false;
    hideWithExit(els.queuePanel);
    syncQueueBadge();
  }

  function toggleQueue() {
    if (state.queueOpen) closeQueue();
    else openQueue();
  }

  function addToQueue(track) {
    const clean = normalizeTrack(track);
    if (!clean) return false;
    if (!state.currentTrack) {
      playTrack(clean);
      return false;
    }
    if (state.queue.some((item) => item.id === clean.id)) {
      showToast('Already in the queue');
      return false;
    }
    state.queue = state.queue.concat([clean]);
    renderQueue();
    showToast(`Added to queue · ${clean.title}`);
    return true;
  }

  function removeFromQueue(trackId) {
    if (!trackId || state.queueIndex < 0) return;
    const index = state.queue.findIndex((item, i) => i > state.queueIndex && item.id === trackId);
    if (index < 0) return;
    state.queue = state.queue.filter((_, i) => i !== index);
    dropBlendIfNextGone();
    renderQueue();
  }

  function clearQueue() {
    if (state.queueIndex < 0) return;
    state.queue = state.queue.slice(0, state.queueIndex + 1);
    dropBlendIfNextGone();
    renderQueue();
    showToast('Queue cleared');
  }

  // A queue edit can remove the track an AutoMix blend is fading in.
  // Abort the blend so the current track plays to its end instead.
  function dropBlendIfNextGone() {
    const am = state.automix;
    const blend = am.blend;
    if (!blend || !blend.next) return;
    if (!state.queue.some((item) => item.id === blend.next.id)) abortBlend(true);
  }

  /* ------------------------------------------------------------------ */
  /* Sleep timer                                                         */
  /* ------------------------------------------------------------------ */

  function formatSleepRemaining(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    const pad = (value) => String(value).padStart(2, '0');
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
  }

  function sleepLabel() {
    const sleep = state.sleep;
    if (sleep.mode === 'off') return '';
    if (sleep.mode === 'track') return 'End of track';
    return formatSleepRemaining(sleep.endsAt - Date.now());
  }

  function updateSleepUI() {
    const active = state.sleep.mode !== 'off';
    const label = sleepLabel();
    if (els.sleepChip) {
      els.sleepChip.hidden = !active;
      if (els.sleepChipText) els.sleepChipText.textContent = label ? `Sleep ${label}` : 'Sleep';
      els.sleepChip.title = active ? `Sleep timer: ${label}` : 'Sleep timer';
    }
    if (els.fullscreenSleepLabel) {
      els.fullscreenSleepLabel.hidden = !active;
      els.fullscreenSleepLabel.textContent = active ? label : '';
    }
    document.querySelectorAll('[data-sleep-toggle]').forEach((button) => {
      button.classList.toggle('is-active', active || state.sleepMenuOpen);
      const title = active ? `Sleep timer: ${label}` : 'Sleep timer (T)';
      button.title = title;
      button.setAttribute('aria-label', active ? `Sleep timer: ${label}` : 'Sleep timer');
    });
    if (els.sleepChip) {
      els.sleepChip.setAttribute('aria-label', active ? `Sleep timer: ${label}` : 'Sleep timer');
    }
    els.sleepOptions.forEach((option) => {
      const isOn = (option.dataset.sleep || 'off') === state.sleep.mode;
      option.classList.toggle('is-active', isOn);
      option.setAttribute('aria-checked', String(isOn));
    });
  }

  function stopSleepTick() {
    if (state.sleepInterval) {
      window.clearInterval(state.sleepInterval);
      state.sleepInterval = 0;
    }
  }

  function endSleepTimer(reason) {
    stopSleepTick();
    state.sleep = { mode: 'off', endsAt: 0 };
    updateSleepUI();
    if (els.audio && !els.audio.paused && (reason === 'timer' || reason === 'track')) els.audio.pause();
    if (reason === 'track') showToast('Sleep timer: end of track');
    else if (reason === 'timer') showToast('Sleep timer ended');
  }

  function setSleepTimer(value) {
    stopSleepTick();
    if (value === 'off') {
      state.sleep = { mode: 'off', endsAt: 0 };
      updateSleepUI();
      closeSleepMenu();
      return;
    }
    if (value === 'track') {
      state.sleep = { mode: 'track', endsAt: 0 };
      state.sleepInterval = window.setInterval(() => {
        if (!state.currentTrack) endSleepTimer('timer');
      }, 2000);
      updateSleepUI();
      closeSleepMenu();
      showToast('Sleep timer: end of track');
      return;
    }
    const minutes = Math.max(1, Number(value) || 0);
    state.sleep = { mode: String(minutes), endsAt: Date.now() + minutes * 60000 };
    state.sleepInterval = window.setInterval(() => {
      if (state.sleep.mode === 'off' || state.sleep.mode === 'track') return;
      if (Date.now() >= state.sleep.endsAt) endSleepTimer('timer');
      else updateSleepUI();
    }, 500);
    updateSleepUI();
    closeSleepMenu();
    showToast(`Sleep timer: ${minutes} minutes`);
  }

  function openSleepMenu(anchor) {
    if (!els.sleepMenu) return;
    state.sleepMenuOpen = true;
    showWithoutExit(els.sleepMenu);
    const fromFullscreen = Boolean(anchor && anchor.closest('.fullscreen-player'));
    els.sleepMenu.classList.toggle('from-fullscreen', fromFullscreen);
    els.sleepMenu.classList.toggle('from-sidebar', !fromFullscreen);
    updateSleepUI();
  }

  function closeSleepMenu() {
    if (!els.sleepMenu || !state.sleepMenuOpen) return;
    state.sleepMenuOpen = false;
    hideWithExit(els.sleepMenu);
    updateSleepUI();
  }

  function toggleSleepMenu(anchor) {
    if (state.sleepMenuOpen) closeSleepMenu();
    else openSleepMenu(anchor);
  }

  /* ------------------------------------------------------------------ */
  /* Keyboard shortcuts overlay                                          */
  /* ------------------------------------------------------------------ */

  function openShortcuts() {
    if (!els.shortcutsLayer) return;
    closeSleepMenu();
    state.shortcutsOpen = true;
    els.shortcutsLayer.hidden = false;
    void els.shortcutsLayer.offsetWidth;
    els.shortcutsLayer.classList.add('is-open');
    if (els.shortcutsClose) els.shortcutsClose.focus({ preventScroll: true });
  }

  function closeShortcuts() {
    if (!els.shortcutsLayer || !state.shortcutsOpen) return;
    state.shortcutsOpen = false;
    els.shortcutsLayer.classList.remove('is-open');
    window.setTimeout(() => {
      if (!state.shortcutsOpen) els.shortcutsLayer.hidden = true;
    }, 240);
    if (els.shortcutsBtn && !state.fullscreenOpen) els.shortcutsBtn.focus({ preventScroll: true });
  }

  function toggleShortcuts() {
    if (state.shortcutsOpen) closeShortcuts();
    else openShortcuts();
  }

  /* ------------------------------------------------------------------ */
  /* Player                                                              */
  /* ------------------------------------------------------------------ */

  function setPlayerStatus(message) {
    if (els.playerStatus) els.playerStatus.textContent = message || '';
  }

  function setToggleLabel() {
    const current = els.player.dataset.state || 'idle';
    const label =
      current === 'playing' ? 'Pause' : current === 'loading' ? 'Loading' : 'Play';
    if (els.playerToggle) {
      els.playerToggle.setAttribute('aria-label', label);
      els.playerToggle.title = label;
    }
    if (els.fullscreenPlayer) els.fullscreenPlayer.dataset.state = current;
    if (els.fullscreenToggle) {
      els.fullscreenToggle.setAttribute('aria-label', label);
      els.fullscreenToggle.title = label;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Fullscreen player and lyrics                                        */
  /* ------------------------------------------------------------------ */

  function parseSyncedLyrics(text) {
    const lines = [];
    const seen = new Set();
    for (const raw of String(text || '').split(/\r?\n/)) {
      const stamps = [...raw.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
      if (!stamps.length) continue;
      const body = raw
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/<[^>]*>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!body) continue;
      for (const stamp of stamps) {
        const minutes = Number(stamp[1]);
        const seconds = Number(String(stamp[2]).replace(':', '.'));
        if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) continue;
        const time = minutes * 60 + seconds;
        const key = `${time.toFixed(2)}|${body}`;
        if (seen.has(key)) continue;
        seen.add(key);
        lines.push({ time, text: body });
      }
    }
    lines.sort((a, b) => a.time - b.time);
    return lines;
  }

  function lyricsStateFromPayload(payload) {
    if (!payload) return { status: 'empty', lines: [], synced: false, wordSynced: false };
    // The main process parses LRCLIB synced lyrics and Lyricsfile YAML into lines.
    if (Array.isArray(payload.lines) && payload.lines.length) {
      const wordSynced = Boolean(payload.wordSynced);
      const timed = payload.lines
        .filter((line) => line && line.time != null && line.text)
        .map((line) => ({ time: Number(line.time), text: String(line.text) }))
        .filter((line) => Number.isFinite(line.time))
        .sort((a, b) => a.time - b.time);
      if (timed.length) return { status: 'ready', lines: timed, synced: true, wordSynced };
      const plainLines = payload.lines
        .filter((line) => line && line.text)
        .map((line) => ({ time: null, text: String(line.text) }));
      if (plainLines.length) return { status: 'ready', lines: plainLines, synced: false, wordSynced: false };
    }
    const synced = parseSyncedLyrics(payload.syncedLyrics);
    if (synced.length) return { status: 'ready', lines: synced, synced: true, wordSynced: false };
    const plain = String(payload.plainLyrics || '').replace(/\r/g, '').trim();
    if (plain) {
      const lines = plain
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((text) => ({ time: null, text }));
      if (lines.length) return { status: 'ready', lines, synced: false };
    }
    if (payload.instrumental) return { status: 'instrumental', lines: [], synced: false };
    return { status: 'empty', lines: [], synced: false };
  }

  function formatLyricsOffset(ms) {
    if (!ms) return '0.0s';
    const sign = ms > 0 ? '+' : '−';
    return `${sign}${(Math.abs(ms) / 1000).toFixed(1)}s`;
  }

  function updateLyricsOffsetUI() {
    const ms = state.lyricsOffsetMs;
    if (els.lyricsOffsetValue) {
      els.lyricsOffsetValue.textContent = formatLyricsOffset(ms);
      els.lyricsOffsetValue.classList.toggle('is-adjusted', ms !== 0);
      const value = `${ms > 0 ? '+' : ms < 0 ? '−' : ''}${(Math.abs(ms) / 1000).toFixed(1)}`;
      els.lyricsOffsetValue.setAttribute('aria-label', `Lyrics offset ${value} seconds`);
    }
    if (els.lyricsResetOffset) els.lyricsResetOffset.hidden = ms === 0;
  }

  function setLyricsOffset(ms) {
    state.lyricsOffsetMs = Math.max(-60000, Math.min(60000, Math.round(ms)));
    if (state.lyrics.status === 'ready' && state.lyrics.synced) {
      if (els.lyricsContent) {
        els.lyricsContent
          .querySelectorAll('.lyric-line.is-active')
          .forEach((node) => node.classList.remove('is-active'));
      }
      state.lyrics.activeIndex = -1;
    }
    updateLyricsOffsetUI();
    updateLyricsActive(true);
  }

  /* Liner lyrics motion engine.
     Ported from the Lilt source (ios/LyricSettleCore/LinerLyricsCore.swift and
     ios/MOTIF/LinerLyricsCanvas.swift):
     - LinerEasing.scroll cubic-bezier(0.86, 0, 0.2, 1)
     - LinerScrollPlan (active line centred at 50% of the viewport)
     - LinerScrollFollower (glides on line enter, pinned group end and jumps)
     - LinerScrollMotion (lines stretch into the move and land with weight)
     - LyricSettle.activeSpring (spring pop on the active line, 0.36 / 0.58) */

  const LYRICS_TARGET_RATIO = 0.5;
  const LYRICS_TIME_OFFSET_MS = 500;
  const LYRICS_EARLY_CONSIDER_MS = 540;
  const LYRICS_ENDING_THRESHOLD_MS = 500;
  const LYRICS_GLIDE_BASE_MS = 750;
  const LYRICS_GLIDE_MAX_MS = 1900;
  const LYRICS_GLIDE_MIN_PX = 2;
  const LYRICS_ACTIVE_SPRING = { response: 0.36, dampingFraction: 0.58, delay: 0 };
  const LYRICS_ACTIVE_SCALE_BOOST = 0.05;

  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
  }

  function makeCubicBezier(x1, y1, x2, y2) {
    const ax = 3 * x1 - 3 * x2 + 1;
    const bx = 3 * x2 - 6 * x1;
    const cx = 3 * x1;
    const ay = 3 * y1 - 3 * y2 + 1;
    const by = 3 * y2 - 6 * y1;
    const cy = 3 * y1;
    const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
    const sampleY = (t) => ((ay * t + by) * t + cy) * t;
    const slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    const solve = (x) => {
      let t = x;
      for (let i = 0; i < 6; i += 1) {
        const error = sampleX(t) - x;
        const slope = slopeX(t);
        if (Math.abs(error) < 1e-5 || Math.abs(slope) < 1e-6) break;
        t -= error / slope;
      }
      if (t >= 0 && t <= 1 && Math.abs(sampleX(t) - x) < 1e-4) return t;
      let low = 0;
      let high = 1;
      t = x;
      for (let i = 0; i < 20; i += 1) {
        if (sampleX(t) < x) low = t;
        else high = t;
        t = (low + high) / 2;
      }
      return t;
    };
    return (progress) => {
      const x = Math.max(0, Math.min(1, progress));
      if (x === 0 || x === 1) return x;
      return sampleY(solve(x));
    };
  }

  const lyricsEaseScroll = makeCubicBezier(0.86, 0, 0.2, 1);

  // LyricSettle.progress: damped spring response for the active line pop.
  function lyricsSpringProgress(elapsed, spring) {
    const time = elapsed - spring.delay;
    if (time <= 0) return 0;
    const damping = Math.min(Math.max(spring.dampingFraction, 0.05), 0.95);
    const response = Math.max(spring.response, 0.05);
    const omega = (2 * Math.PI) / response;
    const dampedOmega = omega * Math.sqrt(1 - damping * damping);
    const decay = Math.exp(-damping * omega * time);
    const value =
      1 -
      decay *
        (Math.cos(dampedOmega * time) +
          ((damping * omega) / dampedOmega) * Math.sin(dampedOmega * time));
    return Math.max(0, value);
  }

  function lyricLineNodes() {
    if (!els.lyricsContent) return [];
    return [...els.lyricsContent.querySelectorAll('.lyric-line')];
  }

  function lyricsMaxScroll() {
    const scroll = els.lyricsScroll;
    if (!scroll) return 0;
    return Math.max(0, scroll.scrollHeight - scroll.clientHeight);
  }

  function lyricsViewportHeight() {
    return els.lyricsScroll ? els.lyricsScroll.clientHeight : 0;
  }

  function updateLyricsEdges() {
    if (!els.lyricsViewport || !els.lyricsScroll) return;
    const max = lyricsMaxScroll();
    const pos = state.lyricsMotion.position;
    els.lyricsViewport.classList.toggle('is-at-top', pos <= 4);
    els.lyricsViewport.classList.toggle('is-at-bottom', max - pos <= 4);
  }

  function setLyricsPadding() {
    if (!els.lyricsContent) return;
    const height = lyricsViewportHeight();
    els.lyricsContent.style.paddingBottom = `${Math.max(40, Math.round(height * 0.5))}px`;
  }

  // ---- Boxes and scroll plan (LinerScrollPlan) ----

  function measureLyricsBoxes() {
    const lines = state.lyrics.lines;
    const nodes = lyricLineNodes();
    const boxes = [];
    nodes.forEach((node, index) => {
      const line = lines[index];
      if (!line) return;
      const startMs = Number.isFinite(line.time) ? line.time * 1000 : 0;
      const next = lines[index + 1];
      const nextStartMs =
        next && Number.isFinite(next.time) ? next.time * 1000 : startMs + 8000;
      boxes.push({
        top: node.offsetTop,
        height: node.offsetHeight,
        startMs,
        endMs: Math.max(startMs + 400, nextStartMs),
        nextStartMs,
      });
    });
    state.lyricsBoxes = boxes;
    return boxes;
  }

  function lyricsPlanActive(boxes, scrollTime) {
    const active = [];
    boxes.forEach((box, index) => {
      if (
        scrollTime >= box.startMs - LYRICS_EARLY_CONSIDER_MS &&
        (scrollTime < box.nextStartMs || scrollTime < box.endMs)
      ) {
        active.push(index);
      }
    });
    if (!active.length && boxes.length) return [0];
    return active;
  }

  function lyricsPlanAnchor(boxes, sung, scrollTime) {
    const running = sung.filter((index) => {
      const line = boxes[index];
      return line.startMs <= scrollTime && scrollTime < line.endMs;
    });
    if (running.length) return running[running.length - 1];
    const started = sung.filter((index) => boxes[index].startMs <= scrollTime);
    if (started.length) return started[started.length - 1];
    return sung.length ? sung[0] : 0;
  }

  function lyricsScrollTarget(boxes, scrollTime, viewportHeight) {
    if (!boxes.length) return { active: [], scrollTop: 0, anchor: 0, overflows: false };
    const active = lyricsPlanActive(boxes, scrollTime);
    const sung = active.filter(
      (index, position) =>
        scrollTime < boxes[index].endMs - LYRICS_ENDING_THRESHOLD_MS ||
        position === active.length - 1,
    );
    const anchorIndex = lyricsPlanAnchor(boxes, sung, scrollTime);
    if (!sung.length) {
      return { active, scrollTop: 0, anchor: anchorIndex, overflows: false };
    }
    const first = boxes[sung[0]];
    const last = boxes[sung[sung.length - 1]];
    const anchor = boxes[anchorIndex];
    let centre = 0;
    for (const index of sung) centre += boxes[index].top + boxes[index].height / 2;
    centre /= sung.length;
    let scrollTop = centre - viewportHeight * LYRICS_TARGET_RATIO;
    scrollTop = Math.max(scrollTop, last.top + last.height - viewportHeight);
    scrollTop = Math.min(scrollTop, last.top);
    scrollTop = Math.min(scrollTop, first.top);
    scrollTop = Math.max(scrollTop, anchor.top + anchor.height - viewportHeight);
    scrollTop = Math.min(scrollTop, anchor.top);
    return {
      active,
      scrollTop,
      anchor: anchorIndex,
      overflows: last.top + last.height - first.top > viewportHeight,
    };
  }

  // ---- Scroll follower (LinerScrollFollower) ----

  function resetLyricsFollower() {
    state.lyricsFollower = { committed: [], pinned: null, lastTimeMs: null, forced: true };
  }

  function lyricsFollowerDecide(timeMs, viewportHeight) {
    const boxes = state.lyricsBoxes;
    if (!boxes.length) return null;
    const follower = state.lyricsFollower;
    const scrollTime = timeMs + LYRICS_TIME_OFFSET_MS;
    let jumped;
    if (follower.lastTimeMs != null) jumped = Math.abs(timeMs - follower.lastTimeMs) > 500;
    else jumped = true;
    follower.lastTimeMs = timeMs;
    const target = lyricsScrollTarget(boxes, scrollTime, viewportHeight);
    const entered = target.active.some(
      (index) => !follower.committed.includes(index) && scrollTime >= boxes[index].startMs,
    );
    const pinnedEnded =
      follower.pinned != null
        ? follower.pinned !== target.anchor &&
          (!target.active.includes(follower.pinned) || scrollTime >= boxes[follower.pinned].endMs)
        : false;
    if (!follower.forced && !jumped && !entered && !pinnedEnded) return null;
    follower.forced = false;
    follower.committed = target.active.slice();
    follower.pinned = target.overflows ? target.anchor : null;
    return {
      scrollTop: target.scrollTop,
      anchor: target.active.length ? target.active[target.active.length - 1] : 0,
    };
  }

  // ---- Scroll motion (LinerScrollMotion) ----

  function lyricsGlideDuration(relativeIndex, delta) {
    const distance = Math.abs(relativeIndex);
    const above = (relativeIndex < 0 && delta >= 0) || (relativeIndex > 0 && delta < 0);
    if (above) return LYRICS_GLIDE_BASE_MS + Math.min(distance, 6) * 20;
    return LYRICS_GLIDE_BASE_MS + Math.log(distance + 2) * 80 + (distance + 1) * 20;
  }

  function lyricsGlideOffset(index, now) {
    let offset = 0;
    for (const glide of state.lyricsMotion.glides) {
      const duration = lyricsGlideDuration(index - glide.anchor, glide.delta);
      const progress = Math.max(0, Math.min(1, (now - glide.startedAt) / duration));
      offset += glide.delta * (1 - lyricsEaseScroll(progress));
    }
    return offset;
  }

  function applyLyricsGlideOffsets(now) {
    const nodes = lyricLineNodes();
    if (!state.lyricsMotion.glides.length) {
      nodes.forEach((node) => node.style.removeProperty('--glide'));
      return;
    }
    nodes.forEach((node, index) => {
      const offset = lyricsGlideOffset(index, now);
      if (Math.abs(offset) > 0.05) node.style.setProperty('--glide', `${offset.toFixed(2)}px`);
      else node.style.removeProperty('--glide');
    });
  }

  function clearLyricsGlides() {
    state.lyricsMotion.glides = [];
    applyLyricsGlideOffsets(0);
  }

  function lyricsMotionJumpTo(value) {
    const target = Math.max(0, Math.min(lyricsMaxScroll(), value));
    state.lyricsMotion.position = target;
    state.lyricsMotion.glides = [];
    if (els.lyricsScroll) els.lyricsScroll.scrollTop = target;
    applyLyricsGlideOffsets(0);
    updateLyricsEdges();
  }

  function lyricsMotionScrollTo(value) {
    const target = Math.max(0, Math.min(lyricsMaxScroll(), value));
    state.lyricsMotion.position = target;
    if (els.lyricsScroll) els.lyricsScroll.scrollTop = target;
    updateLyricsEdges();
  }

  function lyricsMotionGlideTo(value, anchor, now) {
    const target = Math.max(0, Math.min(lyricsMaxScroll(), value));
    const delta = target - state.lyricsMotion.position;
    if (Math.abs(delta) <= LYRICS_GLIDE_MIN_PX) {
      lyricsMotionJumpTo(target);
      return;
    }
    state.lyricsMotion.glides.push({ delta, startedAt: now, anchor });
    state.lyricsMotion.position = target;
    if (els.lyricsScroll) els.lyricsScroll.scrollTop = target;
    updateLyricsEdges();
    ensureLyricsFrame();
  }

  // ---- Active line pop (LyricSettle.activeSpring) ----

  function setLyricLineScale(node, scale) {
    if (!node) return;
    const value = Math.abs(scale - 1) < 0.0005 ? '' : scale.toFixed(4);
    if (node._lyricsPop === value) return;
    node._lyricsPop = value;
    if (!value) node.style.removeProperty('--pop');
    else node.style.setProperty('--pop', value);
  }

  function updateLyricsPop(now) {
    const lyrics = state.lyrics;
    const nodes = lyricLineNodes();
    if (!lyrics.synced) {
      nodes.forEach((node) => setLyricLineScale(node, 1));
      state.lyricsPop = { index: -1, moving: false };
      return false;
    }
    const index = lyrics.activeIndex;
    if (index < 0 || !nodes[index]) {
      nodes.forEach((node) => setLyricLineScale(node, 1));
      state.lyricsPop = { index: -1, moving: false };
      return false;
    }
    if (prefersReducedMotion()) {
      nodes.forEach((node, i) =>
        setLyricLineScale(node, i === index ? 1 + LYRICS_ACTIVE_SCALE_BOOST : 1),
      );
      state.lyricsPop = { index, moving: false };
      return false;
    }
    const line = lyrics.lines[index];
    const current = lyricsCurrentTime();
    const elapsed = Math.max(0, current - (line ? line.time : 0));
    const progress = lyricsSpringProgress(elapsed, LYRICS_ACTIVE_SPRING);
    // A paused track never advances elapsed time. Settle the scale at once so
    // the frame loop can stop instead of spinning while paused.
    if (!els.audio || els.audio.paused) {
      nodes.forEach((node, i) =>
        setLyricLineScale(node, i === index ? 1 + LYRICS_ACTIVE_SCALE_BOOST : 1),
      );
      state.lyricsPop = { index, moving: false };
      return false;
    }
    const scale = 1 + LYRICS_ACTIVE_SCALE_BOOST * progress;
    nodes.forEach((node, i) => setLyricLineScale(node, i === index ? scale : 1));
    const moving = elapsed >= 0 && elapsed < 1.5 && Math.abs(progress - 1) > 0.005;
    state.lyricsPop = { index, moving };
    return moving;
  }

  function resetLyricsScroll() {
    stopLyricsFrame();
    state.lyricsFollower = { committed: [], pinned: null, lastTimeMs: null, forced: true };
    state.lyricsMotion = { position: 0, glides: [] };
    state.lyricsBoxes = [];
    state.lyricsFlingVel = 0;
    state.lyricsFlingLast = 0;
    state.lyricsPop = { index: -1, moving: false };
    if (els.lyricsScroll) els.lyricsScroll.scrollTop = 0;
    lyricLineNodes().forEach((node) => {
      node.style.removeProperty('--glide');
      node.style.removeProperty('--pop');
      node._lyricsPop = undefined;
    });
    updateLyricsEdges();
  }

  function lyricsCurrentTime() {
    const audio = els.audio;
    const raw = audio && Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    return raw - state.lyricsOffsetMs / 1000;
  }

  function syncLyricsActiveIndex() {
    const lyrics = state.lyrics;
    const current = lyricsCurrentTime();
    let index = -1;
    for (let i = 0; i < lyrics.lines.length; i += 1) {
      if (lyrics.lines[i].time <= current + 0.12) index = i;
      else break;
    }
    if (index !== lyrics.activeIndex) {
      const nodes = lyricLineNodes();
      nodes.forEach((node) => node.classList.remove('is-active'));
      lyrics.activeIndex = index;
      if (index >= 0 && nodes[index]) nodes[index].classList.add('is-active');
    }
    return current;
  }

  function applyLyricsFollow(timeMs, now, animate) {
    const scroll = els.lyricsScroll;
    if (!scroll) return;
    const viewportHeight = lyricsViewportHeight();
    if (!viewportHeight) return;
    if (!state.lyricsBoxes.length) measureLyricsBoxes();
    const decision = lyricsFollowerDecide(timeMs, viewportHeight);
    if (!decision) return;
    if (!animate || prefersReducedMotion()) lyricsMotionJumpTo(decision.scrollTop);
    else lyricsMotionGlideTo(decision.scrollTop, decision.anchor, now);
  }

  // ---- Frame driver ----

  function ensureLyricsFrame() {
    if (!state.lyricsFrame) state.lyricsFrame = window.requestAnimationFrame(stepLyricsFrame);
  }

  function stopLyricsFrame() {
    if (state.lyricsFrame) {
      window.cancelAnimationFrame(state.lyricsFrame);
      state.lyricsFrame = 0;
    }
    stopLyricsIdle();
    state.lyricsFlingVel = 0;
    if (state.lyricsMotion) state.lyricsMotion.glides = [];
  }

  function stopLyricsIdle() {
    if (state.lyricsIdleTimer) {
      window.clearInterval(state.lyricsIdleTimer);
      state.lyricsIdleTimer = 0;
    }
  }

  // While the fullscreen player is open and a synced song plays, the active
  // line changes only every few seconds. A slow timer wakes the frame loop
  // for that check; the loop itself runs only while a glide, a fling or a
  // line pop is moving. A permanent requestAnimationFrame loop made Chromium
  // present frames at the display rate for the whole song, which kept the
  // GPU process near 100% CPU on this machine.
  function ensureLyricsIdle() {
    if (state.lyricsIdleTimer) return;
    state.lyricsIdleTimer = window.setInterval(() => {
      if (state.lyricsFrame) return;
      if (state.lyrics.status !== 'ready' || !state.lyrics.synced) {
        stopLyricsIdle();
        return;
      }
      if (!state.fullscreenOpen || !els.audio || els.audio.paused) {
        stopLyricsIdle();
        return;
      }
      ensureLyricsFrame();
    }, 120);
  }

  function stepLyricsFrame(now) {
    state.lyricsFrame = 0;
    if (!els.lyricsScroll || state.lyrics.status !== 'ready') return;
    const synced = state.lyrics.synced;
    const playing = Boolean(els.audio && !els.audio.paused);

    if (synced) {
      const current = syncLyricsActiveIndex();
      if (Date.now() >= state.lyricsFreeUntil) {
        applyLyricsFollow(current * 1000, now, playing);
      }
    }

    // Wheel fling: same exponential decay as Liner's pan deceleration.
    let flingActive = false;
    if (synced && state.lyricsFlingVel !== 0) {
      const delta = state.lyricsFlingLast
        ? Math.max(8, Math.min(now - state.lyricsFlingLast, 34))
        : 16;
      state.lyricsFlingLast = now;
      const before = state.lyricsMotion.position;
      lyricsMotionScrollTo(before + state.lyricsFlingVel * delta);
      const hitEdge = Math.abs(state.lyricsMotion.position - before) < 0.01;
      state.lyricsFlingVel *= Math.exp(-delta / 500);
      if (hitEdge || Math.abs(state.lyricsFlingVel) < 0.005) state.lyricsFlingVel = 0;
      else flingActive = true;
    } else {
      state.lyricsFlingLast = 0;
    }

    const glides = state.lyricsMotion.glides.filter(
      (glide) => now - glide.startedAt < LYRICS_GLIDE_MAX_MS,
    );
    state.lyricsMotion.glides = glides;
    applyLyricsGlideOffsets(now);
    const popMoving = synced ? updateLyricsPop(now) : false;
    updateLyricsEdges();

    const keepRunning = synced && state.fullscreenOpen && playing;
    if (glides.length || flingActive || popMoving) ensureLyricsFrame();
    else if (keepRunning) ensureLyricsIdle();
    else stopLyricsIdle();
  }

  function scrollLyricsBy(delta) {
    if (!els.lyricsScroll) return;
    pauseLyricsFollow();
    const before = state.lyricsMotion.position;
    lyricsMotionScrollTo(before + delta);
    state.lyricsFlingVel = Math.max(
      -4.5,
      Math.min(4.5, state.lyricsFlingVel * 0.4 + delta * 0.004),
    );
    state.lyricsFlingLast = 0;
    ensureLyricsFrame();
  }

  function pauseLyricsFollow() {
    window.clearTimeout(state.lyricsFollowTimer);
    state.lyricsFreeUntil = Date.now() + 6000;
    state.lyricsFollowTimer = window.setTimeout(() => {
      state.lyricsFollowTimer = 0;
      state.lyricsFreeUntil = 0;
      resetLyricsFollower();
      updateLyricsActive(false, true);
      if (state.fullscreenOpen) ensureLyricsFrame();
    }, 6000);
  }

  function resumeLyricsFollow() {
    window.clearTimeout(state.lyricsFollowTimer);
    state.lyricsFollowTimer = 0;
    state.lyricsFreeUntil = 0;
    resetLyricsFollower();
    clearLyricsGlides();
    ensureLyricsFrame();
  }

  function updateLyricsActive(force = false, auto = false) {
    const lyrics = state.lyrics;
    if (lyrics.status !== 'ready' || !lyrics.synced) return;
    if (!els.audio || !els.lyricsContent || !els.lyricsScroll) return;
    const current = syncLyricsActiveIndex();
    const now = performance.now();
    if (force) {
      resetLyricsFollower();
      applyLyricsFollow(current * 1000, now, false);
      updateLyricsPop(now);
    } else if (auto) {
      applyLyricsFollow(current * 1000, now, !els.audio.paused);
      updateLyricsPop(now);
    }
    updateLyricsEdges();
  }

  function updateFullscreenModes() {
    if (els.fullscreenShuffle) {
      els.fullscreenShuffle.classList.toggle('is-active', state.shuffle);
      els.fullscreenShuffle.setAttribute('aria-pressed', String(state.shuffle));
      els.fullscreenShuffle.title = state.shuffle ? 'Shuffle on' : 'Shuffle';
      els.fullscreenShuffle.setAttribute('aria-label', state.shuffle ? 'Shuffle on' : 'Shuffle');
    }
    if (els.fullscreenRepeat) {
      const mode = state.repeat || 'off';
      els.fullscreenRepeat.classList.toggle('is-active', mode !== 'off');
      els.fullscreenRepeat.classList.toggle('is-one', mode === 'one');
      els.fullscreenRepeat.setAttribute('aria-pressed', String(mode !== 'off'));
      const label = mode === 'one' ? 'Repeat one' : mode === 'all' ? 'Repeat all' : 'Repeat';
      els.fullscreenRepeat.title = label;
      els.fullscreenRepeat.setAttribute('aria-label', label);
    }
  }

  function toggleShuffle() {
    state.shuffle = !state.shuffle;
    updateFullscreenModes();
  }

  function cycleRepeat() {
    const order = ['off', 'all', 'one'];
    const current = order.indexOf(state.repeat || 'off');
    state.repeat = order[(current + 1) % order.length];
    updateFullscreenModes();
  }

  function updateLyricsNotch() {
    const lyrics = state.lyrics;
    const synced = lyrics.status === 'ready' && lyrics.synced;
    const loading = lyrics.status === 'loading';
    if (els.lyricsNotchSpinner) els.lyricsNotchSpinner.hidden = !loading;
    if (els.lyricsNotchIcon) els.lyricsNotchIcon.hidden = loading || !synced;
    if (els.lyricsNotchDivider) els.lyricsNotchDivider.hidden = !synced;
    if (els.lyricsOffsetGroup) els.lyricsOffsetGroup.hidden = !synced;
    if (els.lyricsSource) {
      if (loading) els.lyricsSource.textContent = 'Finding lyrics…';
      else if (lyrics.status === 'idle') els.lyricsSource.textContent = 'Lyrics';
      else if (lyrics.status === 'instrumental') els.lyricsSource.textContent = 'Instrumental';
      else if (lyrics.status === 'ready') {
        els.lyricsSource.textContent = lyrics.wordSynced
          ? 'LRCLIB · lyricsfile'
          : lyrics.synced
            ? 'LRCLIB'
            : 'LRCLIB · Plain';
      } else els.lyricsSource.textContent = 'No lyrics';
    }
    updateLyricsOffsetUI();
  }

  function renderLyrics() {
    if (!els.lyricsContent) return;
    const lyrics = state.lyrics;
    replaceChildren(els.lyricsContent, []);
    els.lyricsContent.classList.toggle('is-plain', lyrics.status === 'ready' && !lyrics.synced);
    els.lyricsContent.classList.toggle('is-synced', lyrics.status === 'ready' && lyrics.synced);
    updateLyricsNotch();
    window.clearTimeout(state.lyricsFollowTimer);
    state.lyricsFollowTimer = 0;
    state.lyricsFreeUntil = 0;
    resetLyricsScroll();

    if (lyrics.status !== 'ready') {
      const message = document.createElement('div');
      message.className = 'lyrics-message';
      if (lyrics.status === 'loading') message.textContent = 'Finding lyrics…';
      else if (lyrics.status === 'instrumental') message.textContent = 'Instrumental track.';
      else if (lyrics.status === 'idle') message.textContent = 'Choose a track to see its lyrics.';
      else message.textContent = 'No lyrics for this track.';
      els.lyricsContent.appendChild(message);
      updateLyricsEdges();
      return;
    }

    const fragment = document.createDocumentFragment();
    lyrics.lines.forEach((line, index) => {
      const node = document.createElement(lyrics.synced ? 'button' : 'div');
      node.className = 'lyric-line';
      const text = document.createElement('span');
      text.className = 'lyric-text';
      text.style.setProperty('--i', String(Math.min(index, 30)));
      text.textContent = line.text;
      node.appendChild(text);
      if (lyrics.synced) {
        node.type = 'button';
        node.dataset.time = String(line.time);
        node.dataset.index = String(index);
        node.addEventListener('click', () => {
          if (!els.audio || !els.audio.src) return;
          if (state.automix.blend) abortBlend();
          try {
            els.audio.currentTime = Math.max(0, line.time);
          } catch (_error) {
            return;
          }
          resumeLyricsFollow();
          if (els.lyricsContent) {
            els.lyricsContent
              .querySelectorAll('.lyric-line.is-active')
              .forEach((node) => node.classList.remove('is-active'));
          }
          state.lyrics.activeIndex = -1;
          updateTimeline();
        });
      }
      fragment.appendChild(node);
    });
    els.lyricsContent.appendChild(fragment);
    lyrics.activeIndex = -1;
    setLyricsPadding();
    measureLyricsBoxes();
    resetLyricsFollower();
    updateLyricsActive(true);
    if (state.fullscreenOpen && lyrics.synced) ensureLyricsFrame();
    updateLyricsEdges();
  }

  function loadLyrics(track) {
    if (!track || state.lyrics.trackId !== track.id) {
      state.lyricsOffsetMs = 0;
    }
    if (!track) {
      state.lyricsSerial += 1;
      state.lyrics = { trackId: null, status: 'idle', lines: [], synced: false, activeIndex: -1 };
      renderLyrics();
      return;
    }

    const cached = state.lyricsMap.get(track.id);
    if (cached) {
      state.lyricsSerial += 1;
      state.lyrics = { trackId: track.id, activeIndex: -1, ...cached };
      renderLyrics();
      return;
    }

    const serial = ++state.lyricsSerial;
    state.lyrics = { trackId: track.id, status: 'loading', lines: [], synced: false, activeIndex: -1 };
    renderLyrics();

    if (!lilt) {
      state.lyrics = { trackId: track.id, status: 'empty', lines: [], synced: false, activeIndex: -1 };
      renderLyrics();
      return;
    }

    catalog('lyrics', {
      title: track.title,
      artist: track.artist,
      duration: track.duration,
      album: track.album || '',
    })
      .then((payload) => {
        if (serial !== state.lyricsSerial) return;
        if (!state.currentTrack || state.currentTrack.id !== track.id) return;
        const entry = lyricsStateFromPayload(payload);
        state.lyricsMap.set(track.id, entry);
        state.lyrics = { trackId: track.id, activeIndex: -1, ...entry };
        renderLyrics();
      })
      .catch(() => {
        if (serial !== state.lyricsSerial) return;
        if (!state.currentTrack || state.currentTrack.id !== track.id) return;
        state.lyrics = { trackId: track.id, status: 'empty', lines: [], synced: false, activeIndex: -1 };
        renderLyrics();
      });
  }

  function updateFullscreenFavorite() {
    const track = state.currentTrack;
    if (els.app) els.app.classList.toggle('has-track', Boolean(track));
    if (!els.fullscreenFavorite) return;
    els.fullscreenFavorite.hidden = !track;
    if (!track) {
      els.fullscreenFavorite.classList.remove('is-active');
      els.fullscreenFavorite.title = 'Save';
      els.fullscreenFavorite.setAttribute('aria-label', 'Save track');
      return;
    }
    const saved = isSaved(track.id);
    els.fullscreenFavorite.classList.toggle('is-active', saved);
    const label = saved ? 'Remove from library' : 'Save to library';
    els.fullscreenFavorite.title = saved ? 'Saved' : 'Save';
    els.fullscreenFavorite.setAttribute('aria-label', label);
  }

  function updateFullscreenUI() {
    if (!els.fullscreenPlayer) return;
    updateFullscreenModes();
    const track = state.currentTrack;
    if (!track) {
      els.fullscreenTitle.textContent = 'Nothing playing';
      els.fullscreenArtist.textContent = 'Choose a track';
      els.fullscreenArt.classList.add('is-empty');
      els.fullscreenArtImg.hidden = true;
      els.fullscreenArtImg.removeAttribute('src');
      if (els.fullscreenBg) els.fullscreenBg.style.backgroundImage = 'none';
      updateFullscreenFavorite();
      return;
    }

    els.fullscreenTitle.textContent = track.title;
    els.fullscreenTitle.title = track.title;
    els.fullscreenArtist.textContent = track.artist;
    els.fullscreenArtist.title = track.artist;

    const artwork = safeImageUrl(track.artwork);
    els.fullscreenArtImg.removeAttribute('src');
    if (artwork) {
      els.fullscreenArtImg.hidden = false;
      els.fullscreenArtImg.src = artwork;
      els.fullscreenArt.classList.remove('is-empty');
      if (els.fullscreenBg) {
        els.fullscreenBg.style.backgroundImage = `url(${JSON.stringify(artwork)})`;
      }
    } else {
      els.fullscreenArtImg.hidden = true;
      els.fullscreenArt.classList.add('is-empty');
      if (els.fullscreenBg) els.fullscreenBg.style.backgroundImage = 'none';
    }
    updateFullscreenFavorite();
  }

  function openFullscreen() {
    if (!state.currentTrack) {
      showToast('Choose a track first.');
      return;
    }
    if (!els.fullscreenPlayer) return;
    updateFullscreenUI();
    state.fullscreenOpen = true;
    state.lyricsFreeUntil = 0;
    document.body.classList.add('is-fullscreen-open');
    els.fullscreenPlayer.hidden = false;
    void els.fullscreenPlayer.offsetWidth;
    els.fullscreenPlayer.classList.add('is-open');
    setLyricsPadding();
    measureLyricsBoxes();
    resetLyricsFollower();
    updateLyricsActive(true);
    if (state.lyrics.status === 'ready' && state.lyrics.synced) ensureLyricsFrame();
    updateLyricsEdges();
    window.setTimeout(() => {
      if (state.fullscreenOpen && els.fullscreenClose) {
        els.fullscreenClose.focus({ preventScroll: true });
      }
    }, 80);
  }

  function closeFullscreen() {
    if (!state.fullscreenOpen || !els.fullscreenPlayer) return;
    state.fullscreenOpen = false;
    document.body.classList.remove('is-fullscreen-open');
    window.clearTimeout(state.lyricsFollowTimer);
    state.lyricsFollowTimer = 0;
    state.lyricsFreeUntil = 0;
    stopLyricsFrame();
    clearLyricsGlides();
    els.fullscreenPlayer.classList.remove('is-open');
    window.setTimeout(() => {
      if (!state.fullscreenOpen) els.fullscreenPlayer.hidden = true;
    }, 560);
    if (els.playerExpand) els.playerExpand.focus({ preventScroll: true });
  }

  function seekFullscreenFromPointer(event) {
    if (!els.fullscreenProgress) return;
    const rect = els.fullscreenProgress.getBoundingClientRect();
    if (!rect.width) return;
    seekToRatio((event.clientX - rect.left) / rect.width);
  }

  function playerDuration() {
    const audioDuration = els.audio ? els.audio.duration : NaN;
    if (Number.isFinite(audioDuration) && audioDuration > 0) return audioDuration;
    const trackDuration = state.currentTrack ? Number(state.currentTrack.duration) : NaN;
    return Number.isFinite(trackDuration) && trackDuration > 0 ? trackDuration : 0;
  }

  function updateTimeline() {
    const audio = els.audio;
    if (!els.playerProgressFill) return;
    const duration = playerDuration();
    let current = audio && Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    if (duration > 0) current = Math.min(current, duration);
    if (current < 0) current = 0;

    els.playerCurrent.textContent = formatTime(current);
    els.playerDuration.textContent = formatTime(duration);

    const percent = duration > 0 ? Math.max(0, Math.min(100, (current / duration) * 100)) : 0;
    els.playerProgressFill.style.width = `${percent}%`;
    els.playerProgress.setAttribute('aria-valuenow', String(Math.round(percent)));

    if (els.fullscreenCurrent) els.fullscreenCurrent.textContent = formatTime(current);
    if (els.fullscreenDuration) els.fullscreenDuration.textContent = formatTime(duration);
    if (els.fullscreenProgressFill) els.fullscreenProgressFill.style.width = `${percent}%`;
    if (els.fullscreenProgress) {
      els.fullscreenProgress.setAttribute('aria-valuenow', String(Math.round(percent)));
    }
    if (state.currentTrack) automixTick(current, duration);
    if (state.fullscreenOpen && state.lyrics.status === 'ready' && state.lyrics.synced) {
      ensureLyricsFrame();
    }
  }

  function resetTimeline(track) {
    const durationText = formatTime(track && track.duration ? track.duration : 0);
    if (els.playerCurrent) els.playerCurrent.textContent = '0:00';
    if (els.playerDuration) els.playerDuration.textContent = durationText;
    if (els.playerProgressFill) els.playerProgressFill.style.width = '0%';
    if (els.playerProgress) els.playerProgress.setAttribute('aria-valuenow', '0');
    if (els.fullscreenCurrent) els.fullscreenCurrent.textContent = '0:00';
    if (els.fullscreenDuration) els.fullscreenDuration.textContent = durationText;
    if (els.fullscreenProgressFill) els.fullscreenProgressFill.style.width = '0%';
    if (els.fullscreenProgress) els.fullscreenProgress.setAttribute('aria-valuenow', '0');
  }

  function updatePlayerFavorite() {
    if (els.playerFavorite) {
      const track = state.currentTrack;
      els.playerFavorite.hidden = !track;
      if (track) {
        const saved = isSaved(track.id);
        els.playerFavorite.classList.toggle('is-active', saved);
        const label = saved ? 'Remove from library' : 'Save to library';
        els.playerFavorite.title = saved ? 'Saved' : 'Save';
        els.playerFavorite.setAttribute('aria-label', label);
      }
    }
    updateFullscreenFavorite();
  }

  function updatePlayerDownload() {
    if (!els.playerDownload) return;
    const track = state.currentTrack;
    els.playerDownload.hidden = !track;
    if (!track) return;
    const entry = cacheEntryFor(track.id);
    const busy = state.downloadsInFlight.has(track.id);
    const label = busy
      ? 'Downloading…'
      : entry
        ? entry.pinned
          ? 'Saved offline'
          : 'Cached'
        : 'Download';
    els.playerDownload.classList.toggle('is-active', Boolean(entry));
    els.playerDownload.classList.toggle('is-busy', busy);
    els.playerDownload.disabled = busy;
    els.playerDownload.title = label;
    els.playerDownload.setAttribute('aria-label', label);
  }

  function updateVolumeUI() {
    const level = state.muted ? 0 : state.volume;
    if (els.playerVolume) {
      els.playerVolume.value = String(state.volume);
      els.playerVolume.style.setProperty('--volume', `${Math.round(state.volume * 100)}%`);
    }
    if (els.fullscreenVolume) {
      els.fullscreenVolume.value = String(state.volume);
      els.fullscreenVolume.style.setProperty('--volume', `${Math.round(state.volume * 100)}%`);
    }
    if (els.playerMute) {
      els.playerMute.classList.toggle('is-muted', state.muted || state.volume <= 0);
      const label = state.muted || state.volume <= 0 ? 'Unmute' : 'Mute';
      els.playerMute.title = label;
      els.playerMute.setAttribute('aria-label', label);
    }
    if (els.fullscreenMute) {
      els.fullscreenMute.classList.toggle('is-muted', state.muted || state.volume <= 0);
      const label = state.muted || state.volume <= 0 ? 'Unmute' : 'Mute';
      els.fullscreenMute.title = label;
      els.fullscreenMute.setAttribute('aria-label', label);
    }
    if (els.audio) els.audio.volume = Math.max(0, Math.min(1, level));
    syncDeckVolumes();
  }

  function updatePlayerTrackUI() {
    const track = state.currentTrack;
    if (!track) {
      els.player.dataset.state = 'idle';
      els.playerTitle.textContent = 'Nothing playing';
      els.playerArtist.textContent = 'Choose a track';
      els.playerArt.classList.add('is-empty');
      els.playerArtImg.hidden = true;
      els.playerArtImg.removeAttribute('src');
      els.playerGlow.style.backgroundImage = 'none';
      applyAmbient(null);
      els.playerFavorite.hidden = true;
      els.playerDownload.hidden = true;
      setPlayerStatus('');
      resetTimeline(null);
      updateFullscreenUI();
      loadLyrics(null);
      setToggleLabel();
      return;
    }

    els.playerTitle.textContent = track.title;
    els.playerTitle.title = track.title;
    els.playerArtist.textContent = track.artist;
    els.playerArtist.title = track.artist;

    applyNowPlayingArtwork(track);

    updatePlayerFavorite();
    updatePlayerDownload();
    updateFullscreenUI();
    loadLyrics(track);
    setToggleLabel();
    // Ask the cover finder for a real cover. The thumbnail shows until it lands.
    resolveCover(track).then((url) => {
      if (!url) return;
      if (state.currentTrack && state.currentTrack.id === track.id) {
        if (state.currentTrack.artwork !== url) state.currentTrack.artwork = url;
        applyNowPlayingArtwork(state.currentTrack);
        updateFullscreenUI();
      }
    });
  }

  // Player art, glow and ambient color. Cover color only drives the background.
  function applyNowPlayingArtwork(track) {
    const artwork = safeImageUrl(track && track.artwork);
    els.playerArtImg.removeAttribute('src');
    if (artwork) {
      els.playerArtImg.hidden = false;
      els.playerArtImg.src = artwork;
      els.playerArt.classList.remove('is-empty');
      els.playerGlow.style.backgroundImage = `url(${JSON.stringify(artwork)})`;
      applyAmbient(artwork);
    } else {
      els.playerArtImg.hidden = true;
      els.playerArt.classList.add('is-empty');
      els.playerGlow.style.backgroundImage = 'none';
      applyAmbient(null);
    }
  }

  function normalizeQueue(track, queueInput) {
    const list = [];
    const seen = new Set();
    const push = (item) => {
      const clean = normalizeTrack(item);
      if (clean && !seen.has(clean.id)) {
        seen.add(clean.id);
        list.push(clean);
      }
    };

    if (Array.isArray(queueInput)) {
      for (const item of queueInput) push(item);
      if (!seen.has(track.id)) list.unshift(track);
    } else {
      push(track);
    }

    const index = list.findIndex((item) => item.id === track.id);
    return { queue: list, index: index >= 0 ? index : 0 };
  }

  function failPlayback(error) {
    if (!state.currentTrack) return;
    // A broken or blocked track in a list should not stop the music. Skip ahead.
    const hasNext =
      state.queueIndex >= 0 && state.queueIndex < state.queue.length - 1;
    if (hasNext && state.skipStreak < 3) {
      const failed = state.currentTrack;
      state.skipStreak += 1;
      showToast(`Skipped ${failed.title} · not playable`);
      const next =
        state.shuffle && state.queue.length > 1
          ? state.queue[pickShuffledIndex()]
          : state.queue[state.queueIndex + 1];
      playTrack(next, state.queue, { autoSkip: true });
      return;
    }
    els.player.dataset.state = 'error';
    setPlayerStatus('Could not play');
    setToggleLabel();
    showToast(cleanErrorMessage(error));
  }

  async function loadCurrentStream() {
    const track = state.currentTrack;
    if (!track) return;

    const serial = ++state.resolveSerial;
    state.resolving = true;
    state.attemptSerial = serial;
    state.currentStream = null;
    els.player.dataset.state = 'loading';
    setPlayerStatus('Loading…');
    setToggleLabel();

    try {
      const stream = await catalog('resolve', { track });
      if (serial !== state.resolveSerial) return;
      if (!stream || typeof stream.url !== 'string' || !stream.url) {
        throw new Error('No audio stream was returned.');
      }
      if (stream.isHLS) {
        throw new Error('HLS streams are not supported.');
      }

      state.currentStream = stream;
      state.resolving = false;
      els.audio.src = stream.url;

      const playResult = els.audio.play();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch((error) => {
          if (serial !== state.resolveSerial) return;
          if (error && error.name === 'AbortError') return;
          if (error && error.name === 'NotAllowedError') {
            if (els.player.dataset.state === 'loading') {
              els.player.dataset.state = 'ready';
              setPlayerStatus('Press play');
              setToggleLabel();
            }
            return;
          }
          handlePlaybackFailure(error, serial);
        });
      }
    } catch (error) {
      if (serial !== state.resolveSerial) return;
      state.resolving = false;
      failPlayback(error);
    }
  }

  function handlePlaybackFailure(error, serial) {
    if (serial !== state.resolveSerial || !state.currentTrack) return;

    if (!state.audioRetried) {
      state.audioRetried = true;
      // A signed URL can expire or fail at the edge. Resolve a fresh one once.
      loadCurrentStream();
      return;
    }
    failPlayback(error || new Error('Audio failed to load.'));
  }

  function playTrack(track, queueInput, options = {}) {
    const clean = normalizeTrack(track);
    if (!clean) return;

    const { queue, index } = normalizeQueue(clean, queueInput);
    state.queue = queue;
    state.queueIndex = index;
    state.currentTrack = queue[index];
    state.audioRetried = false;
    if (!options.autoSkip) state.skipStreak = 0;
    state.resolving = true;

    els.player.dataset.state = 'loading';
    setPlayerStatus('Loading…');
    setToggleLabel();

    // Release the previous source before resolving the new one.
    els.audio.pause();
    els.audio.removeAttribute('src');
    try {
      els.audio.load();
    } catch (_error) {
      // Ignore media reset errors.
    }

    resetAutomixForTrack(clean);
    addRecent(clean);
    recordPlay(clean);
    updatePlayerTrackUI();
    playPopArt();
    els.player.dataset.state = 'loading';
    setPlayerStatus('Loading…');
    setToggleLabel();
    resetTimeline(clean);
    syncPlayingRows();
    renderQueue();

    loadCurrentStream();
  }

  function togglePlay() {
    if (!state.currentTrack || !els.audio) return;
    const current = els.player.dataset.state || 'idle';

    if (current === 'loading') return;

    if (current === 'playing') {
      els.audio.pause();
      pauseIncomingDeck();
      return;
    }

    if (current === 'paused' || current === 'ready') {
      if (!els.audio.src) {
        loadCurrentStream();
        return;
      }
      if (els.audio.ended) {
        try {
          els.audio.currentTime = 0;
        } catch (_error) {
          // Ignore seek failure.
        }
      }
      const playResult = els.audio.play();
      resumeIncomingDeck();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch((error) => {
          if (error && error.name === 'AbortError') return;
          if (error && error.name === 'NotAllowedError') {
            setPlayerStatus('Press play');
            return;
          }
          handlePlaybackFailure(error, state.attemptSerial);
        });
      }
      return;
    }

    // Error or idle state: get a fresh stream for the current track.
    state.audioRetried = false;
    loadCurrentStream();
  }

  async function loadRadioNext(shouldPlay) {
    if (!state.currentTrack || state.radioLoading) return;
    const sourceId = state.currentTrack.id;
    state.radioLoading = true;

    if (shouldPlay) {
      els.player.dataset.state = 'loading';
      setPlayerStatus('Loading…');
      setToggleLabel();
    }

    try {
      const data = await catalog('radio', {
        trackId: sourceId,
        limit: 15,
      });
      // The user may have picked another track while the radio loaded.
      // Then the result must not touch the new queue or start playback.
      if (!state.currentTrack || state.currentTrack.id !== sourceId) return;
      const incoming = normalizeTracks(data && data.tracks);
      const existing = new Set(state.queue.map((item) => item.id));
      const additions = incoming.filter((item) => !existing.has(item.id));

      if (additions.length) {
        state.queue = state.queue.concat(additions);
        renderQueue();
        if (shouldPlay) {
          const next = state.queue[state.queueIndex + 1];
          if (next) {
            playTrack(next, state.queue);
            return;
          }
        }
      }

      if (shouldPlay) {
        finishRadioWithoutNext();
        showToast('Queue is empty.');
      }
    } catch (error) {
      if (shouldPlay) {
        finishRadioWithoutNext();
        showToast(cleanErrorMessage(error));
      }
    } finally {
      state.radioLoading = false;
    }
  }

  function finishRadioWithoutNext() {
    const stillPlaying = els.audio && !els.audio.paused && !els.audio.ended;
    els.player.dataset.state = stillPlaying ? 'playing' : 'ready';
    setPlayerStatus('');
    setToggleLabel();
    if (!stillPlaying) {
      state.automix.fadeOutFor = null;
      if (state.automix.ctx) applyMixGain(1, 0);
      if (els.audio) {
        try {
          if (Number.isFinite(els.audio.duration)) els.audio.currentTime = 0;
        } catch (_error) {
          // Ignore seek failure.
        }
      }
      updateTimeline();
    }
  }

  function pickShuffledIndex() {
    if (state.queue.length < 2) return state.queueIndex;
    let index = state.queueIndex;
    for (let guard = 0; guard < 20 && index === state.queueIndex; guard += 1) {
      index = Math.floor(Math.random() * state.queue.length);
    }
    return index >= 0 ? index : 0;
  }

  function playNext() {
    if (!state.currentTrack) return;
    if (state.shuffle && state.queue.length > 1) {
      playTrack(state.queue[pickShuffledIndex()], state.queue);
      return;
    }
    if (state.queueIndex >= 0 && state.queueIndex < state.queue.length - 1) {
      playTrack(state.queue[state.queueIndex + 1], state.queue);
      return;
    }
    if (state.repeat === 'all' && state.queue.length) {
      playTrack(state.queue[0], state.queue);
      return;
    }
    loadRadioNext(true);
  }

  function playPrevious() {
    if (!state.currentTrack) return;
    const restart = () => {
      if (!els.audio) return;
      if (state.automix.blend) abortBlend();
      try {
        els.audio.currentTime = 0;
      } catch (_error) {
        // Ignore seek failure.
      }
      updateTimeline();
    };

    if ((els.audio && els.audio.currentTime > 3) || state.queue.length < 2) {
      restart();
      return;
    }
    if (state.shuffle) {
      playTrack(state.queue[pickShuffledIndex()], state.queue);
      return;
    }
    if (state.queueIndex <= 0) {
      restart();
      return;
    }
    playTrack(state.queue[state.queueIndex - 1], state.queue);
  }

  function seekToRatio(ratio) {
    const audio = els.audio;
    if (!audio || !audio.src) return;
    if (state.automix.blend) abortBlend();
    const duration = playerDuration();
    if (!(duration > 0)) return;
    const value = Math.max(0, Math.min(1, ratio));
    try {
      audio.currentTime = value * duration;
    } catch (_error) {
      return;
    }
    updateTimeline();
  }

  function seekFromPointer(event) {
    if (!els.playerProgress) return;
    const rect = els.playerProgress.getBoundingClientRect();
    if (!rect.width) return;
    seekToRatio((event.clientX - rect.left) / rect.width);
  }

  /* ------------------------------------------------------------------ */
  /* Window chrome                                                       */
  /* ------------------------------------------------------------------ */

  let minimizing = false;
  let wasMaximized = null;
  let snapTimer = 0;
  let restoreTimer = 0;

  function playSnap() {
    window.clearTimeout(snapTimer);
    els.app.classList.remove('is-snapping');
    void els.app.offsetWidth;
    els.app.classList.add('is-snapping');
    snapTimer = window.setTimeout(() => els.app.classList.remove('is-snapping'), 260);
  }

  function renderWindowState(windowState) {
    if (!windowState) return;
    const maximized = Boolean(windowState.isMaximized || windowState.isFullScreen);

    els.app.classList.toggle('is-maximized', Boolean(windowState.isMaximized));
    els.app.classList.toggle('is-fullscreen', Boolean(windowState.isFullScreen));
    els.app.classList.toggle('is-blurred', windowState.isFocused === false);

    if (els.maximizeBtn) {
      els.maximizeBtn.setAttribute('aria-label', maximized ? 'Restore' : 'Maximize');
      els.maximizeBtn.title = maximized ? 'Restore' : 'Maximize';
    }

    if (wasMaximized !== null && wasMaximized !== maximized) playSnap();
    wasMaximized = maximized;

    if (minimizing && windowState.isFocused) {
      minimizing = false;
      window.clearTimeout(restoreTimer);
      els.app.classList.remove('is-minimizing');
      els.app.classList.remove('is-restoring');
      void els.app.offsetWidth;
      els.app.classList.add('is-restoring');
      restoreTimer = window.setTimeout(() => els.app.classList.remove('is-restoring'), 300);
    }
  }

  function bindWindowControls() {
    if (!winApi) return;

    if (els.minimizeBtn) {
      els.minimizeBtn.addEventListener('click', () => {
        if (minimizing || els.app.classList.contains('is-closing')) return;
        minimizing = true;
        els.app.classList.remove('is-restoring');
        els.app.classList.add('is-minimizing');
        window.setTimeout(() => {
          if (minimizing) winApi.minimize();
        }, 170);
      });
    }

    if (els.maximizeBtn) {
      els.maximizeBtn.addEventListener('click', () => {
        if (els.app.classList.contains('is-closing')) return;
        winApi.toggleMaximize();
      });
    }

    if (els.closeBtn) {
      els.closeBtn.addEventListener('click', () => {
        if (els.app.classList.contains('is-closing')) return;
        els.app.classList.remove('is-restoring');
        els.app.classList.add('is-closing');
        window.setTimeout(() => winApi.close(), 160);
      });
    }

    winApi.onStateChange(renderWindowState);
    Promise.resolve(winApi.getState()).then(renderWindowState).catch(() => {});
  }

  /* ------------------------------------------------------------------ */
  /* Routing                                                             */
  /* ------------------------------------------------------------------ */

  function currentRoute() {
    const route = window.location.hash.replace(/^#\/?/, '').split('?')[0];
    return Object.prototype.hasOwnProperty.call(PAGE_TITLES, route) ? route : 'library';
  }

  // Move the selection capsule to the active sidebar tab. The first placement
  // and window resizes are instant so the capsule never flies in on startup.
  let navCapsulePlaced = false;

  function positionNavCapsule(instant = false) {
    if (!els.navCapsule) return;
    const active = els.navButtons.find((button) => button.classList.contains('is-active'));
    if (!active) {
      els.navCapsule.style.opacity = '0';
      return;
    }
    const place = () => {
      els.navCapsule.style.translate = `${active.offsetLeft}px ${active.offsetTop}px`;
      els.navCapsule.style.width = `${active.offsetWidth}px`;
      els.navCapsule.style.height = `${active.offsetHeight}px`;
      els.navCapsule.style.borderRadius = getComputedStyle(active).borderRadius;
      els.navCapsule.style.opacity = '1';
    };
    if (!navCapsulePlaced || instant) {
      els.navCapsule.style.transition = 'none';
      place();
      void els.navCapsule.offsetWidth;
      els.navCapsule.style.transition = '';
      navCapsulePlaced = true;
    } else {
      place();
    }
  }

  function renderRoute() {
    const route = currentRoute();
    state.route = route;

    for (const page of els.pages) {
      const active = page.dataset.page === route;
      page.hidden = !active;
      page.classList.remove('is-entering');
      if (active) {
        void page.offsetWidth;
        page.classList.add('is-entering');
      }
    }

    for (const button of els.navButtons) {
      const active = button.dataset.route === route;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    positionNavCapsule();

    document.title = `${PAGE_TITLES[route]} · Lilt`;

    if (route === 'library') {
      renderLibrary();
    } else if (route === 'catalogue') {
      if (state.detail) {
        renderCatalogue();
      } else if (!state.featuredLoaded && !state.featuredLoading) {
        loadFeatured();
      } else {
        renderCatalogue();
      }
    } else if (route === 'foryou') {
      renderForYou();
      loadForYou(false);
    } else if (route === 'playlists') {
      renderPlaylists();
    } else if (route === 'cache') {
      renderCache();
      if (!state.cacheLoaded && lilt) refreshCache(true);
    }
  }

  function playPopArt() {
    if (!els.playerArt) return;
    els.playerArt.classList.remove('is-popping');
    void els.playerArt.offsetWidth;
    els.playerArt.classList.add('is-popping');
    const meta = els.playerArt.parentElement ? els.playerArt.parentElement.querySelector('.player-meta') : null;
    if (meta) {
      meta.classList.remove('is-popping');
      void meta.offsetWidth;
      meta.classList.add('is-popping');
    }
    if (els.fullscreenArt) {
      els.fullscreenArt.classList.remove('is-popping');
      void els.fullscreenArt.offsetWidth;
      els.fullscreenArt.classList.add('is-popping');
    }
    const fullscreenMeta = document.querySelector('.fullscreen-meta-text');
    if (fullscreenMeta) {
      fullscreenMeta.classList.remove('is-popping');
      void fullscreenMeta.offsetWidth;
      fullscreenMeta.classList.add('is-popping');
    }
  }

  /* ------------------------------------------------------------------ */
  /* AutoMix                                                             */
  /* ------------------------------------------------------------------ */

  // AutoMix blends tracks like walkywalker/automix: the next track is beat
  // matched and enters on a bar line while the ending track fades out under a
  // low-pass sweep. Tracks it cannot analyse fall back to a plain fade, and
  // each track is levelled to the same loudness. The bass swap at 250 Hz and
  // the faster fade of the outgoing high notes follow aryancodesit/AUTOMIX.
  const MIX_LEVELS_KEY = 'lilt.automix.levels.v1';
  const MIX_ANALYSIS_KEY = 'lilt.automix.analysis.v1';
  const MIX_ANALYSIS_VERSION = 2;
  const MIX_ANALYSIS_SR = 22050;
  const MIX_BLEND_BARS = 4;
  const MIX_ARM_LEAD_S = 3;
  const MIX_FILTER_HZ = 20000;
  const MIX_BLEND_LOWPASS_HZ = 320;
  const MIX_BASS_SPLIT_HZ = 250;
  const MIX_TARGET_DB = -15;
  const MIX_MIN_GAIN = 0.55;
  const MIX_MAX_GAIN = 1.4;
  const MIX_FADE_IN_S = 1.1;
  const MIX_FADE_OUT_S = 2.6;
  const MIX_PREFETCH_S = 20;
  const MIX_SETTLE_SAMPLES = 6;
  const deckGraphs = new WeakMap();
  let mixLevels = {};

  function loadMixLevels() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(MIX_LEVELS_KEY) || '{}');
      mixLevels = raw && typeof raw === 'object' ? raw : {};
    } catch (_error) {
      mixLevels = {};
    }
  }

  function saveMixLevels() {
    try {
      const entries = Object.entries(mixLevels).sort((a, b) => b[1] - a[1]).slice(0, 400);
      mixLevels = Object.fromEntries(entries);
      window.localStorage.setItem(MIX_LEVELS_KEY, JSON.stringify(mixLevels));
    } catch (_error) {
      // Loudness memory is optional.
    }
  }

  // Each audio element gets its own chain: the source splits at 250 Hz into a
  // low band and a high band, each with its own gain, then joins the deck gain
  // -> low-pass -> shared analyser -> speakers. The band gains let a blend swap
  // the bass and fade the outgoing high notes faster. The active track plays
  // on els.audio. The next track waits on a spare element and is promoted to
  // els.audio when a blend ends.
  function attachDeck(element) {
    const am = state.automix;
    let rec = deckGraphs.get(element);
    if (rec) return rec;
    const source = am.ctx.createMediaElementSource(element);
    const lowpass = am.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = MIX_BASS_SPLIT_HZ;
    lowpass.Q.value = 0.707;
    const highpass = am.ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = MIX_BASS_SPLIT_HZ;
    highpass.Q.value = 0.707;
    const lowGain = am.ctx.createGain();
    const highGain = am.ctx.createGain();
    lowGain.gain.value = 1;
    highGain.gain.value = 1;
    const gain = am.ctx.createGain();
    const filter = am.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = MIX_FILTER_HZ;
    filter.Q.value = 0.6;
    gain.gain.value = 1;
    source.connect(lowpass);
    lowpass.connect(lowGain);
    lowGain.connect(gain);
    source.connect(highpass);
    highpass.connect(highGain);
    highGain.connect(gain);
    gain.connect(filter);
    filter.connect(am.analyser);
    rec = { element, source, gain, filter, lowGain, highGain };
    deckGraphs.set(element, rec);
    return rec;
  }

  function setActiveDeck(element) {
    const am = state.automix;
    const rec = attachDeck(element);
    am.active = rec;
    am.gain = rec.gain;
    am.filter = rec.filter;
    return rec;
  }

  function ensureAudioGraph() {
    const am = state.automix;
    if (am.ctx) return true;
    if (am.graphFailed || !els.audio) return false;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) {
      am.graphFailed = true;
      return false;
    }
    try {
      const ctx = new Ctx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.connect(ctx.destination);
      am.ctx = ctx;
      am.analyser = analyser;
      am.buffer = new Float32Array(analyser.fftSize);
      am.appliedTarget = 1;
      setActiveDeck(els.audio);
      return true;
    } catch (_error) {
      am.ctx = null;
      am.analyser = null;
      am.gain = null;
      am.filter = null;
      am.active = null;
      am.graphFailed = true;
      return false;
    }
  }

  function spareDeckElement() {
    const am = state.automix;
    if (!am.spare) {
      const element = document.createElement('audio');
      element.preload = 'auto';
      am.spare = element;
      bindAudioElement(element);
    }
    return am.spare;
  }

  function syncDeckVolumes() {
    const level = state.muted ? 0 : Math.max(0, Math.min(1, state.volume));
    if (els.audio) els.audio.volume = level;
    const spare = state.automix.spare;
    if (spare) spare.volume = level;
  }

  function targetGainFor(trackId) {
    const db = mixLevels[trackId];
    if (!Number.isFinite(db)) return 1;
    const gain = 10 ** ((MIX_TARGET_DB - db) / 20);
    return Math.max(MIX_MIN_GAIN, Math.min(MIX_MAX_GAIN, gain));
  }

  function applyMixGain(target, seconds = 0) {
    const am = state.automix;
    if (!am.ctx || !am.gain) return;
    const param = am.gain.gain;
    const now = am.ctx.currentTime;
    const value = Math.max(0, Math.min(2, target));
    try {
      param.cancelScheduledValues(now);
      if (seconds > 0) {
        param.setValueAtTime(param.value, now);
        param.linearRampToValueAtTime(value, now + seconds);
      } else {
        param.setValueAtTime(value, now);
      }
    } catch (_error) {
      // Gain automation is optional.
    }
    am.appliedTarget = value;
  }

  function resetAutomixForTrack(track) {
    const am = state.automix;
    if (am.blend) abortBlend(false);
    am.nextLock = null;
    am.fadeOutFor = null;
    am.fadedInFor = null;
    am.prefetchFor = null;
    am.measureTrackId = track ? track.id : null;
    am.sumSquares = 0;
    am.sampleCount = 0;
    am.settled = false;
    if (am.ctx && am.gain) {
      if (state.autoMix && track) applyMixGain(0, 0);
      else applyMixGain(1, 0);
    }
  }

  function automixFadeIn(track) {
    const am = state.automix;
    if (!track) return;
    if (!state.autoMix) {
      if (am.ctx) applyMixGain(1, 0);
      return;
    }
    if (!ensureAudioGraph()) return;
    if (am.ctx.state === 'suspended') {
      const resumed = am.ctx.resume();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    }
    am.fadedInFor = track.id;
    am.fadeOutFor = null;
    am.fadeInAt = am.ctx.currentTime;
    const target = targetGainFor(track.id);
    applyMixGain(0, 0);
    applyMixGain(target, MIX_FADE_IN_S);
  }

  function peekNextTrack() {
    if (!state.currentTrack || !state.queue.length || state.queueIndex < 0) return null;
    if (state.repeat === 'one') return null;
    if (state.shuffle && state.queue.length > 1) return state.queue[pickShuffledIndex()];
    if (state.queueIndex < state.queue.length - 1) return state.queue[state.queueIndex + 1];
    if (state.repeat === 'all' && state.queue.length) return state.queue[0];
    return null;
  }

  // Shuffle picks a random track on every call, so the next track is locked
  // for the whole current track. Analysis, prefetch and the blend all agree.
  function lockedNextTrack() {
    const track = state.currentTrack;
    if (!track) return null;
    const am = state.automix;
    const lock = am.nextLock;
    if (
      lock &&
      lock.forId === track.id &&
      lock.queueRef === state.queue &&
      lock.queueIndex === state.queueIndex &&
      lock.queueLength === state.queue.length
    ) {
      return lock.track;
    }
    const raw = peekNextTrack();
    const next = raw && raw.id !== track.id ? raw : null;
    am.nextLock = {
      forId: track.id,
      queueRef: state.queue,
      queueIndex: state.queueIndex,
      queueLength: state.queue.length,
      track: next,
    };
    return next;
  }

  /* --- Analysis (walkywalker/automix phase 1) ----------------------- */

  function analysisKey(track) {
    const duration = Math.round(Number(track && track.duration) || 0);
    return `${track.id}|${duration}`;
  }

  function loadMixAnalysis() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(MIX_ANALYSIS_KEY) || '{}');
      state.automix.analysis = raw && typeof raw === 'object' ? raw : {};
    } catch (_error) {
      state.automix.analysis = {};
    }
  }

  function saveMixAnalysis() {
    const am = state.automix;
    try {
      const keys = Object.keys(am.analysis);
      if (keys.length > 120) {
        const trimmed = {};
        for (const key of keys.slice(keys.length - 120)) trimmed[key] = am.analysis[key];
        am.analysis = trimmed;
      }
      window.localStorage.setItem(MIX_ANALYSIS_KEY, JSON.stringify(am.analysis));
    } catch (_error) {
      // The analysis cache is optional.
    }
  }

  function prepareNextStream(track) {
    const am = state.automix;
    if (!track || !track.id) return Promise.resolve(null);
    const existing = am.prepared.get(track.id);
    if (existing) return existing.promise;
    const entry = { url: null, stream: null, promise: null };
    entry.promise = Promise.resolve()
      .then(() => catalog('resolve', { track }))
      .then((stream) => {
        if (stream && typeof stream.url === 'string' && stream.url) {
          entry.url = stream.url;
          entry.stream = stream;
          return stream;
        }
        return null;
      })
      .catch(() => {
        if (am.prepared.get(track.id) === entry) am.prepared.delete(track.id);
        return null;
      });
    am.prepared.set(track.id, entry);
    while (am.prepared.size > 8) {
      const oldest = am.prepared.keys().next().value;
      if (oldest === track.id) break;
      am.prepared.delete(oldest);
    }
    return entry.promise;
  }

  function automixPrefetch(next) {
    if (!next || !lilt) return;
    try {
      prepareNextStream(next);
    } catch (_error) {
      // Prefetch is only an optimisation.
    }
  }

  async function streamUrlFor(track) {
    if (!track) return null;
    const current = state.currentTrack;
    if (current && current.id === track.id && state.currentStream && state.currentStream.url) {
      return state.currentStream.url;
    }
    const entry = state.automix.prepared.get(track.id);
    if (entry && entry.url) return entry.url;
    const stream = await prepareNextStream(track);
    return stream && stream.url ? stream.url : null;
  }

  function mixDownMono(buffer) {
    const length = buffer.length;
    const out = new Float32Array(length);
    const channels = Math.min(2, buffer.numberOfChannels || 1);
    if (channels <= 0) return out;
    const first = buffer.getChannelData(0);
    if (channels === 1) {
      out.set(first);
      return out;
    }
    const second = buffer.getChannelData(1);
    for (let i = 0; i < length; i += 1) out[i] = (first[i] + second[i]) * 0.5;
    return out;
  }

  function ensureAnalysis(track) {
    const am = state.automix;
    if (!track || !track.id) return Promise.resolve(null);
    const key = analysisKey(track);
    const cached = am.analysis[key];
    if (cached && cached.version === MIX_ANALYSIS_VERSION && cached.bpm > 0) return Promise.resolve(cached);
    const running = am.analyzing.get(key);
    if (running) return running;
    const job = (async () => {
      const Engine = window.LiltAutomix;
      if (!Engine) return null;
      const url = await streamUrlFor(track);
      if (!url) return null;
      // A range request keeps the stream proxy on its tested ranged path.
      const response = await fetch(url, { headers: { Range: 'bytes=0-' } });
      if (!response.ok) return null;
      const bytes = await response.arrayBuffer();
      if (!bytes || bytes.byteLength < 4096) return null;
      const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OfflineCtx) return null;
      const offline = new OfflineCtx(1, 1, MIX_ANALYSIS_SR);
      const decoded = await offline.decodeAudioData(bytes);
      if (!decoded || !decoded.length) return null;
      const mono = mixDownMono(decoded);
      const result = Engine.analyzeSamples(mono, decoded.sampleRate);
      if (!result || !(result.bpm > 0)) return null;
      result.key = key;
      am.analysis[key] = result;
      saveMixAnalysis();
      return result;
    })()
      .catch(() => null)
      .finally(() => {
        am.analyzing.delete(key);
      });
    am.analyzing.set(key, job);
    return job;
  }

  /* --- Mix and perform (walkywalker/automix phases 2 and 3) --------- */

  function abortBlend(restoreGain = true) {
    const am = state.automix;
    const blend = am.blend;
    if (!blend) return;
    am.blend = null;
    if (blend.timer) window.clearTimeout(blend.timer);
    const element = blend.element;
    if (element) {
      try {
        element.pause();
        element.removeAttribute('src');
        element.load();
      } catch (_error) {
        // The spare deck is reusable even if the reset fails.
      }
    }
    const ctx = am.ctx;
    if (!ctx) return;
    try {
      if (blend.recB) {
        blend.recB.gain.gain.cancelScheduledValues(0);
        blend.recB.gain.gain.value = 0;
        blend.recB.filter.frequency.cancelScheduledValues(0);
        blend.recB.filter.frequency.value = MIX_FILTER_HZ;
        blend.recB.lowGain.gain.cancelScheduledValues(0);
        blend.recB.lowGain.gain.value = 1;
        blend.recB.highGain.gain.cancelScheduledValues(0);
        blend.recB.highGain.gain.value = 1;
      }
      if (blend.recA && am.active === blend.recA) {
        const now = ctx.currentTime;
        blend.recA.gain.gain.cancelScheduledValues(now);
        blend.recA.lowGain.gain.cancelScheduledValues(now);
        blend.recA.lowGain.gain.setValueAtTime(1, now);
        blend.recA.highGain.gain.cancelScheduledValues(now);
        blend.recA.highGain.gain.setValueAtTime(1, now);
        blend.recA.filter.frequency.cancelScheduledValues(now);
        blend.recA.filter.frequency.setValueAtTime(MIX_FILTER_HZ, now);
        if (restoreGain) {
          const target = state.currentTrack ? targetGainFor(state.currentTrack.id) : 1;
          applyMixGain(target, 0.15);
        }
      }
    } catch (_error) {
      // Gain cleanup is best-effort.
    }
  }

  function pauseIncomingDeck() {
    const blend = state.automix.blend;
    if (blend && blend.element && !blend.element.paused) {
      try {
        blend.element.pause();
      } catch (_error) {
        // Ignore pause errors on the incoming deck.
      }
    }
  }

  function resumeIncomingDeck() {
    const blend = state.automix.blend;
    if (!blend || !blend.element) return;
    if (!blend.started) {
      if (blend.pendingStart) {
        blend.pendingStart = false;
        startBlendPlayback(blend);
      }
      return;
    }
    if (blend.element.paused) {
      const resumed = blend.element.play();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    }
  }

  // The incoming deck could not start. Stop it and fall back to the plain
  // end-of-track fade so the music still moves to the next track.
  function blendFailed(blend) {
    const am = state.automix;
    if (!blend || am.blend !== blend) return;
    abortBlend(true);
    const track = state.currentTrack;
    const audio = els.audio;
    if (!track || !audio || audio.paused) return;
    if (state.sleep.mode === 'track' || state.repeat === 'one') return;
    const duration = playerDuration();
    const remaining = duration - (Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
    if (remaining > 0.9 && am.fadeOutFor !== track.id) {
      am.fadeOutFor = track.id;
      applyMixGain(0, Math.max(0.4, remaining - 0.25));
    }
  }

  function startBlendPlayback(blend) {
    const am = state.automix;
    if (am.blend !== blend || blend.started) return;
    if (blend.timer) {
      window.clearTimeout(blend.timer);
      blend.timer = 0;
    }
    // The current track is paused: wait for play to continue the blend.
    if (els.audio && els.audio.paused) {
      blend.pendingStart = true;
      return;
    }
    const ctx = am.ctx;
    const element = blend.element;
    const plan = blend.plan;
    const recA = blend.recA;
    const recB = blend.recB;
    if (!ctx || !element || !element.src || !recA || !recB) {
      blendFailed(blend);
      return;
    }
    const playCtx = ctx.currentTime;
    const playResult = element.play();
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(() => {
        if (am.blend === blend) blendFailed(blend);
      });
    }
    // T0 is the audio-clock moment the incoming track reaches its first beat.
    const pos = Number.isFinite(element.currentTime) ? element.currentTime : blend.startPos;
    const T0 = playCtx + Math.max(0, (plan.inStart - pos) / plan.rateB);
    const curveStart = Math.max(playCtx + 0.02, T0);
    const targetA = Math.max(0.05, Math.min(2, Number.isFinite(am.appliedTarget) ? am.appliedTarget : 1));
    const targetB = targetGainFor(blend.next.id);
    // Blend curves as a function of progress x from 0 to 1:
    //   outgoing high notes fade fast (cos^4) to hide key clashes;
    //   outgoing bass holds to the half point, then fades out;
    //   incoming high notes follow the equal-power sin curve;
    //   incoming bass stays silent to the half point, then comes in.
    const steps = 96;
    const curveAHigh = new Float32Array(steps);
    const curveALow = new Float32Array(steps);
    const curveBHigh = new Float32Array(steps);
    const curveBLow = new Float32Array(steps);
    for (let i = 0; i < steps; i += 1) {
      const x = i / (steps - 1);
      const half = Math.max(0, x - 0.5) * Math.PI;
      curveAHigh[i] = Math.cos((x * Math.PI) / 2) ** 4;
      curveALow[i] = x < 0.5 ? 1 : Math.cos(half);
      curveBHigh[i] = Math.sin((x * Math.PI) / 2);
      curveBLow[i] = x < 0.5 ? 0 : Math.sin(half);
    }
    try {
      const gainA = recA.gain.gain;
      const gainB = recB.gain.gain;
      const filterA = recA.filter.frequency;
      gainA.cancelScheduledValues(playCtx);
      gainA.setValueAtTime(targetA, playCtx);
      filterA.cancelScheduledValues(playCtx);
      filterA.setValueAtTime(MIX_FILTER_HZ, playCtx);
      filterA.setValueAtTime(MIX_FILTER_HZ, curveStart + plan.blendSeconds * 0.35);
      filterA.exponentialRampToValueAtTime(MIX_BLEND_LOWPASS_HZ, curveStart + plan.blendSeconds * 0.98);
      const aHigh = recA.highGain.gain;
      const aLow = recA.lowGain.gain;
      aHigh.cancelScheduledValues(playCtx);
      aHigh.setValueAtTime(1, playCtx);
      aHigh.setValueCurveAtTime(curveAHigh, curveStart, plan.blendSeconds);
      aLow.cancelScheduledValues(playCtx);
      aLow.setValueAtTime(1, playCtx);
      aLow.setValueCurveAtTime(curveALow, curveStart, plan.blendSeconds);
      gainB.cancelScheduledValues(playCtx);
      gainB.setValueAtTime(targetB, playCtx);
      const bHigh = recB.highGain.gain;
      const bLow = recB.lowGain.gain;
      bHigh.cancelScheduledValues(playCtx);
      bHigh.setValueAtTime(0, playCtx);
      bHigh.setValueCurveAtTime(curveBHigh, curveStart, plan.blendSeconds);
      bLow.cancelScheduledValues(playCtx);
      bLow.setValueAtTime(0, playCtx);
      bLow.setValueCurveAtTime(curveBLow, curveStart, plan.blendSeconds);
    } catch (_error) {
      // Automation is best-effort; the decks still swap at the blend end.
    }
    blend.started = true;
    blend.T0 = T0;
  }

  function tryArmBlend(current, duration) {
    const am = state.automix;
    const track = state.currentTrack;
    if (!track || am.blend || state.resolving) return;
    if (state.sleep.mode === 'track' || state.repeat === 'one') return;
    const next = lockedNextTrack();
    if (!next || next.id === track.id) return;
    const Engine = window.LiltAutomix;
    if (!Engine) return;
    const a = am.analysis[analysisKey(track)];
    const b = am.analysis[analysisKey(next)];
    if (!a || !b) return;
    const plan = Engine.planBlend(a, b, { duration, currentTime: current, bars: MIX_BLEND_BARS });
    if (!plan) return;
    const remaining = plan.mixStart - current;
    if (remaining <= 0.1 || remaining > MIX_ARM_LEAD_S) return;
    const entry = am.prepared.get(next.id);
    if (!entry || !entry.url) return;
    if (!ensureAudioGraph()) return;
    const element = spareDeckElement();
    let recB;
    try {
      recB = attachDeck(element);
      recB.gain.gain.cancelScheduledValues(0);
      recB.gain.gain.value = 0;
      recB.filter.frequency.cancelScheduledValues(0);
      recB.filter.frequency.value = MIX_FILTER_HZ;
      recB.lowGain.gain.cancelScheduledValues(0);
      recB.lowGain.gain.value = 1;
      recB.highGain.gain.cancelScheduledValues(0);
      recB.highGain.gain.value = 1;
    } catch (_error) {
      return;
    }
    const recA = am.active;
    if (!recA || recA.element !== els.audio) return;
    const rate = plan.rateB;
    const leadIn = plan.inStart / rate;
    const startPos = remaining > leadIn ? 0 : Math.max(0, plan.inStart - remaining * rate);
    const blend = {
      next,
      plan,
      element,
      recA,
      recB,
      stream: entry.stream || null,
      startPos,
      started: false,
      timer: 0,
    };
    am.blend = blend;
    try {
      element.pause();
      element.removeAttribute('src');
      element.load();
    } catch (_error) {
      // A fresh source is assigned below.
    }
    element.playbackRate = rate;
    element.defaultPlaybackRate = rate;
    const onReady = () => {
      if (am.blend !== blend) return;
      try {
        element.currentTime = startPos;
      } catch (_error) {
        // Seeking before the media is ready is skipped.
      }
      const waitSec = Math.max(0, plan.mixStart - els.audio.currentTime - leadIn);
      if (startPos > 0 || waitSec <= 0.02) {
        startBlendPlayback(blend);
      } else {
        blend.timer = window.setTimeout(() => {
          if (am.blend === blend) startBlendPlayback(blend);
        }, Math.max(0, waitSec * 1000 - 15));
      }
    };
    element.addEventListener('loadedmetadata', onReady, { once: true });
    element.addEventListener(
      'error',
      () => {
        if (am.blend === blend) blendFailed(blend);
      },
      { once: true },
    );
    element.src = entry.url;
    try {
      element.load();
    } catch (_error) {
      // The error listener above reports load failures.
    }
  }

  function finishBlend() {
    const am = state.automix;
    const blend = am.blend;
    if (!blend) return;
    const next = blend.next;
    const oldA = els.audio;
    const recA = blend.recA;
    const recB = blend.recB;
    const newEl = blend.element;
    const ctx = am.ctx;
    const now = ctx ? ctx.currentTime : 0;
    am.blend = null;
    if (blend.timer) window.clearTimeout(blend.timer);
    // Promote the incoming deck first, so the old deck's events are ignored.
    els.audio = newEl;
    if (oldA.parentNode) {
      // Keep the active audio element in the page, in the old one's place.
      newEl.id = oldA.id;
      oldA.removeAttribute('id');
      oldA.parentNode.replaceChild(newEl, oldA);
    }
    am.spare = oldA;
    try {
      oldA.pause();
      oldA.removeAttribute('src');
      oldA.load();
    } catch (_error) {
      // The old deck is no longer needed.
    }
    if (ctx) {
      try {
        if (recA) {
          recA.gain.gain.cancelScheduledValues(now);
          recA.gain.gain.setValueAtTime(0, now);
          recA.filter.frequency.cancelScheduledValues(now);
          recA.filter.frequency.setValueAtTime(MIX_FILTER_HZ, now);
          recA.lowGain.gain.cancelScheduledValues(now);
          recA.lowGain.gain.setValueAtTime(1, now);
          recA.highGain.gain.cancelScheduledValues(now);
          recA.highGain.gain.setValueAtTime(1, now);
        }
        if (recB) {
          recB.gain.gain.cancelScheduledValues(now);
          recB.gain.gain.setValueAtTime(targetGainFor(next.id), now);
          recB.filter.frequency.cancelScheduledValues(now);
          recB.filter.frequency.setValueAtTime(MIX_FILTER_HZ, now);
          recB.lowGain.gain.cancelScheduledValues(now);
          recB.lowGain.gain.setValueAtTime(1, now);
          recB.highGain.gain.cancelScheduledValues(now);
          recB.highGain.gain.setValueAtTime(1, now);
        }
      } catch (_error) {
        // Gain cleanup is best-effort.
      }
    }
    am.active = recB || null;
    if (recB) {
      am.gain = recB.gain;
      am.filter = recB.filter;
    }
    state.currentStream = blend.stream || null;
    const index = state.queue.findIndex((item) => item.id === next.id);
    if (index >= 0) state.queueIndex = index;
    state.currentTrack = next;
    state.resolving = false;
    state.audioRetried = false;
    state.skipStreak = 0;
    resetAutomixForTrack(next);
    am.fadedInFor = next.id;
    applyMixGain(targetGainFor(next.id), 0);
    syncDeckVolumes();
    els.player.dataset.state = 'playing';
    setPlayerStatus('');
    setToggleLabel();
    addRecent(next);
    recordPlay(next);
    updatePlayerTrackUI();
    playPopArt();
    syncPlayingRows();
    renderQueue();
    updateTimeline();
  }

  function measureAutomixLoudness() {
    const am = state.automix;
    const track = state.currentTrack;
    const audio = els.audio;
    if (!state.autoMix || !am.ctx || !am.analyser || !track || !audio) return;
    if (am.blend) return;
    if (am.measureTrackId !== track.id || am.settled) return;
    if (am.fadeOutFor === track.id) return;
    if (audio.paused || state.resolving) return;
    const elapsed = am.ctx.currentTime - (am.fadeInAt || 0);
    if (elapsed < MIX_FADE_IN_S + 0.15) return;
    const volume = audio.muted ? 0 : Math.max(0, Math.min(1, audio.volume));
    if (volume < 0.05) return;

    am.analyser.getFloatTimeDomainData(am.buffer);
    let sum = 0;
    for (let i = 0; i < am.buffer.length; i += 1) {
      const value = am.buffer[i];
      sum += value * value;
    }
    const rms = Math.sqrt(sum / am.buffer.length);
    const raw = rms / Math.max(0.1, (am.appliedTarget || 1) * volume);
    if (!(raw > 1e-5)) return;

    am.sumSquares += raw * raw;
    am.sampleCount += 1;
    if (am.sampleCount < MIX_SETTLE_SAMPLES) return;

    const avgDb = 10 * Math.log10(am.sumSquares / am.sampleCount);
    if (Number.isFinite(avgDb)) {
      mixLevels[track.id] = Math.round(avgDb * 10) / 10;
      saveMixLevels();
    }
    const target = targetGainFor(track.id);
    if (state.autoMix && am.fadeOutFor !== track.id) applyMixGain(target, 0.9);
    am.settled = true;
  }

  function automixTick(current, duration) {
    const track = state.currentTrack;
    const audio = els.audio;
    if (!state.autoMix || !track || !audio || audio.paused) return;
    if (!ensureAudioGraph()) return;
    const am = state.automix;
    if (am.ctx.state === 'suspended') {
      const resumed = am.ctx.resume();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    }

    // Analysis runs in the background for the current and the next track.
    if (!am.blend) {
      ensureAnalysis(track);
      const upcoming = lockedNextTrack();
      if (upcoming) {
        if (!am.prepared.has(upcoming.id)) prepareNextStream(upcoming);
        ensureAnalysis(upcoming);
      }
      measureAutomixLoudness();
    }
    if (!(duration > 0)) return;
    const remaining = duration - current;

    if (am.blend) {
      const blend = am.blend;
      if (!blend.started) {
        if (current >= blend.plan.mixStart + 0.5) abortBlend();
        return;
      }
      if (current >= blend.plan.mixEnd - 0.06) finishBlend();
      return;
    }

    // The user seeked back after the fade started: bring the sound back.
    if (am.fadeOutFor === track.id && remaining > MIX_FADE_OUT_S + 1) {
      am.fadeOutFor = null;
      applyMixGain(targetGainFor(track.id), 0.4);
    }

    // Beat-matched blend: arm it just before the bar line where the next track enters.
    tryArmBlend(current, duration);
    if (am.blend) return;

    const next = lockedNextTrack();
    if (
      next &&
      remaining > MIX_FADE_OUT_S + 0.4 &&
      remaining <= MIX_PREFETCH_S + MIX_FADE_OUT_S &&
      am.prefetchFor !== track.id
    ) {
      am.prefetchFor = track.id;
      automixPrefetch(next);
    }

    // Plain fade fallback for tracks the beat engine cannot plan.
    const willContinue =
      state.repeat !== 'one' &&
      (Boolean(next) || (state.queueIndex >= state.queue.length - 1 && state.queueIndex >= 0));
    if (
      willContinue &&
      state.sleep.mode !== 'track' &&
      remaining > 0.9 &&
      remaining <= MIX_FADE_OUT_S + 0.4 &&
      am.fadeOutFor !== track.id
    ) {
      am.fadeOutFor = track.id;
      applyMixGain(0, Math.max(0.4, remaining - 0.25));
    }
  }

  function updateAutoMixUI() {
    const on = Boolean(state.autoMix);
    if (!els.playerAutoMix) return;
    els.playerAutoMix.classList.toggle('is-active', on);
    els.playerAutoMix.setAttribute('aria-pressed', String(on));
    els.playerAutoMix.title = on
      ? 'AutoMix is on: beat-matched blends and even loudness (A)'
      : 'AutoMix is off (A)';
    els.playerAutoMix.setAttribute('aria-label', on ? 'AutoMix on' : 'AutoMix off');
  }

  function toggleAutoMix() {
    state.autoMix = !state.autoMix;
    saveLibrary();
    updateAutoMixUI();
    const am = state.automix;
    if (!state.autoMix) {
      if (am.blend) abortBlend(false);
      am.fadeOutFor = null;
      am.fadedInFor = null;
      applyMixGain(1, 0.2);
      showToast('AutoMix off');
      return;
    }
    showToast('AutoMix on · beat-matched blends');
    const audio = els.audio;
    if (audio && !audio.paused && state.currentTrack && els.player.dataset.state === 'playing') {
      am.fadedInFor = null;
      automixFadeIn(state.currentTrack);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Audio events                                                        */
  /* ------------------------------------------------------------------ */

  function onAudioPlay() {
    if (!state.currentTrack) return;
    state.skipStreak = 0;
    els.player.dataset.state = 'playing';
    setPlayerStatus('');
    setToggleLabel();
    if (state.autoMix && state.automix.fadedInFor !== state.currentTrack.id) {
      automixFadeIn(state.currentTrack);
    }
    if (state.fullscreenOpen && state.lyrics.status === 'ready' && state.lyrics.synced) {
      ensureLyricsFrame();
    }
  }

  function onAudioPause() {
    if (!state.currentTrack || !els.audio) return;
    if (els.audio.ended || state.resolving) return;
    if (els.player.dataset.state === 'playing') {
      els.player.dataset.state = 'paused';
      setToggleLabel();
    }
  }

  function onAudioEnded() {
    if (!state.currentTrack) return;
    if (state.automix.blend) {
      if (state.automix.blend.started) {
        finishBlend();
        return;
      }
      abortBlend();
    }
    if (state.sleep.mode === 'track') {
      endSleepTimer('track');
      return;
    }
    if (state.repeat === 'one') {
      if (els.audio) {
        state.automix.fadeOutFor = null;
        if (state.autoMix) applyMixGain(targetGainFor(state.currentTrack.id), 0.4);
        try {
          els.audio.currentTime = 0;
        } catch (_error) {
          // Ignore seek failure.
        }
        const playResult = els.audio.play();
        if (playResult && typeof playResult.catch === 'function') {
          playResult.catch(() => {});
        }
      }
      return;
    }
    if (state.shuffle && state.queue.length > 1) {
      playNext();
      return;
    }
    if (state.queueIndex >= 0 && state.queueIndex < state.queue.length - 1) {
      playTrack(state.queue[state.queueIndex + 1], state.queue);
      return;
    }
    if (state.repeat === 'all' && state.queue.length) {
      playTrack(state.queue[0], state.queue);
      return;
    }
    loadRadioNext(true);
  }

  function onAudioError() {
    if (!state.currentTrack || state.resolving || !els.audio || !els.audio.src) return;
    if (els.audio.error && els.audio.error.code === 1) return; // MEDIA_ERR_ABORTED
    handlePlaybackFailure(new Error('Audio failed to load.'), state.attemptSerial);
  }

  function bindAudioElement(audio) {
    if (!audio || audio.dataset.liltBound === '1') return;
    audio.dataset.liltBound = '1';
    // Events from the spare (incoming) deck are ignored until it is promoted.
    const activeOnly = (fn) => (event) => {
      if (event && event.target && event.target !== els.audio) return;
      fn(event);
    };
    audio.addEventListener('play', activeOnly(onAudioPlay));
    audio.addEventListener('playing', activeOnly(onAudioPlay));
    audio.addEventListener('pause', activeOnly(onAudioPause));
    audio.addEventListener('ended', activeOnly(onAudioEnded));
    audio.addEventListener('error', activeOnly(onAudioError));
    audio.addEventListener('timeupdate', activeOnly(updateTimeline));
    audio.addEventListener('loadedmetadata', activeOnly(updateTimeline));
    audio.addEventListener('durationchange', activeOnly(updateTimeline));
    audio.addEventListener(
      'seeked',
      activeOnly(() => {
        updateTimeline();
        if (state.fullscreenOpen && state.lyrics.status === 'ready' && state.lyrics.synced) {
          updateLyricsActive(true);
          ensureLyricsFrame();
        }
      }),
    );
  }

  function bindAudio() {
    bindAudioElement(els.audio);
  }

  /* ------------------------------------------------------------------ */
  /* Event binding                                                       */
  /* ------------------------------------------------------------------ */

  function bindEvents() {
    for (const button of els.navButtons) {
      button.addEventListener('click', () => {
        const route = button.dataset.route;
        if (route === 'catalogue' && currentRoute() === 'catalogue' && state.detail) {
          closeDetail();
          return;
        }
        if (currentRoute() === route) {
          renderRoute();
        } else {
          window.location.hash = `#/${route}`;
        }
      });
    }
    window.addEventListener('hashchange', renderRoute);
    window.addEventListener('resize', () => positionNavCapsule(true));

    // Pause the moving ambient lights while any list or page scrolls.
    let scrollIdleTimer = 0;
    document.addEventListener(
      'scroll',
      () => {
        els.app.classList.add('is-scrolling');
        window.clearTimeout(scrollIdleTimer);
        scrollIdleTimer = window.setTimeout(() => {
          els.app.classList.remove('is-scrolling');
        }, 380);
      },
      { capture: true, passive: true },
    );

    // Search
    els.searchClear.hidden = !els.searchInput.value;
    els.searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      window.clearTimeout(state.searchTimer);
      runSearch(els.searchInput.value);
    });
    els.searchInput.addEventListener('input', () => {
      els.searchClear.hidden = !els.searchInput.value;
      window.clearTimeout(state.searchTimer);
      const query = els.searchInput.value.trim();
      renderRecentSearches();
      if (!query) {
        runSearch('');
        return;
      }
      if (query.length >= 2) {
        state.searchTimer = window.setTimeout(() => runSearch(query), 450);
      }
    });

    // Empty state actions
    [els.libraryEmptyAction, els.searchEmptyAction, els.cacheEmptyAction, els.foryouEmptyAction].forEach((button) => {
      if (button) button.addEventListener('click', focusSearchPage);
    });
    if (els.playlistsEmptyAction) {
      els.playlistsEmptyAction.addEventListener('click', () => openPlaylistDialog({ mode: 'create' }));
    }
    if (els.foryouRefresh) {
      els.foryouRefresh.addEventListener('click', () => loadForYou(true));
    }
    els.searchClear.addEventListener('click', clearSearch);

    // Catalogue
    els.catalogueBack.addEventListener('click', closeDetail);

    // Cache
    els.cacheClear.addEventListener('click', clearCache);

    // Playlists
    if (els.playlistNew) {
      els.playlistNew.addEventListener('click', () => openPlaylistDialog({ mode: 'create' }));
    }
    if (els.playlistDetailBack) {
      els.playlistDetailBack.addEventListener('click', () => {
        state.playlistDetailId = null;
        renderPlaylists();
      });
    }
    if (els.playlistDialogForm) {
      els.playlistDialogForm.addEventListener('submit', (event) => {
        event.preventDefault();
        submitPlaylistDialog();
      });
    }
    if (els.playlistDialogCancel) els.playlistDialogCancel.addEventListener('click', closePlaylistDialog);
    if (els.playlistDialogBackdrop) {
      els.playlistDialogBackdrop.addEventListener('click', closePlaylistDialog);
    }
    document.addEventListener('pointerdown', (event) => {
      if (!state.playlistMenu.open) return;
      const target = event.target instanceof Element ? event.target : null;
      if (
        target &&
        (target.closest('#playlist-menu') || target.closest('[data-action="playlist-add"]'))
      ) {
        return;
      }
      closePlaylistMenu();
    });

    // AutoMix
    if (els.playerAutoMix) els.playerAutoMix.addEventListener('click', toggleAutoMix);

    // Player
    els.playerToggle.addEventListener('click', togglePlay);
    els.playerNext.addEventListener('click', playNext);
    els.playerPrev.addEventListener('click', playPrevious);
    els.playerFavorite.addEventListener('click', () => {
      if (state.currentTrack) toggleSaved(state.currentTrack);
    });
    els.playerDownload.addEventListener('click', () => {
      if (state.currentTrack) downloadTrack(state.currentTrack);
    });
    if (els.playerVolume) {
      els.playerVolume.addEventListener('input', () => {
        state.volume = Math.max(0, Math.min(1, Number(els.playerVolume.value) || 0));
        state.muted = state.volume <= 0;
        updateVolumeUI();
      });
    }
    if (els.playerMute) {
      els.playerMute.addEventListener('click', () => {
        state.muted = !state.muted;
        if (!state.muted && state.volume <= 0) state.volume = 1;
        updateVolumeUI();
      });
    }

    els.playerArtImg.addEventListener('error', () => {
      if (!els.playerArtImg.getAttribute('src')) return;
      els.playerArtImg.hidden = true;
      els.playerArt.classList.add('is-empty');
    });

    els.playerProgress.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      state.seekPointer = event.pointerId;
      try {
        els.playerProgress.setPointerCapture(event.pointerId);
      } catch (_error) {
        // Pointer capture is optional.
      }
      seekFromPointer(event);
    });
    els.playerProgress.addEventListener('pointermove', (event) => {
      if (state.seekPointer !== event.pointerId) return;
      seekFromPointer(event);
    });
    const endSeek = (event) => {
      if (state.seekPointer !== event.pointerId) return;
      state.seekPointer = null;
      try {
        els.playerProgress.releasePointerCapture(event.pointerId);
      } catch (_error) {
        // Pointer capture is optional.
      }
    };
    els.playerProgress.addEventListener('pointerup', endSeek);
    els.playerProgress.addEventListener('pointercancel', endSeek);

    els.playerProgress.addEventListener('keydown', (event) => {
      const duration = playerDuration();
      if (!(duration > 0)) return;
      const step = event.shiftKey ? 15 : 5;
      const current = els.audio && Number.isFinite(els.audio.currentTime) ? els.audio.currentTime : 0;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        seekToRatio((current + step) / duration);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        seekToRatio((current - step) / duration);
      } else if (event.key === 'Home') {
        event.preventDefault();
        seekToRatio(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        seekToRatio(1);
      }
    });

    // Fullscreen player
    if (els.playerExpand) els.playerExpand.addEventListener('click', openFullscreen);
    if (els.playerArt) els.playerArt.addEventListener('click', openFullscreen);

    if (els.fullscreenClose) els.fullscreenClose.addEventListener('click', closeFullscreen);
    if (els.fullscreenFavorite) {
      els.fullscreenFavorite.addEventListener('click', () => {
        if (state.currentTrack) toggleSaved(state.currentTrack);
      });
    }
    if (els.fullscreenPrev) els.fullscreenPrev.addEventListener('click', playPrevious);
    if (els.fullscreenNext) els.fullscreenNext.addEventListener('click', playNext);
    if (els.fullscreenToggle) els.fullscreenToggle.addEventListener('click', togglePlay);
    if (els.fullscreenShuffle) els.fullscreenShuffle.addEventListener('click', toggleShuffle);
    if (els.fullscreenRepeat) els.fullscreenRepeat.addEventListener('click', cycleRepeat);
    if (els.fullscreenVolume) {
      els.fullscreenVolume.addEventListener('input', () => {
        state.volume = Math.max(0, Math.min(1, Number(els.fullscreenVolume.value) || 0));
        state.muted = state.volume <= 0;
        updateVolumeUI();
      });
    }
    if (els.fullscreenMute) {
      els.fullscreenMute.addEventListener('click', () => {
        state.muted = !state.muted;
        if (!state.muted && state.volume <= 0) state.volume = 1;
        updateVolumeUI();
      });
    }
    if (els.lyricsEarlier) {
      els.lyricsEarlier.addEventListener('click', () => setLyricsOffset(state.lyricsOffsetMs - 100));
    }
    if (els.lyricsLater) {
      els.lyricsLater.addEventListener('click', () => setLyricsOffset(state.lyricsOffsetMs + 100));
    }
    if (els.lyricsOffsetValue) els.lyricsOffsetValue.addEventListener('click', () => setLyricsOffset(0));
    if (els.lyricsResetOffset) els.lyricsResetOffset.addEventListener('click', () => setLyricsOffset(0));
    if (els.fullscreenArtImg) {
      els.fullscreenArtImg.addEventListener('error', () => {
        if (!els.fullscreenArtImg.getAttribute('src')) return;
        els.fullscreenArtImg.hidden = true;
        els.fullscreenArt.classList.add('is-empty');
      });
    }
    if (els.lyricsScroll) {
      els.lyricsScroll.addEventListener(
        'wheel',
        (event) => {
          if (!event.deltaY) return;
          event.preventDefault();
          let delta = event.deltaY;
          if (event.deltaMode === 1) delta *= 36;
          else if (event.deltaMode === 2) delta *= els.lyricsScroll.clientHeight;
          scrollLyricsBy(delta);
        },
        { passive: false },
      );
      els.lyricsScroll.addEventListener('touchstart', pauseLyricsFollow, { passive: true });
      els.lyricsScroll.addEventListener('scroll', () => {
        if (!state.lyricsFrame) {
          state.lyricsMotion.position = els.lyricsScroll.scrollTop;
        }
        updateLyricsEdges();
      }, { passive: true });
      window.addEventListener('resize', () => {
        if (!els.lyricsContent) return;
        setLyricsPadding();
        measureLyricsBoxes();
        if (state.fullscreenOpen && state.lyrics.status === 'ready' && state.lyrics.synced) {
          if (Date.now() >= state.lyricsFreeUntil) {
            resetLyricsFollower();
            updateLyricsActive(true);
          }
          ensureLyricsFrame();
        }
        updateLyricsEdges();
      });
    }

    if (els.fullscreenProgress) {
      els.fullscreenProgress.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        state.fullscreenSeekPointer = event.pointerId;
        try {
          els.fullscreenProgress.setPointerCapture(event.pointerId);
        } catch (_error) {
          // Pointer capture is optional.
        }
        seekFullscreenFromPointer(event);
      });
      els.fullscreenProgress.addEventListener('pointermove', (event) => {
        if (state.fullscreenSeekPointer !== event.pointerId) return;
        seekFullscreenFromPointer(event);
      });
      const endFullscreenSeek = (event) => {
        if (state.fullscreenSeekPointer !== event.pointerId) return;
        state.fullscreenSeekPointer = null;
        try {
          els.fullscreenProgress.releasePointerCapture(event.pointerId);
        } catch (_error) {
          // Pointer capture is optional.
        }
      };
      els.fullscreenProgress.addEventListener('pointerup', endFullscreenSeek);
      els.fullscreenProgress.addEventListener('pointercancel', endFullscreenSeek);
      els.fullscreenProgress.addEventListener('keydown', (event) => {
        const duration = playerDuration();
        if (!(duration > 0)) return;
        const step = event.shiftKey ? 15 : 5;
        const current = els.audio && Number.isFinite(els.audio.currentTime) ? els.audio.currentTime : 0;
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          seekToRatio((current + step) / duration);
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          seekToRatio((current - step) / duration);
        } else if (event.key === 'Home') {
          event.preventDefault();
          seekToRatio(0);
        } else if (event.key === 'End') {
          event.preventDefault();
          seekToRatio(1);
        }
      });
    }

    // Queue
    if (els.queueBtn) els.queueBtn.addEventListener('click', toggleQueue);
    if (els.fullscreenQueue) els.fullscreenQueue.addEventListener('click', toggleQueue);
    if (els.queueClose) els.queueClose.addEventListener('click', closeQueue);
    if (els.queueClear) els.queueClear.addEventListener('click', clearQueue);

    // Sleep timer
    els.sleepButtons.forEach((button) => {
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        toggleSleepMenu(button);
      });
    });
    if (els.sleepChip) {
      els.sleepChip.addEventListener('click', (event) => {
        event.stopPropagation();
        toggleSleepMenu(els.sleepBtn);
      });
    }
    if (els.sleepMenu) {
      els.sleepMenu.addEventListener('click', (event) => event.stopPropagation());
    }
    els.sleepOptions.forEach((option) => {
      option.addEventListener('click', () => setSleepTimer(option.dataset.sleep || 'off'));
    });
    document.addEventListener('pointerdown', (event) => {
      if (!state.sleepMenuOpen) return;
      const target = event.target instanceof Element ? event.target : null;
      if (
        target &&
        (target.closest('#sleep-menu') ||
          target.closest('[data-sleep-toggle]') ||
          target.closest('#sleep-chip'))
      ) {
        return;
      }
      closeSleepMenu();
    });

    // Shortcuts overlay
    if (els.shortcutsBtn) els.shortcutsBtn.addEventListener('click', toggleShortcuts);
    if (els.shortcutsClose) els.shortcutsClose.addEventListener('click', closeShortcuts);
    if (els.shortcutsBackdrop) els.shortcutsBackdrop.addEventListener('click', closeShortcuts);

    window.addEventListener('keydown', (event) => {
      if (event.defaultPrevented) return;
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (event.key === 'Escape') {
        if (els.playlistDialog && !els.playlistDialog.hidden) {
          event.preventDefault();
          closePlaylistDialog();
          return;
        }
        if (state.shortcutsOpen) {
          event.preventDefault();
          closeShortcuts();
          return;
        }
        if (state.playlistMenu.open) {
          closePlaylistMenu();
          return;
        }
        if (state.sleepMenuOpen) {
          closeSleepMenu();
          return;
        }
        if (state.queueOpen) {
          closeQueue();
          return;
        }
        if (state.fullscreenOpen) {
          event.preventDefault();
          closeFullscreen();
        }
        return;
      }

      if (typing || event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === ' ' || event.code === 'Space') {
        if (state.shortcutsOpen) return;
        event.preventDefault();
        togglePlay();
        return;
      }

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      switch (key) {
        case 'ArrowLeft':
        case 'ArrowRight': {
          const duration = playerDuration();
          if (!(duration > 0) || !els.audio || !els.audio.src) return;
          event.preventDefault();
          const step = event.shiftKey ? 15 : 5;
          const current = Number.isFinite(els.audio.currentTime) ? els.audio.currentTime : 0;
          const next = Math.max(0, Math.min(duration, current + (key === 'ArrowRight' ? step : -step)));
          if (state.automix.blend) abortBlend();
          try {
            els.audio.currentTime = next;
          } catch (_error) {
            return;
          }
          updateTimeline();
          return;
        }
        case 'm':
          state.muted = !state.muted;
          if (!state.muted && state.volume <= 0) state.volume = 1;
          updateVolumeUI();
          return;
        case 'f':
          if (state.fullscreenOpen) closeFullscreen();
          else openFullscreen();
          return;
        case 's':
          if (state.currentTrack) {
            toggleSaved(state.currentTrack);
            showToast(isSaved(state.currentTrack.id) ? 'Saved to library' : 'Removed from library');
          }
          return;
        case 'q':
          toggleQueue();
          return;
        case 't':
          toggleSleepMenu(state.fullscreenOpen ? els.fullscreenSleep : els.sleepBtn);
          return;
        case 'a':
          toggleAutoMix();
          return;
        case '/':
          event.preventDefault();
          if (currentRoute() !== 'search') window.location.hash = '#/search';
          window.setTimeout(() => {
            els.searchInput.focus();
            if (els.searchInput.value) els.searchInput.select();
          }, 30);
          return;
        case '?':
          event.preventDefault();
          toggleShortcuts();
          return;
        default:
          return;
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  function boot() {
    loadLibrary();
    loadCoverStore();
    loadMixLevels();
    loadMixAnalysis();
    bindWindowControls();
    bindAudio();
    bindEvents();
    watchPlaybackState();
    bindCardRail(els.searchCollections);
    updateVolumeUI();
    updatePlayerTrackUI();
    updateSleepUI();
    updateAutoMixUI();
    renderLibrary();
    renderPlaylists();
    renderCache();
    renderQueue();
    renderRecentSearches();
    renderForYou();

    if (lilt) {
      if (typeof lilt.onCacheChange === 'function') {
        try {
          lilt.onCacheChange((payload) => {
            applyCacheData(payload);
            renderCache();
            syncDownloadButtons();
            updatePlayerDownload();
          });
        } catch (_error) {
          // Cache updates are optional; playback keeps working without them.
        }
      }
      refreshCache(false);
    } else {
      showToast('Music service unavailable.');
    }

    renderRoute();
  }

  boot();
})();
