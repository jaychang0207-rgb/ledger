// 家庭密語: sensitive fields (booking codes, hotel addresses, phones) travel inside data/trip.json
// only as AES-GCM ciphertext. The key comes from the family passphrase (PBKDF2-SHA-256), which
// never leaves the phone. Nobody who opens the public file can read them.

/** Fields that are kept out of the public file and shared only encrypted. */
export const SECRET = {
  cards: ['bookingRef', 'nameJa', 'nameEn', 'addressJa', 'postal', 'mapUrl', 'phone', 'email', 'last4', 'emergencyPhone', 'lines', 'lat', 'lng'],
  members: ['phone', 'allergies', 'medications', 'bloodType', 'romanName'],
  events: ['bookingRef'],
};
export const isSecretField = (col, k) => (SECRET[col] || []).includes(k) || (col === 'cards' && k.startsWith('seat_'));

const ITER = 250000;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const canCrypt = () => !!(globalThis.crypto && crypto.subtle);

async function keyFrom(pass, salt) {
  const raw = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFC').trim()), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function seal(obj, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(pass, salt), enc.encode(JSON.stringify(obj)));
  return { v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}

/** Throws if the passphrase is wrong (AES-GCM authentication fails). */
export async function open(blob, pass) {
  if (!blob || blob.v !== 1) throw new Error('unknown format');
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, await keyFrom(pass, unb64(blob.salt)), unb64(blob.ct));
  return JSON.parse(dec.decode(pt));
}

/** Collect every filled-in secret field from the merged view, keyed by collection and id. */
export function collect(st) {
  const out = {}; let n = 0;
  for (const col of Object.keys(SECRET)) {
    for (const x of Object.values(st[col] || {})) {
      const f = {}; Object.keys(x).forEach((k) => { if (isSecretField(col, k) && x[k] !== '' && x[k] != null) f[k] = x[k]; });
      if (Object.keys(f).length) { (out[col] = out[col] || {})[x.id] = f; n += Object.keys(f).length; }
    }
  }
  return { data: out, n };
}
