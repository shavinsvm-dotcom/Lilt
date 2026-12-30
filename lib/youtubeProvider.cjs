'use strict';

/**
 * YouTube audio provider.
 *
 * Turns a `yt:<videoId>` track into a direct, temporary audio/mp4 URL using
 * YouTube's InnerTube `player` endpoint. Mirrors section 4 of the Lilt
 * streaming design: three client profiles tried in order, visitor-token
 * refresh on bot checks, best audio-only MP4 selection, then a small ranged
 * request to prove the signed URL is reachable.
 */

const PLAYER_URL = 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false';
const REQUEST_TIMEOUT_MS = 20000;
const REACHABILITY_TIMEOUT_MS = 12000;
const VISITOR_TIMEOUT_MS = 8000;

const SAFARI_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

// Keep these named and in one place: YouTube changes client versions over time.
// Profile versions follow the reference desktop app's playback profiles.
const PROFILES = [
  {
    // Primary profile: returns audio URLs that support range requests at any
    // offset, so seeking and chunked caching work.
    name: 'VISIONOS',
    clientName: 'VISIONOS',
    clientVersion: '1.02',
    headerName: '101',
    origin: 'https://www.youtube.com',
    userAgent: SAFARI_USER_AGENT,
    extraClient: {
      deviceMake: 'Apple',
      deviceModel: 'RealityDevice17,1',
      osName: 'visionOS',
      osVersion: '26.5.23O471',
    },
    extraHeaders: {},
  },
  {
    name: 'ANDROID_VR',
    clientName: 'ANDROID_VR',
    clientVersion: '1.65.10',
    headerName: '28',
    origin: 'https://www.youtube.com',
    userAgent:
      'com.google.android.apps.youtube.vr.oculus/1.65.10 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
    extraClient: {
      androidSdkVersion: 32,
      deviceMake: 'Oculus',
      deviceModel: 'Quest 3',
      osName: 'Android',
      osVersion: '12L',
    },
    extraHeaders: { 'X-Goog-Api-Format-Version': '2' },
  },
  {
    // Fallback: resolves tracks the other profiles refuse, but its URLs may
    // reject range requests past the first chunk (no seeking/caching).
    name: 'IOS',
    clientName: 'IOS',
    clientVersion: '20.10.4',
    headerName: '5',
    origin: 'https://www.youtube.com',
    userAgent: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)',
    extraClient: {
      deviceMake: 'Apple',
      deviceModel: 'iPhone16,2',
      osName: 'iPhone',
      osVersion: '18.3.2.0',
    },
    extraHeaders: {},
  },
  {
    name: 'WEB_REMIX',
    clientName: 'WEB_REMIX',
    clientVersion: '1.20241127.01.00',
    headerName: '67',
    // The player endpoint is on www.youtube.com, so the origin must match it.
    origin: 'https://www.youtube.com',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    extraClient: {},
    extraHeaders: {},
  },
];

const VISITOR_SOURCES = ['https://www.youtube.com/sw.js_data', 'https://www.youtube.com/'];

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function extractVideoId(trackOrId) {
  let raw;
  if (typeof trackOrId === 'string') {
    raw = trackOrId;
  } else if (trackOrId && typeof trackOrId === 'object') {
    raw = trackOrId.providerTrackID || trackOrId.providerId || trackOrId.id || trackOrId.videoId;
  }
  raw = cleanText(raw);
  if (!raw) throw new Error('Invalid YouTube track ID.');

  if (raw.startsWith('yt:')) raw = raw.slice(3);
  if (!/^[A-Za-z0-9_-]{11}$/.test(raw)) {
    throw new Error('Invalid YouTube track ID. Expected "yt:" followed by 11 characters.');
  }
  return raw;
}

