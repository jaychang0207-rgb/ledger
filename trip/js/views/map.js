// 地圖: Leaflet + OpenStreetMap with every saved place, the day's route numbered 1, 2, 3,
// "my location" with the nearest places, and setting a place's position by tapping the map.
// Real navigation is handed to Google Maps. The list under the map works without the map.
import { days, itemsOn, arr, placeQuery, lodgingFor, readOnly, st, put } from '../store.js';
import { esc, dayLabel, md, mapDir, mapSearch, safeUrl, distM, distText, toast } from '../util.js';
import { icon, KICON } from '../sprites.js';
import { ui } from '../state.js';

export const KCOLOR = { 景點: '#ffd54a', 餐廳: '#ff6b8a', 購物: '#c58cff', 住宿: '#72e38f', 交通: '#4a8cff', 活動: '#ff9f43', 休息: '#5ee0e0', 其他: '#f2f2f2' };
const KFILTER = ['全部', '景點', '餐廳', '購物', '住宿', '交通'];
const JAPAN = [36.3, 137.0];
const has = (p) => p && Number.isFinite(+p.lat) && Number.isFinite(+p.lng) && p.lat !== '' && p.lng !== '';

let map = null, layer = null, meLayer = null, loading = null, lastFit = '', myPos = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  if (!loading) loading = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/leaflet/leaflet.js'; s.onload = res; s.onerror = () => { loading = null; rej(new Error('leaflet')); }; document.head.append(s); });
  return loading;
}

// ---------- what goes on the map ----------
const fromEvent = (e, n) => ({ key: 'e' + e.id, kind: e.kind, t: e.title, ja: e.nameJa, sub: [e.date ? md(e.date) : '想去清單', e.time].filter(Boolean).join(' '), lat: e.lat, lng: e.lng, q: placeQuery(e), url: e.mapUrl, item: e.id, n, idea: !e.date, col: 'events', id: e.id });
const fromHotel = (c) => ({ key: 'h' + c.id, kind: '住宿', t: c.title, ja: c.nameJa, sub: `${c.checkIn ? md(c.checkIn) : ''}～${c.checkOut ? md(c.checkOut) : ''}`, lat: c.lat, lng: c.lng, q: c.addressJa || c.nameJa || '', url: c.mapUrl, cs: c.id, col: 'cards', id: c.id });
const stations = (c) => [
  { key: 's' + c.id + 'f', kind: '交通', t: `${c.fromStation}站`, ja: c.fromJa, sub: `${md(c.date)} ${c.departTime || ''} 出發・${c.line || ''}`, lat: c.fromLat, lng: c.fromLng, q: c.fromJa || c.fromStation, cs: c.id },
  { key: 's' + c.id + 't', kind: '交通', t: `${c.toStation}站`, ja: c.toJa, sub: `${md(c.date)} ${c.arriveTime || ''} 抵達・${c.line || ''}`, lat: c.toLat, lng: c.toLng, q: c.toJa || c.toStation, cs: c.id },
];

/** Places for the current filter: the day's items in order (numbered), its stations and hotels; or everything. */
function places() {
  const one = ui.mapF !== 'all'; const d = days()[ui.cur]; let list = [];
  if (one && d) {
    let n = 0; itemsOn(d.date).filter((e) => e.status !== 'cancelled' && (placeQuery(e) || has(e))).forEach((e) => { list.push(fromEvent(e, ++n)); });
    arr('cards').filter((c) => c.sec === 'train' && c.date === d.date).forEach((c) => list.push(...stations(c)));
    arr('cards').filter((c) => c.sec === 'hotel' && (c.checkOut === d.date || (lodgingFor(d.date) || {}).id === c.id)).forEach((c) => list.push(fromHotel(c)));
  } else {
    arr('events').filter((e) => e.status !== 'cancelled' && (placeQuery(e) || has(e))).forEach((e) => list.push(fromEvent(e)));
    arr('cards').filter((c) => c.sec === 'hotel').forEach((c) => list.push(fromHotel(c)));
    const seen = new Set(); arr('cards').filter((c) => c.sec === 'train').forEach((c) => stations(c).forEach((s) => { const k = s.q; if (!seen.has(k)) { seen.add(k); list.push(s); } }));
  }
  if (ui.mapK && ui.mapK !== '全部') list = list.filter((p) => (ui.mapK === '景點' ? ['景點', '活動', '休息', '其他'].includes(p.kind) : p.kind === ui.mapK));
  return list;
}

