'use strict';

/**
 * Stream resolver.
 *
 * The resolver tries the track's own provider first. When that fails and a
 * fallback source with a matching function is configured, it makes exactly
 * one fallback hop using a confident catalogue match. It never loops.
 */

function errorMessage(error, fallback) {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error.trim()) return error.trim();
  return fallback;
}

function createResolver(options = {}) {
  const { provider, fallbackProvider, fallbackSource = 'fallback', findCatalogMatch } = options;

  if (!provider || typeof provider.resolve !== 'function') {
    throw new Error('createResolver requires a provider with a resolve() method.');
  }

  async function resolve(track) {
    if (!track || typeof track !== 'object') {
      throw new Error('No track was provided to resolve.');
    }

    const attempts = [];
    let primaryError = null;

    try {
      const stream = await provider.resolve(track);
      if (!stream || !stream.url) throw new Error('The provider returned no audio stream.');
      return { ...stream, attempts };
    } catch (error) {
      primaryError = new Error(errorMessage(error, 'The stream could not be resolved.'));
      if (Array.isArray(error?.attempts) && error.attempts.length > 0) {
        attempts.push(...error.attempts);
      } else {
        attempts.push({ source: 'youtube', message: primaryError.message });
      }
    }

    // No fallback source is wired up: report the readable original error.
    if (typeof fallbackProvider?.resolve !== 'function' || typeof findCatalogMatch !== 'function') {
      primaryError.attempts = attempts;
      throw primaryError;
    }

    const from = attempts[0]?.source || 'youtube';
    let matchedTrack = null;
    let matchError = null;
    try {
      matchedTrack = await findCatalogMatch(track, fallbackSource);
    } catch (error) {
      matchError = new Error(errorMessage(error, 'The fallback catalogue search failed.'));
    }

    if (!matchedTrack || typeof matchedTrack !== 'object') {
      const detail = matchError ? ` ${matchError.message}` : '';
      const noMatch = new Error(
        `${track.title || 'This track'} could not be played from ${from}: ${primaryError.message} No matching recording was found on ${fallbackSource}.${detail}`
      );
      noMatch.attempts = attempts;
      throw noMatch;
    }

    try {
      const fallbackStream = await fallbackProvider.resolve(matchedTrack);
      if (!fallbackStream || !fallbackStream.url) {
        throw new Error('The fallback provider returned no audio stream.');
      }
      attempts.push({ source: fallbackSource, matched: true, message: null });
      return {
        ...fallbackStream,
        matchedTrack,
        fallback: {
          from,
          to: fallbackSource,
          reason: primaryError.message,
        },
        attempts,
      };
    } catch (error) {
      const fallbackMessage = errorMessage(error, 'The fallback source failed.');
      if (Array.isArray(error?.attempts) && error.attempts.length > 0) {
        attempts.push(...error.attempts.map((a) => ({ ...a, source: fallbackSource })));
      } else {
        attempts.push({ source: fallbackSource, matched: true, message: fallbackMessage });
      }
      const failed = new Error(
        `${track.title || 'This track'} could not be played from ${from}: ${primaryError.message} It also failed from ${fallbackSource}: ${fallbackMessage}`
      );
      failed.attempts = attempts;
      throw failed;
    }
  }

  return { resolve };
}

module.exports = { createResolver };
