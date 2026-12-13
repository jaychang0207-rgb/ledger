// 行程: timeline of one stage (day), a list of the whole trip, and the 想去清單 pool.
import { days, itemsOn, loc, readOnly, ideas, placeQuery, isDone, dayWarnings, STATUS, PRIORITY, members, member, st, arr } from '../store.js';
import { esc, dayLabel, md, mapSearch, mapDir, safeUrl, fmt } from '../util.js';
import { icon, KICON, memberSprite } from '../sprites.js';
import { ui } from '../state.js';
import { SECS } from '../forms.js';

const dirBetween = (a, b) => `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(placeQuery(a))}&destination=${encodeURIComponent(placeQuery(b))}&travelmode=transit`;
const who = (e) => { const ids = e.memberIds || []; if (!ids.length || ids.length >= members().length) return ''; return `<span class="who">${ids.map((id) => member(id)).filter(Boolean).map((m) => `<span class="av" title="${esc(m.name)}">${memberSprite(m, '', 'face')}</span>`).join('')}<small>${ids.map((id) => esc(member(id)?.name || '')).join('、')}</small></span>`; };
const chips = (e) => [e.status && e.status !== 'confirmed' ? `<span class="chip st-${esc(e.status)}">${STATUS[e.status] || ''}</span>` : '', e.priority === 'optional' ? '<span class="chip opt">有空再去</span>' : '', e.bookingRef ? '<span class="chip ref">有預約代號</span>' : '', e.cardId && st.cards[e.cardId] ? `<span class="chip ref">有${esc(SECS[st.cards[e.cardId].sec] || '')}資料</span>` : ''].join('');
const timeText = (e) => (e.timeTbd ? '未定' : e.time ? esc(e.time) + (e.endTime ? `<small>～${esc(e.endTime)}</small>` : '') : '<i>－</i>');

function questRow(e, warn, ro) {
  const done = isDone(e); const cancel = e.status === 'cancelled';
  return `<li class="${done ? 'cleared' : ''} ${cancel ? 'cancel' : ''}">${icon(KICON[e.kind] || 'mark', 'ic')}<div class="t">${timeText(e)}</div><div><button class="ev" type="button" data-item="${esc(e.id)}"><b><span class="tag k-${esc(e.kind)}">${esc(e.kind)}</span>${esc(e.title)}</b>${e.nameJa ? `<span class="ja sm" lang="ja">${esc(e.nameJa)}</span>` : ''}${e.place ? `<span class="pl">${esc(e.place)}</span>` : ''}${chips(e) ? `<span class="chips">${chips(e)}</span>` : ''}${who(e)}${e.note ? `<span class="nt">${esc(e.note)}</span>` : ''}${(warn || []).map((w) => `<span class="warn">⚠ ${esc(w)}</span>`).join('')}</button></div>${cancel ? '<span></span>' : `<button type="button" class="clr ${done ? 'on' : ''}" data-clr="${esc(e.id)}" aria-pressed="${done ? 'true' : 'false'}" aria-label="${done ? '取消完成' : '標記完成'}：${esc(e.title)}">${done ? '✓' : ''}</button>`}</li>`;
}

function timeline(ro) {
  const ds = days(); const d = ds[ui.cur]; if (!d) return '';
  const ev = itemsOn(d.date); const done = ev.filter(isDone).length; const warns = dayWarnings(d.date);
  const prev = ds[ui.cur - 1], next = ds[ui.cur + 1];
  const plate = `<div class="plate"><div class="nm"><b>第 ${ui.cur + 1} 關｜${dayLabel(d.date)}</b><span>${esc([d.city, d.title].filter(Boolean).join('・')) || '（還沒有標題）'}</span>${d.note ? `<span class="dnote">${esc(d.note)}</span>` : ''}</div>
    <div class="bar"><i style="width:${ev.length ? (done / ev.length) * 100 : 0}%"></i></div><div class="prog-l"><span>任務進度</span><span>${done} / ${ev.length}</span></div>
    <div class="pn"><button type="button" data-go="${ui.cur - 1}" ${prev ? '' : 'disabled'}>${prev ? '◀ ' + md(prev.date) : ''}</button>${ro ? '' : `<button type="button" class="editday" data-editday="${esc(d.id)}">關卡設定</button>`}<button type="button" data-go="${ui.cur + 1}" ${next ? '' : 'disabled'}>${next ? md(next.date) + ' ▶' : ''}</button></div></div>`;
  const rows = []; let last = null;
  ev.forEach((e) => {
    if (last && placeQuery(last) && placeQuery(e) && placeQuery(last) !== placeQuery(e) && e.status !== 'cancelled') rows.push(`<li class="hop"><a href="${esc(dirBetween(last, e))}" target="_blank" rel="noopener">↓ 導航到下一站：${esc(e.place || e.title)}</a></li>`);
    rows.push(questRow(e, warns[e.id], ro)); if (e.status !== 'cancelled') last = e;
  });
  const nWarn = Object.keys(warns).length;
  return plate + (nWarn ? `<p class="warnbox">⚠ 這天有 ${nWarn} 個任務需要注意（時間重疊或公休日）</p>` : '') + `<ul class="tl quest">${rows.join('') || '<li class="empty">這一關還沒有任務</li>'}</ul>`;
}