// ---------- page ----------
const navQ = (p) => p.q || (has(p) ? `${p.lat},${p.lng}` : '');
function cardHtml(p) {
  const q = navQ(p);
  return `<div class="mc-h">${icon(p.kind === '交通' ? 'train' : KICON[p.kind] || 'mark', 'ic-lg')}<div>${p.n ? `<span class="num px">${p.n}</span>` : ''}<b>${esc(p.t)}</b>${p.ja ? `<span class="ja" lang="ja">${esc(p.ja)}</span>` : ''}<span class="pl">${esc(p.sub || '')}</span></div><button type="button" class="x" data-mapclose aria-label="關閉">×</button></div>
  <div class="row">${q ? `<a class="btn pri sm" href="${esc(mapDir(q))}" target="_blank" rel="noopener">導航</a><a class="btn sm" href="${esc(mapDir(q, 'walking'))}" target="_blank" rel="noopener">步行</a><a class="btn sm" href="${esc(safeUrl(p.url) || mapSearch(q))}" target="_blank" rel="noopener">看位置</a>` : ''}${p.q ? `<button class="btn sm" type="button" data-copytext="${esc(p.q)}">複製地址</button>` : ''}${p.item ? `<button class="btn sm" type="button" data-item="${esc(p.item)}">詳細</button>` : ''}${p.cs ? `<button class="btn sm" type="button" data-cs="${esc(p.cs)}">詳細</button>` : ''}</div>`;
}
function listHtml(list) {
  const ro = readOnly();
  const rows = list.map((p) => `<li>${p.n ? `<span class="num px">${p.n}</span>` : `<span class="dot" style="--c:${KCOLOR[p.kind] || '#fff'}"></span>`}<div><button type="button" class="linkish" data-mapgo="${esc(p.key)}"><b>${esc(p.t)}</b></button><span class="pl">${esc(p.sub || '')}${has(p) ? '' : '・還沒有地圖位置'}</span>${!has(p) && !ro && p.col ? `<button type="button" class="linkbtn" data-pick="${p.col}:${esc(p.id)}">在地圖上點選位置</button>` : ''}</div></li>`).join('');
  return `<ul class="win places mlist">${rows || '<li class="empty">這裡沒有地點</li>'}</ul>`;
}
function nearHtml(all) {
  if (!myPos) return '';
  const near = all.filter(has).map((p) => ({ p, d: distM(myPos, { lat: +p.lat, lng: +p.lng }) })).sort((a, b) => a.d - b.d).slice(0, 5);
  return `<h3>離我最近 <small>直線距離</small></h3><ul class="win places mlist">${near.map(({ p, d }) => `<li><span class="dot" style="--c:${KCOLOR[p.kind] || '#fff'}"></span><div><button type="button" class="linkish" data-mapgo="${esc(p.key)}"><b>${esc(p.t)}</b></button><span class="pl">${distText(d)}</span></div><a class="btn sm" href="${esc(mapDir(navQ(p), 'walking'))}" target="_blank" rel="noopener">走過去</a></li>`).join('') || '<li class="empty">附近沒有存過的地點</li>'}</ul>`;
}

let shown = [];
export function renderMap() {
  const el = document.getElementById('v-map'); const ds = days(); const one = ui.mapF !== 'all'; const d = ds[ui.cur];
  if (!document.getElementById('lmap')) el.innerHTML = '<h2>地圖<small>點圖釘看地點，導航會開 Google Maps</small></h2><div id="mapCtl"></div><div class="mapbox"><div id="lmap" role="application" aria-label="地圖"></div><div id="mapCard" class="win mapcard" hidden></div></div><div id="mapBelow"></div>';
  const pick = ui.pick && st[ui.pick.col]?.[ui.pick.id];
  document.getElementById('mapCtl').innerHTML = `<div class="seg"><button type="button" data-mapf="day" class="${one ? 'on' : ''}">${d ? `第 ${ui.cur + 1} 關 ${md(d.date)}` : '這一天'}</button><button type="button" data-mapf="all" class="${one ? '' : 'on'}">全部地點</button>${one ? `<button type="button" data-go="${ui.cur - 1}" ${ui.cur > 0 ? '' : 'disabled'} aria-label="前一天">◀</button><button type="button" data-go="${ui.cur + 1}" ${ui.cur < ds.length - 1 ? '' : 'disabled'} aria-label="後一天">▶</button>` : ''}</div>
    <div class="chips kf">${KFILTER.map((k) => `<button type="button" class="chip ${(ui.mapK || '全部') === k ? 'on' : ''}" data-mapk="${k}" style="--c:${KCOLOR[k] || '#fff'}">${k}</button>`).join('')}<button type="button" class="chip me" data-locate>◎ 我的位置</button></div>
    ${pick ? `<p class="pickbar">點一下地圖，設定「${esc(pick.title)}」的位置<button type="button" class="btn sm" data-pickcancel>取消</button></p>` : ''}`;
  shown = places();
  const all = ui.mapF === 'all' ? shown : (() => { const keep = ui.mapF; ui.mapF = 'all'; const a = places(); ui.mapF = keep; return a; })();
  const missing = shown.filter((p) => !has(p)).length;
  document.getElementById('mapBelow').innerHTML = nearHtml(all) + `<h3>${one && d ? `第 ${ui.cur + 1} 關的地點 <small>${dayLabel(d.date)} ${esc(d.city || '')}</small>` : `全部地點 <small>${shown.length} 個</small>`}</h3>${listHtml(shown)}`
    + `<p class="note">${missing ? `有 ${missing} 個地點還沒有地圖位置，仍然可以按「導航」。` : ''}${readOnly() ? '' : '在地圖上長按可以新增地點；在行程裡貼上 Google Maps 連結（含座標的長網址）也會自動標上。'}圖釘位置是大概位置，導航以地點名稱和地址為準。</p>`;
  loadLeaflet().then(draw).catch(() => { const m = document.getElementById('lmap'); if (m) m.innerHTML = '<p class="empty">地圖載入失敗（可能沒有網路），下面的地點清單照常可以導航。</p>'; });
}