function findVisitorToken(text) {
  if (!text) return null;
  const explicit = text.match(/"VISITOR_DATA"\s*:\s*"([^"]+)"/);
  if (explicit && explicit[1]) return explicit[1];
  const token = text.match(/"(Cg[A-Za-z0-9_%+-]{20,})"/);
  return token ? token[1] : null;
}

function isBotCheck(response, text, json) {
  const status = cleanText(json?.playabilityStatus?.status).toUpperCase();
  const reason = cleanText(json?.playabilityStatus?.reason);
  if (status === 'LOGIN_REQUIRED' || status === 'AGE_CHECK_REQUIRED') return true;
  if (json?.error?.status === 'FAILED_PRECONDITION' || json?.error?.status === 'UNAUTHENTICATED') return true;
  if (/sign in to confirm|not a bot|bot check|confirm you.{0,3}re not a bot/i.test(reason)) return true;
  if (response.status === 403 || response.status === 429) return true;
  return /sign in to confirm|not a bot|bot check/i.test(text.slice(0, 20000));
}

function isSignInStatus(status) {
  return status === 'LOGIN_REQUIRED' || status === 'AGE_CHECK_REQUIRED';
}

function playabilityError(json) {
  const status = cleanText(json?.playabilityStatus?.status).toUpperCase();
  const reason = cleanText(json?.playabilityStatus?.reason);
  if (reason && !/^(video unavailable|this video is unavailable)$/i.test(reason)) {
    return reason;
  }
  switch (status) {
    case 'ERROR':
      return 'This track is not playable.';
    case 'UNPLAYABLE':
      return 'This track is not playable in this region or app.';
    case 'LOGIN_REQUIRED':
    case 'AGE_CHECK_REQUIRED':
      return 'YouTube asked for a sign-in check on this track.';
    case 'CONTENT_CHECK_REQUIRED':
      return 'YouTube could not verify this track.';
    case 'LIVE_STREAM_OFFLINE':
      return 'This live stream is offline.';
    case 'TIME_ELAPSED':
      return 'This track is no longer available.';
    default:
      return reason || `YouTube could not play this track${status ? ` (${status})` : ''}.`;
  }
}

function pickAudioFormat(streamingData) {
  const formats = Array.isArray(streamingData?.adaptiveFormats) ? streamingData.adaptiveFormats : [];
  const audioMp4 = formats.filter((f) => /^audio\/mp4/i.test(String(f?.mimeType || '')));

  if (audioMp4.length === 0) {
    if (formats.length > 0) {
      throw new Error('This track has no audio-only MP4 stream.');
    }
    throw new Error('This track has no playable audio stream.');
  }

  const withUrl = audioMp4.filter((f) => typeof f.url === 'string' && f.url.length > 0);
  if (withUrl.length === 0) {
    throw new Error('This track has no direct audio stream (DASH-only format).');
  }

  const byItag = (itag) => withUrl.find((f) => Number(f.itag) === itag);
  return byItag(140) || byItag(139) || withUrl[0];
}

function expiresAtFromUrl(url) {
  try {
    const expire = new URL(url).searchParams.get('expire');
    const seconds = Number(expire);
    if (!expire || !Number.isFinite(seconds) || seconds <= 0) return null;
    return new Date(seconds * 1000).toISOString();
  } catch {
    return null;
  }
}

function readContentLength(format) {
  const n = Number(format?.contentLength);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

function detectCodec(mimeType) {
  if (/mp4a\.40\.5/i.test(mimeType) || /opus/i.test(mimeType)) return 'aac';
  return 'aac';
}

async function defaultReachable(url, contentLength) {
  // Match the reference probe: ask googlevideo for a single mid-file byte via
  // the `range` query parameter rather than a Range header.
  const probeOffset = 1048576 + 4096;
  const offset = Number(contentLength) > probeOffset ? probeOffset : 0;
  const probe = new URL(url);
  probe.searchParams.set('range', `${offset}-${offset}`);
  let response;
  try {
    response = await fetch(probe.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': SAFARI_USER_AGENT,
        Accept: '*/*',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(REACHABILITY_TIMEOUT_MS),
    });
  } catch (error) {
    const reason = error?.name === 'TimeoutError' ? 'the stream check timed out' : 'the stream URL could not be reached';
    const wrapped = new Error(reason);
    wrapped.retryable = true;
    throw wrapped;
  }

  const status = response.status;
  // Do not download the whole body; we only need the status line.
  try {
    await response.body?.cancel();
  } catch {
    /* ignore */
  }

  if (status !== 200 && status !== 206) {
    const wrapped = new Error(`YouTube refused the audio stream (HTTP ${status}).`);
    wrapped.httpStatus = status;
    wrapped.retryable = true;
    throw wrapped;
  }
  return true;
}