function wholeTrip() {
  return days().map((d) => { const ev = itemsOn(d.date); const w = dayWarnings(d.date); return `<h3><button type="button" class="dayjump" data-d="${d.i}">第 ${d.i + 1} 關 <small>${dayLabel(d.date)} ${esc(d.city || '')}・${esc(d.title || '')}</small></button></h3><ul class="win mini">${ev.map((e) => `<li class="${isDone(e) ? 'cleared' : ''} ${e.status === 'cancelled' ? 'cancel' : ''}">${icon(KICON[e.kind] || 'mark', 'ic')}<span class="px t">${e.timeTbd ? '未定' : esc(e.time || '－')}</span><button type="button" class="tt2 linkish" data-item="${esc(e.id)}">${esc(e.title)}${w[e.id] ? ' <span class="warn-i">⚠</span>' : ''}${e.priority === 'optional' ? ' <small class="opt-t">有空再去</small>' : ''}</button><span></span></li>`).join('') || '<li class="empty">沒有任務</li>'}</ul>`; }).join('');
}

function ideaPool(ro) {
  const list = ideas();
  return `<div class="win"><p style="margin:0">還沒決定哪天去的景點、餐廳先放這裡，之後再排進某一天。</p></div><ul class="tl quest">${list.map((e) => `<li>${icon(KICON[e.kind] || 'mark', 'ic')}<div class="t"><i>－</i></div><div><button class="ev" type="button" data-item="${esc(e.id)}"><b><span class="tag k-${esc(e.kind)}">${esc(e.kind)}</span>${esc(e.title)}</b>${e.place ? `<span class="pl">${esc(e.place)}</span>` : ''}${e.note ? `<span class="nt">${esc(e.note)}</span>` : ''}</button>${ro ? '' : `<label class="sched">排進<select data-sched="${esc(e.id)}"><option value="">選一天…</option>${days().map((d) => `<option value="${d.date}">第${d.i + 1}天 ${dayLabel(d.date)}</option>`).join('')}</select></label>`}</div><span></span></li>`).join('') || '<li class="empty">想去清單是空的。按右下角「＋」新增，日期選「想去清單」。</li>'}</ul>`;
}

export function renderPlan() {
  const ro = readOnly(); const n = ideas().length;
  const seg = `<div class="seg" role="tablist">${[['day', '時間軸'], ['all', '整趟清單'], ['idea', `想去清單（${n}）`]].map(([v, t]) => `<button type="button" role="tab" aria-selected="${ui.planMode === v}" data-pm="${v}" class="${ui.planMode === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const body = ui.planMode === 'all' ? wholeTrip() : ui.planMode === 'idea' ? ideaPool(ro) : timeline(ro);
  document.getElementById('v-plan').innerHTML = seg + body + (ro || ui.planMode !== 'day' ? '' : '<p class="note">點任務看詳細資料、導航、複製預約代號或移到別天；右邊方塊打勾表示完成。</p>');
}

