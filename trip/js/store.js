// Data layer.
// base  = the shared itinerary from data/trip.json (same for the whole family, maintained on GitHub)
// loc   = this phone's own data in IndexedDB: edits/deletions layered over base, expenses, ticks, prefs
// st    = what the app shows: base with loc applied
import { addDays, diffDays, parseDate, ymd, uid } from './util.js';
import { open as openSecret, canCrypt, isSecretField } from './secret.js';

const DB_NAME = 'trip2027', STORE = 'kv', KEY = 'loc';
const OLD_LS = 'trip2027-v1';
/** Kept only on this phone (not layered over the shared file). */
const LOCAL = ['expenses', 'cash'];
export const COLS = ['events', 'cards', 'checks', 'members', 'days', 'phrases'];

const emptyLoc = () => ({
  v: 2, edits: Object.fromEntries(COLS.map((c) => [c, {}])), del: Object.fromEntries(COLS.map((c) => [c, []])),
  expenses: {}, cash: {}, files: {}, cleared: {}, trip: {}, prefs: { font: 'm', elder: false, me: '' }, lastBackup: null, seenRev: 0,
});

export let base = { rev: 0, trip: { name: '日本家族大冒險', startDate: '2027-01-25', endDate: '2027-02-02', cities: [], defaultRate: 0.21 }, members: [], days: [], events: [], cards: [], checks: [] };
export let loc = emptyLoc();
export const st = { trip: {}, days: [], events: {}, cards: {}, checks: {}, members: {}, expenses: {}, cash: {} };
const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
const emit = () => listeners.forEach((fn) => fn());

// ---------- IndexedDB (falls back to localStorage) ----------
let dbp = null;
function idb() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no idb'));
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function idbGet(k) { const db = await idb(); return new Promise((res, rej) => { const q = db.transaction(STORE).objectStore(STORE).get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function idbSet(k, v) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); }

async function idbDel(k) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).delete(k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); }
/** Raw key/value access for files kept only on this phone (文件夾). */
export const blobStore = { get: idbGet, set: idbSet, del: idbDel };
/** Tell the rest of the app that this phone's data changed (after saving it). */
export function touch() { save(); emit(); }

export let storageKind = 'IndexedDB';
let saveTimer = null;
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const snap = JSON.parse(JSON.stringify(loc));
    try { await idbSet(KEY, snap); storageKind = 'IndexedDB'; }
    catch { try { localStorage.setItem(OLD_LS + '-fallback', JSON.stringify(snap)); storageKind = 'localStorage'; } catch { /* nothing more we can do */ } }
  }, 150);
}

// ---------- migration of data saved by earlier versions ----------
const START_V1 = '2027-01-25';
export function migrate(o) {
  if (!o || !o.edits) return emptyLoc();
  const n = { ...emptyLoc(), ...o };
  n.edits = { ...emptyLoc().edits, ...o.edits }; n.del = { ...emptyLoc().del, ...o.del };
  n.prefs = { ...emptyLoc().prefs, ...(o.prefs || {}) };
  if ((o.v || 1) < 2) {
    // v1 kept days as an index from 1/25 and members as a list of names.
    for (const e of Object.values(n.edits.events)) if (e.date == null && e.day != null) { e.date = addDays(START_V1, +e.day); delete e.day; }
    const names = (o.meta && o.meta.members) || null;
    if (names) names.forEach((nm, i) => { n.edits.members['m' + (i + 1)] = { id: 'm' + (i + 1), name: nm, color: ['#4a8cff', '#ff6b8a', '#ffd54a', '#72e38f', '#c58cff', '#ff9f43'][i % 6], role: 'editor' }; });
    if (o.meta && o.meta.rate) n.trip.defaultRate = +o.meta.rate;
    for (const x of Object.values(n.expenses)) {
      if (x.date == null && x.day != null) { x.date = addDays(START_V1, +x.day); delete x.day; }
      if (!x.payerId && x.payer && names) { const i = names.indexOf(x.payer); if (i >= 0) x.payerId = 'm' + (i + 1); }
      if (!x.payerId && x.payer) x.payerId = { 爸爸: 'm1', 媽媽: 'm2', 我: 'm3', 妹妹: 'm4' }[x.payer] || '';
    }
    delete n.meta; n.v = 2;
  }
  return n;
}

