// Shared by the chat page and the setup page.

const API = 'https://api.github.com';
const PREFIX = 'pc1 ';
export const HOUR = 60 * 60 * 1000;
export const READ_TTL = 3 * HOUR;   // after the other person has seen it
export const UNREAD_TTL = 24 * HOUR; // after sending, if never seen

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

// The browser's own (Safari 18.2+, Chrome 140+) when it's there; otherwise plain loops, which are ~10x faster
// than going through Array.from (it shows with a clip on a phone).
export const toBase64 = bytes => {
  if (bytes.toBase64) return bytes.toBase64();
  let binary = '';
  for (let at = 0; at < bytes.length; at += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(at, at + 0x8000));
  return btoa(binary);
};
export const fromBase64 = text => {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text);
  const binary = atob(text), bytes = new Uint8Array(binary.length);
  for (let at = 0; at < binary.length; at++) bytes[at] = binary.charCodeAt(at);
  return bytes;
};
export const toBase64Url = bytes => toBase64(bytes).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
export const fromBase64Url = text => fromBase64(text.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - text.length % 4) % 4));

// The site is served from https://<owner>.github.io/<repo>/, so the repo that
// stores the messages is the one hosting the page. ?repo=owner/name overrides it.
export function repoFromLocation(loc = location) {
  const override = new URLSearchParams(loc.search).get('repo');
  if (override && /^[\w.-]+\/[\w.-]+$/.test(override)) return override;
  const owner = loc.hostname.endsWith('.github.io') ? loc.hostname.split('.')[0] : '';
  const repo = loc.pathname.split('/').filter(Boolean)[0] || '';
  return owner && repo ? owner + '/' + repo : '';
}

// Link fragment: #<a|b>.<issue number>.<GitHub token>.<AES key>[.<room name>], key and name base64url.
// The room name lives only in the link, so it never appears in the public repo.
export const LINK_PATTERN = /^#([ab])\.(\d+)\.([A-Za-z0-9_]+)\.([A-Za-z0-9_-]{43})(?:\.([A-Za-z0-9_-]{1,200}))?$/;
export const DEFAULT_TITLE = 'Tide';

export const encodeName = name => toBase64Url(new TextEncoder().encode(name));
export function decodeName(encoded) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(fromBase64Url(encoded)).trim().slice(0, 40); } catch { return ''; }
}

export function makeApi(token) {
  // timeout: how long the request may go without progress. A big answer on a slow link keeps
  // going while bytes arrive; only a stalled one is given up (then retried by the caller).
  // keepalive: the request still goes out when the page is being hidden or closed (iPhone freezes it right after).
  // signal: lets the caller drop the request.
  // onSent(bytes): with it, the request goes through XMLHttpRequest, the only way a page can see how much of
  // a big upload is out (used for picture and clip pieces, to show real progress).
  return async function api(method, path, body, headers = {}, timeout = 15000, keepalive = false, onSent = null, signal = null) {
    if (onSent) return sendWatched(method, path, body, headers, timeout, onSent, signal);
    const controller = new AbortController();
    const drop = () => controller.abort();
    if (signal?.aborted) drop();
    signal?.addEventListener('abort', drop);
    let timer = setTimeout(() => controller.abort(), timeout);
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => controller.abort(), timeout); };
    try {
      const response = await fetch(API + path, {
        method,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: 'Bearer ' + token,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
        keepalive,
      });
      if (response.status === 304 || response.status === 204) return { status: response.status, headers: response.headers, data: null };
      alive();
      let text = '';
      if (response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        for (let part; !(part = await reader.read()).done;) { alive(); text += decoder.decode(part.value, { stream: true }); }
        text += decoder.decode();
      } else text = await response.text();
      let data = null;
      try { data = JSON.parse(text); } catch {}
      if (!response.ok) {
        const error = new Error(data?.message || 'HTTP ' + response.status);
        error.status = response.status;
        // Rate limited: how long GitHub asks us to wait (Retry-After, or until the quota resets), in ms.
        if (response.status === 403 || response.status === 429) {
          const after = Number(response.headers.get('retry-after'));
          const reset = Number(response.headers.get('x-ratelimit-reset'));
          if (after > 0) error.retryAfter = after * 1000;
          else if (response.headers.get('x-ratelimit-remaining') === '0' && reset > 0) error.retryAfter = Math.max(1000, reset * 1000 - Date.now());
          else if (/rate limit/i.test(error.message)) error.retryAfter = 60_000; // secondary limit without a hint: GitHub says wait a minute
        }
        throw error;
      }
      return { status: response.status, headers: response.headers, data };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', drop);
    }
  };

  function sendWatched(method, path, body, headers, timeout, onSent, signal) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      if (signal?.aborted) { const error = new Error('dropped'); error.name = 'AbortError'; return reject(error); }
      signal?.addEventListener('abort', () => xhr.abort(), { once: true });
      xhr.open(method, API + path);
      const all = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json', ...headers };
      for (const [name, value] of Object.entries(all)) xhr.setRequestHeader(name, value);
      // Same rule as fetch above: only a request that stops moving is given up.
      let timer = 0;
      const alive = () => { clearTimeout(timer); timer = setTimeout(() => xhr.abort(), timeout); };
      xhr.upload.onprogress = event => { alive(); onSent(event.loaded); };
      xhr.onprogress = alive;
      const fail = message => { clearTimeout(timer); const error = new Error(message); error.name = 'AbortError'; reject(error); };
      xhr.onabort = () => fail('timeout');
      xhr.onerror = () => fail('network');
      xhr.onload = () => {
        clearTimeout(timer);
        const responseHeaders = new Headers();
        for (const line of xhr.getAllResponseHeaders().trim().split(/[\r\n]+/)) {
          const at = line.indexOf(':');
          if (at > 0) try { responseHeaders.append(line.slice(0, at).trim(), line.slice(at + 1).trim()); } catch {}
        }
        let data = null;
        try { data = JSON.parse(xhr.responseText); } catch {}
        if (xhr.status >= 200 && xhr.status < 300) return resolve({ status: xhr.status, headers: responseHeaders, data });
        const error = new Error(data?.message || 'HTTP ' + xhr.status);
        error.status = xhr.status;
        if (xhr.status === 403 || xhr.status === 429) {
          const after = Number(responseHeaders.get('retry-after'));
          const reset = Number(responseHeaders.get('x-ratelimit-reset'));
          if (after > 0) error.retryAfter = after * 1000;
          else if (responseHeaders.get('x-ratelimit-remaining') === '0' && reset > 0) error.retryAfter = Math.max(1000, reset * 1000 - Date.now());
          else if (/rate limit/i.test(error.message)) error.retryAfter = 60_000;
        }
        reject(error);
      };
      alive();
      xhr.send(JSON.stringify(body));
    });
  }
}

