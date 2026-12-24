/* share.js — a link that reopens a text tool with the same input and options.
   The state lives in the URL fragment (#s=...), which browsers never send to
   a server, so a shared link stays as private as the tool itself. */

export const MAX_LINK = 6000; // characters of fragment; longer links break in chats and mail

function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/* Returns the fragment ("s=...") or null when the state is too big to share. */
export function encodeState(input, options = {}) {
  const opts = {};
  for (const [k, v] of Object.entries(options || {})) {
    if (v === null || v === undefined) continue;
    if (['string', 'number', 'boolean'].includes(typeof v)) opts[k] = v;
  }
  const json = JSON.stringify({ v: 1, i: String(input ?? ''), o: opts });
  const frag = `s=${toBase64Url(new TextEncoder().encode(json))}`;
  return frag.length > MAX_LINK ? null : frag;
}

/* Reads a fragment such as "#s=..." (or "s=..."); returns null for anything
   that is not a well-formed state, so a bad link just opens the empty tool. */
export function decodeState(hash) {
  const raw = String(hash || '').replace(/^#/, '');
  const match = /(?:^|&)s=([A-Za-z0-9_-]+)/.exec(raw);
  if (!match || match[1].length > MAX_LINK) return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(match[1])));
    if (!data || data.v !== 1 || typeof data.i !== 'string') return null;
    const o = {};
    if (data.o && typeof data.o === 'object' && !Array.isArray(data.o)) {
      for (const [k, v] of Object.entries(data.o)) {
        if (/^[\w.-]{1,40}$/.test(k) && ['string', 'number', 'boolean'].includes(typeof v)) o[k] = v;
      }
    }
    return { input: data.i, options: o };
  } catch {
    return null;
  }
}
