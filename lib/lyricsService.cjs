'use strict';

// Lyrics service ported from the MusicWebsite repo (desktop/src/js/lyrics.js and
// desktop/src/js/lyricsService.js, which come from ios/MOTIF/LyricsService.swift
// and ios/MOTIF/LyricsFileParser.swift). Sources: LRCLIB exact get + search,
// with word-synced LRCLIB Lyricsfile YAML preferred over line-synced LRC and
// plain text.

// Lyric parsing ported from ios/MOTIF/LyricsView.swift (LRC with word tags) and
// ios/MOTIF/LyricsFileParser.swift (LRCLIB Lyricsfile YAML).

const LINE_TIMESTAMP = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;
const WORD_TIMESTAMP = /<(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?>/g;

function parseTimestampParts(minutes, seconds, fraction) {
  let value = Number(minutes) * 60 + Number(seconds);
  if (fraction !== undefined && fraction !== null && fraction !== '') {
    value += Number(`0.${fraction}`);
  }
  return value;
}

function makeWords(text) {
  WORD_TIMESTAMP.lastIndex = 0;
  const matches = [];
  let match;
  while ((match = WORD_TIMESTAMP.exec(text)) !== null) {
    matches.push({
      start: parseTimestampParts(match[1], match[2], match[3]),
      index: match.index,
      length: match[0].length,
    });
  }
  if (matches.length === 0) {
    return { text: text.trim(), words: [] };
  }

  const parsed = [];
  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    const segmentStart = current.index + current.length;
    const segmentEnd = i + 1 < matches.length ? matches[i + 1].index : text.length;
    if (segmentStart > segmentEnd) continue;
    const segment = text.slice(segmentStart, segmentEnd);
    if (segment.trim() === '') {
      // A trailing empty word tag gives the preceding word an explicit end.
      if (parsed.length > 0) parsed[parsed.length - 1].end = current.start;
      continue;
    }
    parsed.push({ start: current.start, text: segment, end: null });
  }

  if (parsed.length === 0) {
    return { text: text.trim(), words: [] };
  }

  const words = parsed.map((word, index) => ({
    id: index,
    text: word.text,
    start: word.start,
    end: word.end,
  }));
  for (let i = 0; i < words.length; i++) {
    if (words[i].end == null && i + 1 < words.length) {
      words[i].end = words[i + 1].start;
    }
  }
  const joined = words.map((word) => word.text).join('').trim();
  return { text: joined, words };
}

/** Parses [mm:ss.xx] lines and <mm:ss.xx> word tags. */
function parseLyrics(raw) {
  const normalized = String(raw ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');
  const timed = [];
  const plain = [];
  let nextId = 0;

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) {
      if (plain.length > 0) plain.push('');
      continue;
    }

    LINE_TIMESTAMP.lastIndex = 0;
    const lineMatches = [];
    let match;
    while ((match = LINE_TIMESTAMP.exec(line)) !== null) {
      lineMatches.push({
        start: parseTimestampParts(match[1], match[2], match[3]),
      });
    }

    if (lineMatches.length === 0) {
      if (!line.startsWith('[')) plain.push(line);
      continue;
    }

    const text = line.replace(LINE_TIMESTAMP, '').trim();
    if (!text) continue;
    const parsedWords = makeWords(text);

    for (const item of lineMatches) {
      timed.push({
        id: nextId++,
        timestamp: item.start,
        end: null,
        text: parsedWords.text || text,
        words: parsedWords.words.map((word) => ({ ...word })),
      });
    }
  }

  if (timed.length > 0) {
    timed.sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
    for (let i = 0; i < timed.length; i++) {
      const nextStart = i + 1 < timed.length ? timed[i + 1].timestamp : null;
      timed[i].end = nextStart;
      for (const word of timed[i].words) {
        if (word.end == null) word.end = nextStart ?? (word.start + 0.4);
      }
    }
    return {
      lines: timed,
      isSynced: true,
      isWordSynced: timed.some((line) => line.words.length > 0),
    };
  }

  while (plain.length > 0 && plain[0] === '') plain.shift();
  while (plain.length > 0 && plain[plain.length - 1] === '') plain.pop();
  return {
    lines: plain.map((text, index) => ({ id: index, timestamp: null, end: null, text, words: [] })),
    isSynced: false,
    isWordSynced: false,
  };
}