export async function importKey(encoded) {
  return crypto.subtle.importKey('raw', fromBase64Url(encoded), 'AES-GCM', false, ['encrypt', 'decrypt']);
}

const aad = label => encoder.encode(label);

// AES-GCM over raw bytes; output is base64(iv || ciphertext).
export async function encryptBytes(key, label, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad(label) }, key, bytes));
  const out = new Uint8Array(iv.length + sealed.length);
  out.set(iv);
  out.set(sealed, iv.length);
  return toBase64(out);
}

export async function decryptBytes(key, label, cipher) {
  const bytes = fromBase64(cipher);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: aad(label) }, key, bytes.slice(12)));
}

export const encryptJson = (key, label, value) => encryptBytes(key, label, encoder.encode(JSON.stringify(value)));
export const decryptJson = async (key, label, cipher) => JSON.parse(decoder.decode(await decryptBytes(key, label, cipher)));

// Message payload (meta.k === 'j'): [4-byte header length][header JSON][optional binary, e.g. an image].
export function packPayload(header, data = new Uint8Array(0)) {
  const json = encoder.encode(JSON.stringify(header));
  const out = new Uint8Array(4 + json.length + data.length);
  new DataView(out.buffer).setUint32(0, json.length);
  out.set(json, 4);
  out.set(data, 4 + json.length);
  return out;
}

export function unpackPayload(bytes) {
  const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
  return { header: JSON.parse(decoder.decode(bytes.subarray(4, 4 + length))), data: bytes.subarray(4 + length) };
}

// GitHub caps a comment at 65536 characters; long ciphertexts are split across comments.
export const CHUNK_CHARS = 60000;

// Shared settings (nicknames) live encrypted in the issue body after this marker.
export const CONFIG_MARK = 'pc1cfg ';

// Comment body: "pc1 {json meta}\n<ciphertext>". The meta stays readable so the
// cleanup workflow can tell when a message expires without the key.
export function formatBody(meta, cipher) {
  return PREFIX + JSON.stringify(meta) + '\n' + cipher;
}

export function parseBody(body) {
  if (typeof body !== 'string' || !body.startsWith(PREFIX)) return null;
  const newline = body.indexOf('\n');
  if (newline < 0) return null;
  try {
    const meta = JSON.parse(body.slice(PREFIX.length, newline));
    if (meta.f !== 'a' && meta.f !== 'b') return null;
    return { meta, cipher: body.slice(newline + 1).trim() };
  } catch {
    return null;
  }
}

// When a comment disappears, in server time (ms). meta.r is the read time in ms.
export function expiresAt(comment, meta) {
  if (meta.r) return meta.r + READ_TTL;
  return Date.parse(comment.created_at) + UNREAD_TTL;
}

// ---------- device cache (IndexedDB key-value) ----------

let dbPromise;
function db() {
  if (dbPromise) return dbPromise;
  const opening = dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open('notes', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('kv');
    request.onsuccess = () => {
      // iPhone drops the connection of an app left in the background: open a new one next time.
      request.result.onclose = () => { if (dbPromise === opening) dbPromise = null; };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
  return opening;
}

// Done only once the phone has really kept it (the transaction completed), not when the request was accepted.
const runKv = (database, mode, action) => new Promise((resolve, reject) => {
  const transaction = database.transaction('kv', mode);
  const request = action(transaction.objectStore('kv'));
  transaction.oncomplete = () => resolve(request.result);
  transaction.onabort = transaction.onerror = () => reject(transaction.error || request.error || new Error('storage'));
});

async function kv(mode, action) {
  const opening = db();
  try {
    return await runKv(await opening, mode, action);
  } catch (error) {
    if (error?.name === 'QuotaExceededError') throw error; // full: a new connection won't help
    // A dead connection fails everything until the page is reloaded: once more on a fresh one.
    if (dbPromise === opening) dbPromise = null;
    opening.then(old => old.close(), () => {});
    return runKv(await db(), mode, action);
  }
}

export const cacheGet = key => kv('readonly', store => store.get(key));
export const cacheSet = (key, value) => kv('readwrite', store => store.put(value, key));
export const cacheDelete = key => kv('readwrite', store => store.delete(key));