// ---------- 家庭密語 (see secret.js) ----------
const PASS_KEY = 'pass', PASS_LS = 'trip2027-pass';
let pass = '';
/** state: none (file has no encrypted part) · locked (no passphrase yet) · open · wrong · unsupported */
export const secret = { data: null, state: 'none', n: 0 };
async function savePass(p) { pass = p; try { await idbSet(PASS_KEY, p); } catch { try { if (p) localStorage.setItem(PASS_LS, p); else localStorage.removeItem(PASS_LS); } catch { /* ignore */ } } }
export const hasPass = () => !!pass;
export const getPass = () => pass;
/** Try a passphrase (or the saved one) on the encrypted part of the shared file. */
export async function unlock(p = pass) {
  if (!base.secret) { secret.state = 'none'; secret.data = null; if (p && p !== pass) await savePass(p); build(); emit(); return true; }
  if (!canCrypt()) { secret.state = 'unsupported'; return false; }
  if (!p) { secret.state = 'locked'; return false; }
  try {
    secret.data = await openSecret(base.secret, p); secret.state = 'open';
    secret.n = Object.values(secret.data).reduce((s, c) => s + Object.values(c).reduce((t, f) => t + Object.keys(f).length, 0), 0);
    if (p !== pass) await savePass(p);
    build(); emit(); return true;
  } catch { secret.data = null; secret.state = p === pass ? 'wrong' : secret.state; build(); emit(); return false; }
}
export async function forgetPass() { await savePass(''); try { await idbSet(PASS_KEY, ''); } catch { /* ignore */ } secret.data = null; secret.state = base.secret ? 'locked' : 'none'; build(); emit(); }

export async function loadLocal() {
  let o = null;
  try { o = await idbGet(KEY); } catch { storageKind = 'localStorage'; }
  if (!o) { try { o = JSON.parse(localStorage.getItem(OLD_LS + '-fallback') || localStorage.getItem(OLD_LS) || 'null'); } catch { o = null; } }
  loc = migrate(o);
  try { pass = (await idbGet(PASS_KEY)) || ''; } catch { pass = localStorage.getItem(PASS_LS) || ''; }
  build(); save();
}

