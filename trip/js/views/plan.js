// 行程: one stage (day) at a time, as a quest log.
import { days, itemsOn, loc, readOnly } from '../store.js';
import { esc, dayLabel, mapSearch, mapDir, safeUrl } from '../util.js';
import { icon, KICON } from '../sprites.js';
import { ui } from '../state.js';

export function renderPlan() {
  const ds = days(); const d = ds[ui.cur]; if (!d) return;
  const ev = itemsOn(d.date); const cl = loc.cleared; const done = ev.filter((e) => cl[e.id]).length; const ro = readOnly();
  const prev = ds[ui.cur - 1], next = ds[ui.cur + 1];
  const plate = `<div class="plate"><div class="nm"><b>第 ${ui.cur + 1} 關｜${dayLabel(d.date)}</b><span>${esc([d.city, d.title].filter(Boolean).join('・')) || '（還沒有標題）'}</span>${d.note ? `<span class="dnote">${esc(d.note)}</span>` : ''}</div>
    <div class="bar"><i style="width:${ev.length ? (done / ev.length) * 100 : 0}%"></i></div><div class="prog-l"><span>任務進度</span><span>${done} / ${ev.length}</span></div>
    <div class="pn"><button type="button" data-go="${ui.cur - 1}" ${prev ? '' : 'disabled'}>${prev ? '◀ ' + dayLabel(prev.date) : ''}</button>${ro ? '' : `<button type="button" class="editday" data-editday="${esc(d.id)}">編輯關卡</button>`}<button type="button" data-go="${ui.cur + 1}" ${next ? '' : 'disabled'}>${next ? dayLabel(next.date) + ' ▶' : ''}</button></div></div>`;
  const list = ev.length ? ev.map((e) => `<li class="${cl[e.id] ? 'cleared' : ''}">${icon(KICON[e.kind] || 'mark', 'ic')}<div class="t">${e.time ? esc(e.time) : '<i>－</i>'}</div><div><button class="ev" type="button" data-id="${esc(e.id)}" ${ro ? 'disabled' : ''}><b><span class="tag k-${esc(e.kind)}">${esc(e.kind)}</span>${esc(e.title)}</b>${e.place ? `<span class="pl">${esc(e.place)}</span>` : ''}${e.note ? `<span class="nt">${esc(e.note)}</span>` : ''}</button><div class="links">${e.place ? `<a class="lnk" href="${esc(mapDir(e.place))}" target="_blank" rel="noopener">導航</a><a class="lnk" href="${esc(mapSearch(e.place))}" target="_blank" rel="noopener">看地圖</a>` : ''}${safeUrl(e.link) ? `<a class="lnk" href="${esc(e.link)}" target="_blank" rel="noopener">相關連結</a>` : ''}</div></div><button type="button" class="clr ${cl[e.id] ? 'on' : ''}" data-clr="${esc(e.id)}" aria-pressed="${cl[e.id] ? 'true' : 'false'}" aria-label="${cl[e.id] ? '取消完成' : '標記完成'}：${esc(e.title)}">${cl[e.id] ? '✓' : ''}</button></li>`).join('') : '<li class="empty">這一關還沒有任務</li>';
  document.getElementById('v-plan').innerHTML = plate + `<ul class="tl quest">${list}</ul>` + (ro ? '' : '<p class="note">點任務可以修改；右邊方塊打勾表示完成。沒寫時間的照原本順序排。右下角「＋」新增任務。</p>');
}
