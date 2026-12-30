'use strict';

/**
 * Small fetch-compatible HTTP client built on Node's http/https modules.
 *
 * Electron's main-process fetch uses Chromium's network stack, and
 * googlevideo rejects its media requests with HTTP 403. Node's TLS client is
 * accepted, so audio downloads and the local stream proxy use this instead.
 */

const http = require('node:http');
const https = require('node:https');
const { Readable } = require('node:stream');

const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 6 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 6 });

async function readStreamToBuffer(stream) {
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const buffer = Buffer.from(value);
    chunks.push(buffer);
    total += buffer.length;
  }
  return Buffer.concat(chunks, total);
}

function nodeFetch(url, options = {}, redirects = 0) {
  return new Promise((resolve, reject) => {
    let target;
    try {
      target = new URL(url);
    } catch (error) {
      reject(error);
      return;
    }

    const lib = target.protocol === 'http:' ? http : https;
    const headers = {};
    if (options.headers && typeof options.headers === 'object') {
      for (const [key, value] of Object.entries(options.headers)) {
        if (value != null) headers[key] = String(value);
      }
    }

    const method = String(options.method || 'GET').toUpperCase();
    const request = lib.request(
      target,
      {
        method,
        headers,
        agent: target.protocol === 'http:' ? httpAgent : httpsAgent,
      },
      (response) => {
        const status = response.statusCode || 0;
        const location = response.headers.location;
        if ([301, 302, 303, 307, 308].includes(status) && location && redirects < 5) {
          response.resume();
          const nextUrl = new URL(location, target).toString();
          const nextOptions = { ...options };
          if (status === 303) {
            nextOptions.method = 'GET';
            delete nextOptions.body;
          }
          nodeFetch(nextUrl, nextOptions, redirects + 1).then(resolve, reject);
          return;
        }

        const headerMap = new Headers();
        for (const [key, value] of Object.entries(response.headers)) {
          if (Array.isArray(value)) {
            for (const item of value) headerMap.append(key, item);
          } else if (value != null) {
            headerMap.set(key, value);
          }
        }

        const body = Readable.toWeb(response);
        let consumed = false;
        const readBuffer = async () => {
          if (consumed) throw new Error('Body already consumed.');
          consumed = true;
          return readStreamToBuffer(body);
        };

        resolve({
          ok: status >= 200 && status < 300,
          status,
          statusText: response.statusMessage || '',
          headers: headerMap,
          body,
          async arrayBuffer() {
            const buffer = await readBuffer();
            return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
          },
          async text() {
            const buffer = await readBuffer();
            return buffer.toString('utf8');
          },
          async json() {
            return JSON.parse(await this.text());
          },
        });
      },
    );

    request.on('error', (error) => reject(error));

    const signal = options.signal;
    if (signal) {
      const abort = () => request.destroy(signal.reason || new Error('Aborted'));
      if (signal.aborted) abort();
      else signal.addEventListener('abort', abort, { once: true });
    }

    if (options.body != null && method !== 'GET' && method !== 'HEAD') {
      request.write(options.body);
    }
    request.end();
  });
}

module.exports = { nodeFetch };