export async function loadBase() {
  const r = await fetch('data/trip.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('base ' + r.status);
  base = await r.json();
  const hadEdits = Object.keys(loc.edits.events).length || loc.del.events.length;
  const isNewer = loc.seenRev && base.rev > loc.seenRev && hadEdits;
  loc.seenRev = base.rev; save();
  await unlock();
  build(); emit();
  return isNewer;
}

// ---------- merged view ----------
export function build() {
  for (const c of COLS) {
    const o = {}; const gone = new Set(loc.del[c] || []);
    const sec = (secret.data && secret.data[c]) || {};
    (base[c] || []).forEach((x) => { if (!gone.has(x.id)) o[x.id] = { ...x, ...(sec[x.id] || {}) }; });
    Object.values(loc.edits[c] || {}).forEach((x) => {
      if (gone.has(x.id)) return;
      const m = { ...(o[x.id] || {}), ...x };
      // An older local copy without a secret field should not hide the shared (decrypted) value.
      Object.entries(sec[x.id] || {}).forEach(([k, v]) => { if ((m[k] === '' || m[k] == null) && isSecretField(c, k)) m[k] = v; });
      o[x.id] = m;
    });
    st[c] = o;
  }
  st.expenses = loc.expenses; st.cash = loc.cash || (loc.cash = {});
  st.trip = { ...base.trip, ...loc.trip };
  // Days: one per date from start to end; titles/cities from base or this phone's edits.
  const n = Math.max(1, diffDays(st.trip.startDate, st.trip.endDate) + 1);
  const byDate = {}; Object.values(st.days).forEach((d) => { byDate[d.date] = d; });
  st.dayList = Array.from({ length: Math.min(n, 60) }, (_, i) => { const date = addDays(st.trip.startDate, i); return { title: '', city: '', note: '', ...(byDate[date] || {}), id: (byDate[date] || {}).id || 'd' + date, date, i }; });
}

export const arr = (c) => Object.values(st[c]);
export const members = () => arr('members').sort((a, b) => String(a.id).localeCompare(String(b.id), 'en', { numeric: true }));
export const member = (id) => st.members[id] || null;
export const me = () => member(loc.prefs.me);
export const readOnly = () => loc.prefs.elder || (me() && me().role === 'viewer');
export const rate = () => +st.trip.defaultRate || 0;

export function put(col, o) {
  if (!o.id) o.id = uid();
  if (LOCAL.includes(col)) (loc[col] = loc[col] || {})[o.id] = o; else loc.edits[col][o.id] = o;
  save(); build(); emit(); return o;
}
/** Save several items with one redraw. */
export function putMany(col, list) { list.forEach((o) => { if (!o.id) o.id = uid(); if (LOCAL.includes(col)) (loc[col] = loc[col] || {})[o.id] = o; else loc.edits[col][o.id] = o; }); save(); build(); emit(); }
export function del(col, id) {
  if (LOCAL.includes(col)) delete loc[col][id];
  else { delete loc.edits[col][id]; if ((base[col] || []).some((x) => x.id === id) && !loc.del[col].includes(id)) loc.del[col].push(id); }
  delete loc.cleared[id];
  save(); build(); emit();
}
export function setTrip(t) { loc.trip = { ...loc.trip, ...t }; save(); build(); emit(); }
export function setPrefs(p) { loc.prefs = { ...loc.prefs, ...p }; save(); build(); emit(); }
export function toggleCleared(id) { if (loc.cleared[id]) delete loc.cleared[id]; else loc.cleared[id] = true; save(); emit(); return !!loc.cleared[id]; }

export function resetToBase() {
  for (const c of ['events', 'cards', 'days']) { loc.edits[c] = {}; loc.del[c] = []; }
  loc.trip = {}; save(); build(); emit();
}
export function changeCount() {
  return ['events', 'cards', 'days'].reduce((s, c) => s + Object.keys(loc.edits[c]).length + loc.del[c].length, 0);
}

// ---------- backup ----------
/** The whole of this phone's data, files of the 文件夾 included (as data: URLs). */
export async function backupJson() {
  const blobs = {};
  for (const fs of Object.values(loc.files || {})) for (const f of fs) { try { const b = await idbGet('file:' + f.id); if (b) blobs[f.id] = await toDataUrl(b); } catch { /* skip a file we cannot read */ } }
  return JSON.stringify({ app: 'trip2027', version: 3, exportedAt: new Date().toISOString(), data: loc, blobs }, null, 1);
}
const toDataUrl = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
export async function restoreJson(text) {
  const j = JSON.parse(text);
  if (j.app !== 'trip2027' || !j.data || !j.data.edits) throw new Error('not a backup');
  const d = migrate(j.data);
  for (const c of COLS) { Object.assign(loc.edits[c], d.edits[c] || {}); loc.del[c] = [...new Set([...loc.del[c], ...(d.del[c] || [])])]; }
  Object.assign(loc.expenses, d.expenses || {}); loc.cash = { ...(loc.cash || {}), ...(d.cash || {}) }; loc.cleared = { ...loc.cleared, ...d.cleared };
  loc.trip = { ...d.trip, ...loc.trip };
  for (const [cid, fs] of Object.entries(d.files || {})) { const have = new Set((loc.files[cid] || []).map((f) => f.id)); loc.files[cid] = [...(loc.files[cid] || []), ...fs.filter((f) => !have.has(f.id))]; }
  for (const [fid, url] of Object.entries(j.blobs || {})) { try { await idbSet('file:' + fid, await (await fetch(url)).blob()); } catch { /* keep going */ } }
  save(); build(); emit();
}
/** 翻譯紀錄: newest first, at most 50, only on this phone. */
export function addTrHist(t, dir) { loc.trHist = [{ t, dir, at: Date.now() }, ...(loc.trHist || []).filter((h) => h.t !== t)].slice(0, 50); save(); emit(); }
export function toggleFav(id) { const f = new Set(loc.prefs.fav || []); if (f.has(id)) f.delete(id); else f.add(id); setPrefs({ fav: [...f] }); return f.has(id); }
export function markBackup() { loc.lastBackup = new Date().toISOString(); save(); }

// ---------- day helpers ----------
export const days = () => st.dayList || [];
export const dayIndex = (date) => days().findIndex((d) => d.date === date);
export function todayIndex() { return diffDays(st.trip.startDate, ymd()); }
/** The day the app should focus on: today during the trip, day 1 before it, the last day after. */
export function focusIndex() { const k = todayIndex(); const n = days().length; return k < 0 ? 0 : k >= n ? n - 1 : k; }
export const itemsOn = (date) => (date ? arr('events').filter((e) => e.date === date).sort(byTime) : []);
export function byTime(a, b) {
  if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
  return (a.seq ?? 1e15) - (b.seq ?? 1e15);
}
export function lodgingFor(date) {
  return arr('cards').find((c) => c.sec === 'hotel' && c.checkIn && c.checkOut && date >= c.checkIn && date < c.checkOut) || null;
}
export const tripDate = (s) => parseDate(s);

// ---------- itinerary helpers (part 2) ----------
export const STATUS = { idea: '想去', confirmed: '已確定', booked: '已預約', done: '已完成', cancelled: '取消' };
export const PRIORITY = { must: '必去', optional: '有空再去' };
/** Items not yet put on a day (想去清單). */
export const ideas = () => arr('events').filter((e) => !e.date).sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
/** What to hand Google Maps for an item: Japanese address first, then place name, then title. */
export const placeQuery = (e) => (e && (e.addressJa || e.place || e.nameJa)) || '';
export const isDone = (e) => !!loc.cleared[e.id] || e.status === 'done';
const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
/** Warnings for one day: overlapping times, and visits on a listed closing day. */
export function dayWarnings(date) {
  const out = {}; const add = (id, w) => { (out[id] = out[id] || []).push(w); };
  const list = itemsOn(date).filter((e) => e.status !== 'cancelled' && e.time && !e.timeTbd);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j]; const ae = a.endTime ? toMin(a.endTime) : toMin(a.time) + 1, be = b.endTime ? toMin(b.endTime) : toMin(b.time) + 1;
    if (toMin(a.time) < be && toMin(b.time) < ae) { add(a.id, `和「${b.title}」時間重疊`); add(b.id, `和「${a.title}」時間重疊`); }
  }
  const wd = parseDate(date).getDay(); const zh = '日一二三四五六'[wd], jp = '日月火水木金土'[wd];
  itemsOn(date).forEach((e) => {
    const c = String(e.closedDays || ''); if (!c || e.status === 'cancelled') return;
    const re = new RegExp(`(週|周|星期|禮拜)${zh}|${jp}曜`);
    if (re.test(c)) add(e.id, `這天（星期${zh}）可能是公休日`);
  });
  return out;
}
/** Re-number seq so items keep the given order. */
export function reorder(list) { list.forEach((e, i) => { loc.edits.events[e.id] = { ...(loc.edits.events[e.id] || e), seq: i * 10 }; }); save(); build(); emit(); }
