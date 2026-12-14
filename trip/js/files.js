// 文件夾 files (tickets, QR codes, passport copies…): kept only on this phone, in IndexedDB,
// never in data/trip.json. A 4-digit PIN can hide the folder from someone borrowing the phone.
import { loc, blobStore, touch } from './store.js';
import { uid } from './util.js';

export const MAX_MB = 20;
export const fileList = (cardId) => (loc.files && loc.files[cardId]) || [];
export const isImage = (f) => /^image\//.test(f.type || '');
export const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');

/** Large photos are shrunk (QR codes stay sharp at 2000px); small images and PDFs are kept as they are. */
async function prepare(file) {
  if (!/^image\//.test(file.type) || file.size < 2.5e6 || /gif|svg/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file); const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.88));
    return b && b.size < file.size ? new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}

/** Adds files to a card. Returns how many were kept, and why the others were not. */
export async function addFiles(cardId, files) {
  let ok = 0; const bad = [];
  for (const raw of files) {
    if (!/^image\//.test(raw.type) && !isPdf(raw)) { bad.push(`${raw.name} 不是圖片或 PDF`); continue; }
    if (raw.size > MAX_MB * 1e6) { bad.push(`${raw.name} 超過 ${MAX_MB} MB`); continue; }
    const f = await prepare(raw); const id = uid();
    try { await blobStore.set('file:' + id, f); } catch { bad.push(`${raw.name} 存不進這支手機（空間不足或無痕模式）`); continue; }
    (loc.files[cardId] = loc.files[cardId] || []).push({ id, name: raw.name || '檔案', type: f.type || raw.type, size: f.size, at: Date.now() });
    ok++;
  }
  if (ok) { touch(); try { navigator.storage?.persist?.(); } catch { /* ask once, ignore the answer */ } }
  return { ok, bad };
}

export async function removeFile(cardId, fid) {
  loc.files[cardId] = fileList(cardId).filter((f) => f.id !== fid);
  if (!loc.files[cardId].length) delete loc.files[cardId];
  urls.delete(fid); try { await blobStore.del('file:' + fid); } catch { /* already gone */ }
  touch();
}
/** When a card is deleted its files go too. */
export async function removeAllFiles(cardId) { for (const f of fileList(cardId)) await removeFile(cardId, f.id); }

const urls = new Map();
/** An object URL for a stored file (cached while the app is open). */
export async function fileUrl(fid) {
  if (urls.has(fid)) return urls.get(fid);
  const b = await blobStore.get('file:' + fid); if (!b) return '';
  const u = URL.createObjectURL(b); urls.set(fid, u); return u;
}
/** Fills <img data-fthumb="fid"> placeholders after a render. */
export function hydrate(root = document) {
  root.querySelectorAll('img[data-fthumb]:not([src])').forEach(async (img) => { const u = await fileUrl(img.dataset.fthumb); if (u) img.src = u; else img.replaceWith(Object.assign(document.createElement('span'), { className: 'fmissing', textContent: '檔案不見了' })); });
}
export function usedMB() { let n = 0; Object.values(loc.files || {}).forEach((fs) => fs.forEach((f) => { n += f.size || 0; })); return n / 1e6; }
export function fileCount() { return Object.values(loc.files || {}).reduce((s, fs) => s + fs.length, 0); }

// ---------- PIN (防偷看, not encryption: the files sit in this phone's browser storage) ----------
const RELOCK_MS = 15 * 60 * 1000;
let openedAt = 0;
async function hash(pin) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('trip2027-pin:' + pin));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export const hasPin = () => !!loc.prefs.pin;
export const isLocked = () => hasPin() && Date.now() - openedAt > RELOCK_MS;
export async function tryPin(pin) { if ((await hash(pin)) !== loc.prefs.pin) return false; openedAt = Date.now(); return true; }
export async function setPin(pin) { loc.prefs.pin = pin ? await hash(pin) : ''; openedAt = pin ? Date.now() : 0; touch(); }
export function lockNow() { openedAt = 0; }
