// 地圖 (first version): every saved place, by day, with one-tap Google Maps navigation.
// The embedded map (Leaflet + OpenStreetMap) comes in the map part of the plan.
import { days, itemsOn, arr, placeQuery } from '../store.js';
import { safeUrl } from '../util.js';
import { esc, dayLabel, mapDir, mapSearch } from '../util.js';
import { icon, KICON } from '../sprites.js';
import { ui } from '../state.js';

const navBtns = (q, url) => `<div class="row"><a class="btn pri sm" href="${esc(mapDir(q))}" target="_blank" rel="noopener">導航</a><a class="btn sm" href="${esc(mapDir(q, 'walking'))}" target="_blank" rel="noopener">步行</a><a class="btn sm" href="${esc(safeUrl(url) || mapSearch(q))}" target="_blank" rel="noopener">看位置</a></div>`;

export function renderPlaces() {
  const ds = days(); const one = ui.mapF === 'day'; const list = one ? [ds[ui.cur]].filter(Boolean) : ds;
  const seg = `<div class="seg"><button type="button" data-mapf="day" class="${one ? 'on' : ''}">第 ${ui.cur + 1} 關（${ds[ui.cur] ? dayLabel(ds[ui.cur].date) : ''}）</button><button type="button" data-mapf="all" class="${one ? '' : 'on'}">全部地點</button></div>`;
  const body = list.map((d) => {
    const ps = itemsOn(d.date).filter((e) => placeQuery(e) && e.status !== 'cancelled');
    const rows = ps.map((e, i) => `<li><span class="num px">${i + 1}</span>${icon(KICON[e.kind] || 'mark', 'ic')}<div><b>${esc(e.title)}</b><span class="pl">${esc(e.place || e.nameJa || '')}${e.time ? `・${esc(e.time)}` : ''}</span>${navBtns(placeQuery(e), e.mapUrl)}</div></li>`).join('');
    return `<h3>第 ${d.i + 1} 關 <small>${dayLabel(d.date)} ${esc(d.city || '')}</small></h3><ul class="win places">${rows || '<li class="empty">這天沒有存地點</li>'}</ul>`;
  }).join('');
  const inns = arr('cards').filter((c) => c.sec === 'hotel');
  const innH = `<h3>住宿 <small>${inns.length} 間</small></h3><ul class="win places">${inns.map((c) => { const q = c.addressJa || c.nameJa || c.title; return `<li>${icon('bed', 'ic')}<div><b>${esc(c.title)}</b><span class="pl">${esc(c.nameJa || '（還沒填日文名稱）')}</span>${navBtns(q)}</div></li>`; }).join('') || '<li class="empty">還沒有住宿</li>'}</ul>`;
  document.getElementById('v-map').innerHTML = `<h2>地點一覽<small>依行程順序列出，點「導航」會開 Google Maps</small></h2>` + seg + body + (one ? '' : innH);
}