// ---------------------------------------------------------------------------
// Lyricsfile YAML (small, forgiving YAML subset: maps, sequences, scalars,
// quoted strings and literal blocks).

function indentOf(line) {
  let count = 0;
  for (const char of line) {
    if (char === ' ') count += 1;
    else if (char === '\t') count += 2;
    else break;
  }
  return count;
}

function stripComment(text) {
  let quote = null;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === quote && text[i - 1] !== '\\') quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '#' && (i === 0 || /\s/.test(text[i - 1]))) {
      return text.slice(0, i).trimEnd();
    }
  }
  return text.trimEnd();
}

function splitKey(text) {
  let quote = null;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === quote && text[i - 1] !== '\\') quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === ':' && (i === text.length - 1 || /\s/.test(text[i + 1]))) {
      let key = text.slice(0, i).trim();
      if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
        key = key.slice(1, -1);
      }
      return { key, rest: text.slice(i + 1).trim() };
    }
  }
  return null;
}

function parseYamlScalar(text) {
  const value = text.trim();
  if (!value) return '';
  if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
    return value.slice(1, -1).replace(/''/g, "'");
  }
  if (value === 'null' || value === '~') return null;
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

function isLiteralMarker(value) {
  return /^[|>][+-]?$/.test(value.trim());
}

function parseYamlLite(raw) {
  const lines = String(raw ?? '').replace(/\r\n?/g, '\n').split('\n');
  let index = 0;

  const isBlank = (line) => {
    const trimmed = line.trim();
    return trimmed === '' || trimmed.startsWith('#');
  };

  function skipBlank() {
    while (index < lines.length && isBlank(lines[index])) index += 1;
  }

  function readLiteral(parentIndent, folded) {
    const collected = [];
    let blockIndent = null;
    while (index < lines.length) {
      const line = lines[index];
      if (line.trim() === '') {
        collected.push('');
        index += 1;
        continue;
      }
      const indent = indentOf(line);
      if (indent <= parentIndent) break;
      if (blockIndent === null) blockIndent = indent;
      collected.push(line.slice(Math.min(blockIndent, line.length)));
      index += 1;
    }
    while (collected.length > 0 && collected[collected.length - 1] === '') collected.pop();
    if (folded) {
      return collected.map((line) => line.trim()).join(' ').trim();
    }
    return collected.join('\n');
  }

  function parseBlock(minIndent) {
    skipBlank();
    if (index >= lines.length) return null;
    const line = lines[index];
    const indent = indentOf(line);
    if (indent < minIndent) return null;
    const text = line.trim();
    if (text === '-' || text.startsWith('- ')) return parseSequence(indent);
    if (splitKey(text)) return parseMapping(indent, null);
    index += 1;
    return parseYamlScalar(stripComment(text));
  }

  function parseSequence(seqIndent) {
    const result = [];
    while (index < lines.length) {
      skipBlank();
      if (index >= lines.length) break;
      const line = lines[index];
      const indent = indentOf(line);
      const text = line.trim();
      if (indent < seqIndent) break;
      if (indent > seqIndent) break;
      if (!(text === '-' || text.startsWith('- '))) break;
      index += 1;
      const rest = text === '-' ? '' : text.slice(1).trimStart();
      if (rest === '') {
        skipBlank();
        if (index < lines.length && indentOf(lines[index]) > seqIndent) {
          result.push(parseBlock(indentOf(lines[index])));
        } else {
          result.push(null);
        }
      } else if (splitKey(rest)) {
        result.push(parseMapping(seqIndent + 1, rest));
      } else if (isLiteralMarker(rest)) {
        result.push(readLiteral(seqIndent, rest.startsWith('>')));
      } else {
        result.push(parseYamlScalar(stripComment(rest)));
      }
    }
    return result;
  }

  function parseMapping(minIndent, inlineFirst) {
    const result = {};
    let first = inlineFirst;
    while (true) {
      let entryText;
      let entryIndent;
      if (first !== null) {
        entryText = first;
        entryIndent = minIndent;
        first = null;
      } else {
        skipBlank();
        if (index >= lines.length) break;
        const line = lines[index];
        const indent = indentOf(line);
        if (indent < minIndent) break;
        const text = line.trim();
        if (text === '-' || text.startsWith('- ')) break;
        if (!splitKey(text)) break;
        entryText = text;
        entryIndent = indent;
        index += 1;
      }
      const pair = splitKey(entryText);
      if (!pair) continue;
      const rest = pair.rest;
      if (rest === '') {
        skipBlank();
        if (index < lines.length && indentOf(lines[index]) > entryIndent) {
          result[pair.key] = parseBlock(indentOf(lines[index]));
        } else {
          result[pair.key] = null;
        }
      } else if (isLiteralMarker(rest)) {
        result[pair.key] = readLiteral(entryIndent, rest.startsWith('>'));
      } else {
        result[pair.key] = parseYamlScalar(stripComment(rest));
      }
    }
    return result;
  }

  skipBlank();
  if (index >= lines.length) return null;
  return parseBlock(0);
}