function pin(p) {
  const c = KCOLOR[p.kind] || '#fff';
  return L.divIcon({ className: '', html: `<div class="mpin ${p.idea ? 'idea' : ''}" style="--c:${c}"><span>${p.n || '●'}</span></div>`, iconSize: [26, 26], iconAnchor: [13, 26] });
}
function draw() {
  const box = document.getElementById('lmap'); if (!box) return;
  if (!map || map.getContainer() !== box) {
    map = L.map(box, { zoomControl: true, attributionControl: false }).setView(JAPAN, 7);
    L.control.attribution({ position: 'bottomleft', prefix: '<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>' }).addTo(map);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map);
    layer = L.layerGroup().addTo(map); meLayer = L.layerGroup().addTo(map); lastFit = '';
    map.on('click', onMapClick);
    map.on('contextmenu', onLongPress);
  }
  map.invalidateSize();
  layer.clearLayers();
  const pts = shown.filter(has);
  pts.forEach((p) => L.marker([+p.lat, +p.lng], { icon: pin(p), title: p.t, keyboard: true }).on('click', () => openCard(p)).addTo(layer));
  const route = pts.filter((p) => p.n).sort((a, b) => a.n - b.n);
  if (ui.mapF !== 'all' && route.length > 1) L.polyline(route.map((p) => [+p.lat, +p.lng]), { color: '#ffd54a', weight: 4, dashArray: '8 8', opacity: 0.9 }).addTo(layer);
  const fitKey = `${ui.mapF}|${ui.cur}|${ui.mapK}`;
  if (fitKey !== lastFit) {
    lastFit = fitKey; document.getElementById('mapCard').hidden = true;
    if (pts.length > 1) map.fitBounds(L.latLngBounds(pts.map((p) => [+p.lat, +p.lng])), { padding: [36, 36], maxZoom: 15 });
    else if (pts.length === 1) map.setView([+pts[0].lat, +pts[0].lng], 14);
    else map.setView(JAPAN, 7);
  }
}
function openCard(p) { const c = document.getElementById('mapCard'); c.innerHTML = cardHtml(p); c.hidden = false; }

function onMapClick(ev) {
  if (!ui.pick) return;
  const { col, id } = ui.pick; const o = st[col]?.[id]; ui.pick = null;
  if (!o) return;
  put(col, { ...o, lat: +ev.latlng.lat.toFixed(6), lng: +ev.latlng.lng.toFixed(6) });
  toast(`已設定「${o.title}」的位置`);
}
let onNewAt = null;
/** main.js gives the "new item at this point" action (forms live there). */
export const setNewAt = (fn) => { onNewAt = fn; };
function onLongPress(ev) { if (readOnly() || ui.pick || !onNewAt) return; onNewAt(+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)); }

/** Centre the map on one listed place and open its card. */
export function focusPlace(key) {
  const p = shown.find((x) => x.key === key) || null;
  if (!p) return; if (map && has(p)) { map.setView([+p.lat, +p.lng], Math.max(map.getZoom(), 15)); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  openCard(p);
}
export function closeMapCard() { const c = document.getElementById('mapCard'); if (c) c.hidden = true; }
export function locate(done) {
  if (!navigator.geolocation) { toast('這支手機不支援定位'); return; }
  toast('定位中…');
  navigator.geolocation.getCurrentPosition((pos) => {
    myPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    if (map) { meLayer.clearLayers(); L.circleMarker([myPos.lat, myPos.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#4a8cff', fillOpacity: 1 }).addTo(meLayer); map.setView([myPos.lat, myPos.lng], 15); }
    done && done();
  }, () => toast('沒辦法取得位置，請允許定位權限'), { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
}