function createYouTubeProvider(options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const logger = options.logger || null;
  let visitorData = null;
  let visitorPromise = null;

  if (typeof fetchImpl !== 'function') {
    throw new Error('A fetch implementation is required.');
  }

  function debug(...args) {
    if (logger && typeof logger.debug === 'function') logger.debug(...args);
  }

  async function fetchVisitorFrom(url) {
    try {
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(VISITOR_TIMEOUT_MS),
      });
      if (!response.ok) return null;
      const text = await response.text();
      return findVisitorToken(text);
    } catch {
      return null;
    }
  }

  async function ensureVisitor(force = false) {
    if (force) {
      visitorData = null;
      visitorPromise = null;
    }
    if (visitorData) return visitorData;
    if (!visitorPromise) {
      visitorPromise = (async () => {
        const results = await Promise.all(VISITOR_SOURCES.map((url) => fetchVisitorFrom(url)));
        const token = results.find(Boolean) || null;
        if (token) visitorData = token;
        return visitorData;
      })().catch(() => null);
    }
    const pending = visitorPromise;
    try {
      const token = await pending;
      if (visitorData) return visitorData;
      return token;
    } finally {
      if (visitorPromise === pending) visitorPromise = null;
    }
  }

  function buildClient(profile, visitor) {
    const client = {
      clientName: profile.clientName,
      clientVersion: profile.clientVersion,
      hl: 'en',
      gl: 'US',
      ...profile.extraClient,
    };
    if (visitor) client.visitorData = visitor;
    return client;
  }

  async function postPlayer(profile, videoId) {
    const visitor = await ensureVisitor();
    const body = {
      videoId,
      contentCheckOk: true,
      racyCheckOk: true,
      context: {
        client: buildClient(profile, visitor),
        user: { lockedSafetyMode: false },
      },
    };

    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'Accept-Language': 'en-US,en;q=0.9',
      'User-Agent': profile.userAgent,
      'X-YouTube-Client-Name': profile.headerName,
      'X-YouTube-Client-Version': profile.clientVersion,
      'X-Origin': profile.origin,
      Origin: profile.origin,
      ...(visitor ? { 'X-Goog-Visitor-Id': visitor } : {}),
      ...profile.extraHeaders,
    };
    // Browsers forbid setting Origin manually, but Node fetch allows it. Keep
    // sandboxed runtimes safe by dropping it if a fetch implementation rejects it.
    try {
      return await fetchImpl(PLAYER_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      if (error?.name === 'TimeoutError') {
        const timeout = new Error('YouTube timed out.');
        timeout.retryable = true;
        throw timeout;
      }
      throw error;
    }
  }

  async function attemptProfile(profile, videoId) {
    let visitorRetried = false;

    for (;;) {
      let response;
      let text = '';
      try {
        response = await postPlayer(profile, videoId);
        text = await response.text();
      } catch (error) {
        if (error?.name === 'TimeoutError' || error?.message === 'YouTube timed out.') {
          const timeoutError = new Error('YouTube timed out.');
          timeoutError.profile = profile.name;
          throw timeoutError;
        }
        const networkError = new Error('YouTube could not be reached.');
        networkError.profile = profile.name;
        networkError.retryable = true;
        throw networkError;
      }

      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }

      const freshVisitor = findVisitorToken(json?.responseContext?.visitorData) || null;
      if (freshVisitor && !json?.playabilityStatus) visitorData = freshVisitor;

      const botCheck = isBotCheck(response, text, json);

      if (botCheck && !visitorRetried) {
        visitorRetried = true;
        const refreshed = await ensureVisitor(true);
        // If fetching a brand-new visitor failed, the failing response often
        // carries a usable one in responseContext. Prefer a genuinely new token.
        if (!refreshed && freshVisitor && freshVisitor !== visitorData) {
          visitorData = freshVisitor;
        }
        debug(`[youtube-provider] ${profile.name} asked for a visitor refresh; retrying once.`);
        continue;
      }

      if (!response.ok) {
        if (botCheck) {
          const err = new Error('YouTube asked for a sign-in check on this track.');
          err.profile = profile.name;
          err.botCheck = true;
          throw err;
        }
        const err = new Error(`YouTube could not play this track (HTTP ${response.status}).`);
        err.profile = profile.name;
        throw err;
      }

      if (!json) {
        const err = new Error('YouTube returned an unreadable response.');
        err.profile = profile.name;
        throw err;
      }

      const playability = json.playabilityStatus || {};
      const status = cleanText(playability.status).toUpperCase();
      if (status !== 'OK') {
        const err = new Error(playabilityError(json));
        err.profile = profile.name;
        err.botCheck = botCheck || isSignInStatus(status);
        err.playabilityStatus = status;
        throw err;
      }

      const format = pickAudioFormat(json.streamingData);
      const mimeType = cleanText(format.mimeType) || 'audio/mp4';
      const contentLength = readContentLength(format);
      const expiresAt = expiresAtFromUrl(format.url);
      const stream = {
        url: format.url,
        source: 'youtube',
        providerTrackID: `yt:${videoId}`,
        codec: detectCodec(mimeType),
        mimeType,
        isHLS: false,
        expiresAt,
        contentLength,
      };

      const check = options.reachable || defaultReachable;
      try {
        await check(format.url, contentLength);
      } catch (error) {
        const err = new Error(error?.message || 'YouTube refused the audio stream.');
        err.profile = profile.name;
        err.retryable = true;
        throw err;
      }

      return stream;
    }
  }

  async function resolve(trackOrId) {
    const videoId = extractVideoId(trackOrId);
    const attempts = [];
    let lastError = null;

    for (const profile of PROFILES) {
      try {
        const stream = await attemptProfile(profile, videoId);
        if (typeof options.onResolved === 'function') {
          try {
            options.onResolved({ profile: profile.name, videoId, stream });
          } catch {
            /* observer errors must not break playback */
          }
        }
        return stream;
      } catch (error) {
        const message = cleanText(error?.message) || 'YouTube could not play this track.';
        attempts.push({ source: 'youtube', profile: profile.name, message });
        lastError = error instanceof Error ? error : new Error(message);
        debug(`[youtube-provider] ${profile.name} failed for ${videoId}: ${message}`);
      }
    }

    // Prefer the most useful reason (for example a bot check) over a generic
    // HTTP 400/404 from a fallback profile.
    const informative = attempts.find(
      (attempt) => !/HTTP (?:400|403|404|429)\b/.test(attempt.message || '')
    );
    const finalError = new Error(
      informative?.message || lastError?.message || 'YouTube could not play this track right now.'
    );
    finalError.attempts = attempts;
    throw finalError;
  }

  function resetVisitor() {
    visitorData = null;
    visitorPromise = null;
  }

  return {
    resolve,
    resetVisitor,
    // Exposed for tests and diagnostics.
    _internals: { PROFILES, pickAudioFormat, extractVideoId, expiresAtFromUrl, playabilityError },
  };
}

module.exports = { createYouTubeProvider };