/** Parses LRCLIB Lyricsfile YAML into a timed document (word timings when present). */
function parseLyricsFile(raw) {
  let file;
  try {
    file = parseYamlLite(raw);
  } catch {
    return null;
  }
  if (!file || !Array.isArray(file.lines) || file.lines.length === 0) return null;

  const parsed = [];
  let nextId = 0;

  for (const sourceLine of file.lines) {
    if (!sourceLine || typeof sourceLine !== 'object') continue;
    let words = [];
    if (Array.isArray(sourceLine.words)) {
      words = sourceLine.words.map((word, index) => {
        if (!word || typeof word !== 'object') return null;
        const start = Number(word.start_ms);
        if (!Number.isFinite(start) || start < 0) return null;
        const rawEnd = word.end_ms == null ? null : Number(word.end_ms);
        const end = rawEnd !== null && Number.isFinite(rawEnd) && rawEnd >= start ? rawEnd : null;
        return {
          id: index,
          text: word.text == null ? '' : String(word.text),
          start: start / 1000,
          end: end === null ? null : end / 1000,
        };
      }).filter(Boolean);
    }

    for (let i = 0; i < words.length; i++) {
      if (words[i].end == null && i + 1 < words.length) words[i].end = words[i + 1].start;
    }

    const rawStart = Number(sourceLine.start_ms);
    const startMs = sourceLine.start_ms != null && Number.isFinite(rawStart) && rawStart >= 0 ? rawStart : null;
    const lineStart = startMs !== null ? startMs / 1000 : (words[0] ? words[0].start : null);
    if (lineStart === null) continue;

    const rawEnd = Number(sourceLine.end_ms);
    const lineEnd = sourceLine.end_ms != null && Number.isFinite(rawEnd) && rawEnd >= lineStart * 1000
      ? rawEnd / 1000
      : null;

    let text = sourceLine.text == null
      ? words.map((word) => word.text).join('')
      : String(sourceLine.text);
    text = text.trim();
    if (!text) text = words.map((word) => word.text).join('').trim();
    if (!text && words.length === 0) continue;

    parsed.push({
      id: nextId++,
      timestamp: lineStart,
      end: lineEnd,
      text,
      words,
    });
  }

  if (parsed.length === 0) return null;
  parsed.sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
  for (let i = 0; i < parsed.length; i++) {
    const nextStart = i + 1 < parsed.length ? parsed[i + 1].timestamp : null;
    const fallbackEnd = parsed[i].end ?? nextStart;
    parsed[i].end = fallbackEnd;
    for (const word of parsed[i].words) {
      if (word.end == null) word.end = fallbackEnd ?? (word.start + 0.4);
    }
  }

  return {
    lines: parsed,
    isSynced: true,
    isWordSynced: parsed.some((line) => line.words.length > 0),
  };
}

