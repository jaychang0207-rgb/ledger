// Data layer.
// base  = the shared itinerary from data/trip.json (same for the whole family, maintained on GitHub)
// loc   = this phone's own data in IndexedDB: edits/deletions layered over base, expenses, ticks, prefs
// st    = what the app shows: base with loc applied
import { addDays, diffDays, parseDate, ymd, uid } from './util.js';

const DB_NAME = 'trip2027', STORE = 'kv', KEY = 'loc';
const OLD_LS = 'trip2027-v1';
export const COLS = ['events', 'cards', 'checks', 'members', 'days'];

const emptyLoc = () => ({
  v: 2, edits: Object.fromEntries(COLS.map((c) => [c, {}])), del: Object.fromEntries(COLS.map((c) => [c, []])),
  expenses: {}, cleared: {}, trip: {}, prefs: { font: 'm', elder: false, me: '' }, lastBackup: null, seenRev: 0,
});

export let base = { rev: 0, trip: { name: '日本家族大冒險', startDate: '2027-01-25', endDate: '2027-02-02', cities: [], defaultRate: 0.21 }, members: [], days: [], events: [], cards: [], checks: [] };
export let loc = emptyLoc();
export const st = { trip: {}, days: [], events: {}, cards: {}, checks: {}, members: {}, expenses: {} };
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

export async function loadLocal() {
  let o = null;
  try { o = await idbGet(KEY); } catch { storageKind = 'localStorage'; }
  if (!o) { try { o = JSON.parse(localStorage.getItem(OLD_LS + '-fallback') || localStorage.getItem(OLD_LS) || 'null'); } catch { o = null; } }
  loc = migrate(o);
  build(); save();
}

export async function loadBase() {
  const r = await fetch('data/trip.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('base ' + r.status);
  base = await r.json();
  const hadEdits = Object.keys(loc.edits.events).length || loc.del.events.length;
  const isNewer = loc.seenRev && base.rev > loc.seenRev && hadEdits;
  loc.seenRev = base.rev; save(); build(); emit();
  return isNewer;
}

// ---------- merged view ----------
export function build() {
  for (const c of COLS) {
    const o = {}; const gone = new Set(loc.del[c] || []);
    (base[c] || []).forEach((x) => { if (!gone.has(x.id)) o[x.id] = { ...x }; });
    Object.values(loc.edits[c] || {}).forEach((x) => { if (!gone.has(x.id)) o[x.id] = { ...(o[x.id] || {}), ...x }; });
    st[c] = o;
  }
  st.expenses = loc.expenses;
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
  if (col === 'expenses') loc.expenses[o.id] = o; else loc.edits[col][o.id] = o;
  save(); build(); emit(); return o;
}
export function del(col, id) {
  if (col === 'expenses') delete loc.expenses[id];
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
export function backupJson() { return JSON.stringify({ app: 'trip2027', version: 2, exportedAt: new Date().toISOString(), data: loc }, null, 1); }
export function restoreJson(text) {
  const j = JSON.parse(text);
  if (j.app !== 'trip2027' || !j.data || !j.data.edits) throw new Error('not a backup');
  const d = migrate(j.data);
  for (const c of COLS) { Object.assign(loc.edits[c], d.edits[c] || {}); loc.del[c] = [...new Set([...loc.del[c], ...(d.del[c] || [])])]; }
  Object.assign(loc.expenses, d.expenses || {}); loc.cleared = { ...loc.cleared, ...d.cleared };
  loc.trip = { ...d.trip, ...loc.trip };
  save(); build(); emit();
}
export function markBackup() { loc.lastBackup = new Date().toISOString(); save(); }

// ---------- day helpers ----------
export const days = () => st.dayList || [];
export const dayIndex = (date) => days().findIndex((d) => d.date === date);
export function todayIndex() { return diffDays(st.trip.startDate, ymd()); }
/** The day the app should focus on: today during the trip, day 1 before it, the last day after. */
export function focusIndex() { const k = todayIndex(); const n = days().length; return k < 0 ? 0 : k >= n ? n - 1 : k; }
export const itemsOn = (date) => arr('events').filter((e) => e.date === date).sort(byTime);
export function byTime(a, b) {
  if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
  return (a.seq ?? 1e15) - (b.seq ?? 1e15);
}
export function lodgingFor(date) {
  return arr('cards').find((c) => c.sec === 'hotel' && c.checkIn && c.checkOut && date >= c.checkIn && date < c.checkOut) || null;
}
export const tripDate = (s) => parseDate(s);