/** Detail sheet for one item. */
export function itemSheet(e) {
  const ro = readOnly(); const q = placeQuery(e); const rain = e.rainPlanId && st.events[e.rainPlanId];
  const sameDay = e.date ? itemsOn(e.date) : []; const idx = sameDay.findIndex((x) => x.id === e.id);
  const links = (Array.isArray(e.links) ? e.links : []).concat(safeUrl(e.link) ? [e.link] : []);
  const row = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : '');
  const warn = e.date ? (dayWarnings(e.date)[e.id] || []) : [];
  return `<div class="sh-head">${icon(KICON[e.kind] || 'mark', 'ic-lg')}<div><span class="tag k-${esc(e.kind)}">${esc(e.kind)}</span><h3>${esc(e.title)}</h3>${e.nameJa ? `<p class="ja" lang="ja">${esc(e.nameJa)}</p>` : ''}</div></div>
  ${warn.map((w) => `<p class="warn">⚠ ${esc(w)}</p>`).join('')}
  <dl class="kvs">${row('日期', e.date ? dayLabel(e.date) : '想去清單（還沒排）')}${row('時間', e.timeTbd ? '時間未定' : e.time ? esc(e.time) + (e.endTime ? '～' + esc(e.endTime) : '') : '')}${row('地點', esc(e.place || ''))}${row('日文地址', e.addressJa ? `<span lang="ja">${esc(e.addressJa)}</span>` : '')}${row('營業時間', esc(e.hours || ''))}${row('公休日', esc(e.closedDays || ''))}${row('門票', esc(e.price || ''))}${row('預約代號', e.bookingRef ? `<b class="px">${esc(e.bookingRef)}</b> <button class="btn sm" type="button" data-copytext="${esc(e.bookingRef)}">複製</button>` : '')}${row('預估花費', e.estCost ? `${e.estCur === 'TWD' ? 'NT$' : '¥'}${fmt(e.estCost)}` : '')}${row('參加成員', (e.memberIds || []).length ? e.memberIds.map((id) => esc(member(id)?.name || '')).join('、') : '全家')}${row('狀態', `${STATUS[e.status] || '已確定'}・${PRIORITY[e.priority] || '必去'}`)}${row('雨天備案', rain ? `<button class="linkbtn" type="button" data-item="${esc(rain.id)}">${esc(rain.title)}</button>` : '')}</dl>
  ${e.note ? `<p class="nt">${esc(e.note)}</p>` : ''}
  ${links.length ? `<p class="links">${links.map((u, i) => `<a class="lnk" href="${esc(u)}" target="_blank" rel="noopener">參考連結 ${i + 1}</a>`).join('')}${safeUrl(e.bookingUrl) ? `<a class="lnk" href="${esc(e.bookingUrl)}" target="_blank" rel="noopener">購票／預約網址</a>` : ''}</p>` : (safeUrl(e.bookingUrl) ? `<p class="links"><a class="lnk" href="${esc(e.bookingUrl)}" target="_blank" rel="noopener">購票／預約網址</a></p>` : '')}
  <div class="row">${q ? `<a class="btn pri sm" href="${esc(mapDir(q))}" target="_blank" rel="noopener">導航</a><a class="btn sm" href="${esc(safeUrl(e.mapUrl) || mapSearch(q))}" target="_blank" rel="noopener">看位置</a>` : ''}${e.nameJa || e.addressJa ? `<button class="btn sm" type="button" data-showitem="${esc(e.id)}">給當地人看</button>` : ''}${e.cardId && st.cards[e.cardId] ? `<button class="btn sm" type="button" data-cs="${esc(e.cardId)}">${esc(SECS[st.cards[e.cardId].sec] || '')}資料</button>` : ''}</div>
  ${ro ? '' : `<h4>操作</h4><div class="row"><button class="btn sm" type="button" data-edititem="${esc(e.id)}">編輯</button>${e.estCost ? `<button class="btn sm" type="button" data-cost="${esc(e.id)}">轉成記帳</button>` : ''}<button class="btn sm" type="button" data-dup="${esc(e.id)}">複製一份</button><button class="btn sm" type="button" data-pick="events:${esc(e.id)}">${e.lat !== undefined && e.lat !== '' ? '改地圖位置' : '在地圖上設定位置'}</button>${idx > 0 ? `<button class="btn sm" type="button" data-up="${esc(e.id)}">上移</button>` : ''}${idx >= 0 && idx < sameDay.length - 1 ? `<button class="btn sm" type="button" data-down="${esc(e.id)}">下移</button>` : ''}</div>
  <label class="moveto">移到<select data-moveto="${esc(e.id)}"><option value="__">選一天…</option><option value="">想去清單</option>${days().map((d) => `<option value="${d.date}" ${d.date === e.date ? 'disabled' : ''}>第${d.i + 1}天 ${dayLabel(d.date)}</option>`).join('')}</select></label>`}
  <div class="acts"><button class="btn pri" type="button" data-sheetclose>關閉</button></div>`;
}
export const allItems = () => arr('events');