function plainTextFromLyricsFile(raw) {
  let file;
  try {
    file = parseYamlLite(raw);
  } catch {
    return null;
  }
  if (!file) return null;
  if (typeof file.plain === 'string' && file.plain.trim()) return file.plain.trim();
  if (!Array.isArray(file.lines)) return null;
  const lines = file.lines.map((line) => {
    if (!line || typeof line !== 'object') return '';
    if (line.text != null) return String(line.text).trim();
    if (Array.isArray(line.words)) return line.words.map((word) => String(word?.text ?? '')).join('').trim();
    return '';
  }).filter(Boolean);
  return lines.length > 0 ? lines.join('\n') : null;
}

/** Chooses the best parsed document from a stored track's lyrics fields. */
function parseDocument({ lyrics = null, lyricsFile = null } = {}) {
  const fileDoc = lyricsFile ? parseLyricsFile(lyricsFile) : null;
  const textDoc = lyrics ? parseLyrics(lyrics) : null;

  if (fileDoc && fileDoc.isWordSynced) return fileDoc;
  if (textDoc && textDoc.isWordSynced) return textDoc;
  if (fileDoc && fileDoc.isSynced) return fileDoc;
  if (textDoc) return textDoc;
  return { lines: [], isSynced: false, isWordSynced: false };
}

function documentSyncLabel(document) {
  if (document.isWordSynced) return 'WORD SYNC';
  if (document.isSynced) return 'SYNCED';
  if (document.lines.length > 0) return 'PLAIN';
  return null;
}

function documentStatusText(document) {
  if (document.isWordSynced) return 'Word-synced to this recording';
  if (document.isSynced) return 'Timed lyrics matched to this recording';
  if (document.lines.length > 0) return 'Plain lyrics · timing unavailable';
  return 'No lyrics matched yet';
}

// lyrics endpoint, so the desktop app asks LRCLIB the same way the iOS app does.



const LRCLIB_BASE = 'https://lrclib.net';
const LRCLIB_USER_AGENT = 'Lilt/1.0 (https://github.com/shavinsvm-dotcom/MusicWebsite)';

const SYNC_LEVEL = { none: 0, plain: 1, lineSynced: 2, wordSynced: 3 };

class LyricsServiceError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'LyricsServiceError';
    this.code = code;
  }
}

const MESSAGES = {
  emptyQuery: 'Enter a song title first.',
  invalidURL: 'Couldn’t build the lyrics search request.',
  invalidResponse: 'The lyrics service returned an unexpected response.',
  rateLimited: 'The lyrics service is busy right now. Try again in a moment.',
  serverUnavailable: 'The lyrics service is temporarily unavailable.',
  requestFailed: 'Couldn’t reach the lyrics service. Check your connection and try again.',
};

function lyricsText(record) {
  if (!record || record.instrumental === true) return null;
  for (const candidate of [record.syncedLyrics, record.plainLyrics]) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate;
  }
  if (record.lyricsfile) {
    const plain = plainTextFromLyricsFile(record.lyricsfile);
    if (plain && plain.trim()) return plain;
  }
  return null;
}

function isWordSynced(record) {
  if (!record || record.instrumental === true || !record.lyricsfile) return false;
  if (!String(record.lyricsfile).trim()) return false;
  const document = parseLyricsFile(record.lyricsfile);
  return Boolean(document && document.isWordSynced);
}

function hasUsableLyrics(record) {
  return Boolean(record) && record.instrumental !== true && (lyricsText(record) !== null || isWordSynced(record));
}

function isSynced(record) {
  if (!record) return false;
  if (isWordSynced(record)) return true;
  if (record.lyricsfile) {
    const document = parseLyricsFile(record.lyricsfile);
    if (document && document.isSynced) return true;
  }
  return typeof record.syncedLyrics === 'string' && record.syncedLyrics.trim().length > 0;
}

function recordSyncLevel(record) {
  if (!record) return SYNC_LEVEL.none;
  if (isWordSynced(record)) return SYNC_LEVEL.wordSynced;
  if (isSynced(record)) return SYNC_LEVEL.lineSynced;
  if (lyricsText(record) !== null) return SYNC_LEVEL.plain;
  return SYNC_LEVEL.none;
}

/** Sync level of lyrics already stored on a track/track-like object. */
function trackSyncLevel(track) {
  let level = SYNC_LEVEL.none;
  if (track?.lyricsFile) {
    const document = parseLyricsFile(track.lyricsFile);
    if (document) {
      if (document.isWordSynced) return SYNC_LEVEL.wordSynced;
      if (document.isSynced) level = SYNC_LEVEL.lineSynced;
    }
  }
  if (track?.lyrics) {
    const document = parseLyrics(String(track.lyrics));
    if (document.isWordSynced) return SYNC_LEVEL.wordSynced;
    if (document.isSynced && level < SYNC_LEVEL.lineSynced) level = SYNC_LEVEL.lineSynced;
    if (level === SYNC_LEVEL.none) level = SYNC_LEVEL.plain;
  }
  return level;
}

function normalize(value) {
  return String(value ?? '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .join('');
}

function tokens(value) {
  return String(value ?? '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function usableDuration(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 1 || number > 3600) return null;
  return number;
}

function lyricsDocument(record) {
  if (record?.lyricsfile) {
    const document = parseLyricsFile(record.lyricsfile);
    if (document) return document;
  }
  if (record?.syncedLyrics) return parseLyrics(record.syncedLyrics);
  return null;
}

function matchesTrackMetadata(record, track) {
  const recordTitle = normalize(record.trackName);
  const trackTitle = normalize(track.title);
  if (!recordTitle || !trackTitle) return false;
  if (!(recordTitle === trackTitle || recordTitle.includes(trackTitle) || trackTitle.includes(recordTitle))) {
    return false;
  }
  const recordArtist = normalize(record.artistName);
  const trackArtist = normalize(track.artist);
  if (recordArtist && trackArtist) {
    if (!(recordArtist === trackArtist || recordArtist.includes(trackArtist) || trackArtist.includes(recordArtist))) {
      return false;
    }
  }
  return true;
}

function hasAlternateVersionMismatch(record, track) {
  const markers = ['live', 'remix', 'acoustic', 'instrumental', 'karaoke', 'cover', 'sped', 'nightcore', 'demo', 'reprise', 'remaster'];
  const recordTokens = new Set(tokens(record.trackName));
  const trackTokens = new Set(tokens(track.title));
  const recordMarkers = markers.filter((marker) => recordTokens.has(marker));
  const trackMarkers = new Set(markers.filter((marker) => trackTokens.has(marker)));
  return recordMarkers.some((marker) => !trackMarkers.has(marker));
}

function timestampsFit(record, duration) {
  const document = lyricsDocument(record);
  if (!document) return recordSyncLevel(record) < SYNC_LEVEL.lineSynced;
  if (!document.isSynced) return true;

  const timedLines = document.lines.filter((line) => line.timestamp != null);
  if (timedLines.length < 2) return false;
  const first = timedLines[0].timestamp;
  const last = timedLines[timedLines.length - 1].timestamp;

  const introTolerance = Math.max(12, duration * 0.35);
  if (!(first >= -1 && first <= introTolerance && last >= duration * 0.35 && last <= duration + 2)) {
    return false;
  }

  let previousStart = -Infinity;
  for (const line of timedLines) {
    const start = line.timestamp;
    if (!(start >= -1 && start >= previousStart - 0.05)) return false;
    if (line.end != null && (line.end < start - 0.05 || line.end > duration + 2)) return false;

    let previousWordStart = -Infinity;
    for (const word of line.words) {
      if (!(word.start >= -0.5 && word.start <= duration + 2 && word.start >= start - 1.5 && word.start >= previousWordStart - 0.05)) {
        return false;
      }
      if (word.end != null && (word.end < word.start - 0.05 || word.end > duration + 3)) return false;
      previousWordStart = word.start;
    }
    previousStart = start;
  }
  return true;
}

function isAcceptable(record, track, duration) {
  if (!hasUsableLyrics(record)) return false;
  if (!matchesTrackMetadata(record, track)) return false;
  if (hasAlternateVersionMismatch(record, track)) return false;
  if (duration !== null) {
    const recordDuration = Number(record.duration);
    if (Number.isFinite(recordDuration) && recordDuration >= 1) {
      const tolerance = Math.max(3, Math.min(8, duration * 0.03));
      if (Math.abs(recordDuration - duration) > tolerance) return false;
    }
    if (!timestampsFit(record, duration)) return false;
  }
  return true;
}

function scoreRecord(record, track, duration) {
  let score = 0;
  const recordTitle = normalize(record.trackName);
  const trackTitle = normalize(track.title);
  if (recordTitle === trackTitle) score += 1000;
  else if (recordTitle.includes(trackTitle) || trackTitle.includes(recordTitle)) score += 250;
  if (normalize(record.artistName) === normalize(track.artist)) score += 400;
  if (record.albumName && normalize(record.albumName) === normalize(track.album)) score += 60;
  if (duration !== null) {
    const recordDuration = Number(record.duration);
    if (Number.isFinite(recordDuration)) score -= Math.abs(recordDuration - duration) * 100;
  }
  const level = recordSyncLevel(record);
  if (level === SYNC_LEVEL.wordSynced) score += 400;
  else if (level === SYNC_LEVEL.lineSynced) score += 80;
  if (duration !== null) {
    const document = lyricsDocument(record);
    const last = document?.lines?.[document.lines.length - 1]?.timestamp;
    if (last != null) {
      const coverage = last / duration;
      if (coverage < 0.45) score -= 30;
      else if (coverage > 0.85) score += 15;
    }
  }
  return score;
}

function best(candidates, track, duration) {
  let winner = null;
  let winnerScore = -Infinity;
  for (const candidate of candidates) {
    const value = scoreRecord(candidate, track, duration);
    if (winner === null || value > winnerScore) {
      winner = candidate;
      winnerScore = value;
    }
  }
  return winner;
}

function createLrclibClient(transport) {
  async function requestJson(url) {
    let response;
    try {
      response = await transport({
        url: url.toString(),
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': LRCLIB_USER_AGENT,
        },
        timeoutMs: 15000,
      });
    } catch {
      throw new LyricsServiceError(MESSAGES.requestFailed, 'requestFailed');
    }
    if (!response || response.status === 0) {
      throw new LyricsServiceError(MESSAGES.requestFailed, 'requestFailed');
    }
    const status = Number(response.status);
    let parsed = null;
    try {
      parsed = response.bodyText ? JSON.parse(response.bodyText) : null;
    } catch {
      parsed = null;
    }
    return { status, parsed };
  }

  async function fetchRecord(path, params) {
    const url = new URL(LRCLIB_BASE + path);
    for (const [name, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(name, String(value));
    }
    const { status, parsed } = await requestJson(url);
    if (status === 200) {
      if (!parsed || typeof parsed !== 'object') throw new LyricsServiceError(MESSAGES.invalidResponse, 'invalidResponse');
      return parsed;
    }
    if (status === 404) return null;
    if (status === 429) throw new LyricsServiceError(MESSAGES.rateLimited, 'rateLimited');
    if (status >= 500 && status <= 599) throw new LyricsServiceError(MESSAGES.serverUnavailable, 'serverUnavailable');
    throw new LyricsServiceError(MESSAGES.invalidResponse, 'invalidResponse');
  }

  async function fetchRecords(path, params) {
    const url = new URL(LRCLIB_BASE + path);
    for (const [name, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(name, String(value));
    }
    const { status, parsed } = await requestJson(url);
    if (status === 200) {
      if (!Array.isArray(parsed)) throw new LyricsServiceError(MESSAGES.invalidResponse, 'invalidResponse');
      return parsed;
    }
    if (status === 429) throw new LyricsServiceError(MESSAGES.rateLimited, 'rateLimited');
    if (status >= 500 && status <= 599) throw new LyricsServiceError(MESSAGES.serverUnavailable, 'serverUnavailable');
    throw new LyricsServiceError(MESSAGES.invalidResponse, 'invalidResponse');
  }

  return { fetchRecord, fetchRecords };
}

/** Searches LRCLIB using editable title and artist fields. */
async function searchLyrics(title, artist, transport) {
  const cleanTitle = String(title ?? '').trim();
  const cleanArtist = String(artist ?? '').trim();
  if (!cleanTitle) throw new LyricsServiceError(MESSAGES.emptyQuery, 'emptyQuery');
  const client = createLrclibClient(transport);

  const params = { track_name: cleanTitle };
  if (cleanArtist) params.artist_name = cleanArtist;
  let results = await client.fetchRecords('/api/search', params);

  if (results.length === 0) {
    const broad = { q: cleanArtist ? `${cleanTitle} ${cleanArtist}` : cleanTitle };
    results = await client.fetchRecords('/api/search', broad);
  }
  return results;
}

/** Finds the best available lyrics record for a track (word-synced preferred). */
async function findLyrics(track, { audioDuration = null, transport } = {}) {
  const title = String(track?.title ?? '').trim();
  const artist = String(track?.artist ?? '').trim();
  if (!title || !artist) return null;

  const duration = usableDuration(audioDuration) ?? usableDuration(track.duration);
  const client = createLrclibClient(transport);

  const exactParams = { track_name: title, artist_name: artist };
  const album = String(track.album ?? '').trim();
  if (album) exactParams.album_name = album;
  if (duration !== null) exactParams.duration = String(Math.round(duration));

  const candidates = [];
  let exactError = null;

  try {
    const exact = await client.fetchRecord('/api/get', exactParams);
    if (exact && hasUsableLyrics(exact)) {
      if (recordSyncLevel(exact) === SYNC_LEVEL.wordSynced && isAcceptable(exact, track, duration)) {
        return exact;
      }
      candidates.push(exact);
    }
  } catch (error) {
    exactError = error;
  }

  try {
    const found = await searchLyrics(title, artist, transport);
    candidates.push(...found);
  } catch (error) {
    if (candidates.length === 0) throw exactError || error;
  }

  const unique = new Map();
  for (const candidate of candidates.filter(hasUsableLyrics)) {
    const existing = unique.get(candidate.id);
    if (existing && recordSyncLevel(existing) >= recordSyncLevel(candidate)) continue;
    unique.set(candidate.id, candidate);
  }

  const eligible = [...unique.values()].filter((record) => isAcceptable(record, track, duration));
  if (eligible.length === 0) return null;

  const word = best(eligible.filter((record) => recordSyncLevel(record) === SYNC_LEVEL.wordSynced), track, duration);
  if (word) return word;
  const line = best(eligible.filter((record) => recordSyncLevel(record) === SYNC_LEVEL.lineSynced), track, duration);
  if (line) return line;
  return best(eligible, track, duration);
}

/** Convert a LRCLIB record into the fields stored for a track. */
function recordToStoredLyrics(record, source = 'automatic') {
  return {
    lyrics: lyricsText(record),
    lyricsFile: record.lyricsfile || null,
    source,
    recordId: record.id ?? null,
    syncLevel: recordSyncLevel(record),
    savedAt: new Date().toISOString(),
  };
}

function storedDocument(entry) {
  if (!entry) return { lines: [], isSynced: false, isWordSynced: false };
  return parseDocument({ lyrics: entry.lyrics, lyricsFile: entry.lyricsFile });
}

module.exports = {
  parseLyrics,
  parseYamlLite,
  parseLyricsFile,
  plainTextFromLyricsFile,
  parseDocument,
  documentSyncLabel,
  documentStatusText,
  LRCLIB_BASE,
  LRCLIB_USER_AGENT,
  SYNC_LEVEL,
  LyricsServiceError,
  lyricsText,
  isWordSynced,
  hasUsableLyrics,
  isSynced,
  recordSyncLevel,
  trackSyncLevel,
  matchesTrackMetadata,
  hasAlternateVersionMismatch,
  timestampsFit,
  isAcceptable,
  scoreRecord,
  searchLyrics,
  findLyrics,
  recordToStoredLyrics,
  storedDocument,
};
