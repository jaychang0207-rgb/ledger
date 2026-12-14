// 今日: the first screen — where we are today, the next quest, tonight's inn, shortcuts.
import { st, days, focusIndex, todayIndex, itemsOn as allOn, lodgingFor, loc, arr, readOnly, placeQuery, isDone } from '../store.js';

// Cancelled items don't count on the today page.
const itemsOn = (date) => allOn(date).filter((e) => e.status !== 'cancelled');
import { esc, dayLabel, nowHM, mapDir, safeUrl } from '../util.js';
import { icon, KICON } from '../sprites.js';
import { transportOn, reminders, travelTodos, cardRow } from './travel.js';
import { todayDocs, docsFor, showBtn, thumb, dtypeOf, DTYPES } from './docs.js';
import { fileList } from '../files.js';
import { member } from '../store.js';

/** The next thing to do on a day: during the trip the first unfinished item from now on. */
export function nextItem(date) {
  const list = itemsOn(date).filter((e) => !isDone(e));
  if (!list.length) return null;
  const live = todayIndex() >= 0 && days()[todayIndex()]?.date === date;
  if (!live) return list[0];
  const t = nowHM();
  return list.find((e) => !e.time || e.time >= t) || list[list.length - 1];
}

function todos() {
  const out = [];
  out.push(...travelTodos());
  arr('cards').forEach((c) => { if (c.sec === 'ticket' && /(訂位代號|訂單編號)：\s*(\n|$)/.test(c.lines || '')) out.push({ t: `「${c.title}」還沒填訂單編號`, go: '#more-info' }); });
  arr('cards').filter((c) => c.sec === 'ticket' && dtypeOf(c) === 'entryqr' && !fileList(c.id).length).forEach((c) => out.push({ t: `把「${c.title}」截圖放進冒險手冊（這支手機）`, go: '#more-info' }));
  const pack = arr('checks').filter((c) => c.list === 'pack'); const left = pack.filter((c) => !c.done).length;
  if (left) out.push({ t: `行李還有 ${left} 項沒準備`, go: '#more-list' });
  if (!arr('members').some((m) => m.phone)) out.push({ t: '還沒填家人的電話（走散時聯絡用）', go: '#more-party' });
  return out;
}

export function renderToday() {
  const ds = days(); const n = ds.length; const k = todayIndex(); const fi = focusIndex(); const d = ds[fi];
  if (!d) return;
  const items = itemsOn(d.date); const done = items.filter(isDone).length;
  const nx = nextItem(d.date); const inn = lodgingFor(d.date); const ro = readOnly();
  const phase = k < 0 ? 'before' : k >= n ? 'after' : 'during';

  let head = '';
  if (phase === 'before') {
    const td = todos();
    head = `<div class="win hero-win"><p class="kicker">冒險準備中</p><h2 class="h2s">出發前的待辦</h2>${td.length ? `<ul class="todo">${td.slice(0, 4).map((x) => `<li><a href="${x.go}">${esc(x.t)}</a></li>`).join('')}</ul>${td.length > 4 ? `<p class="todo-more">還有 ${td.length - 4} 項，到「更多」裡補齊</p>` : ''}` : '<p>都準備好了！</p>'}<p class="note">出發後，這一頁會自動變成當天的總覽。下面先預覽第 1 關。</p></div>`;
  } else if (phase === 'after') {
    head = `<div class="win hero-win"><h2 class="h2s">冒險完成！歡迎回家</h2><p>記得到「更多 → 金幣袋」看分帳結算。</p></div>`;
  }

  const stage = `<div class="win stage"><div class="stage-h"><b class="px">第 ${fi + 1} 關／${n}｜${dayLabel(d.date)}</b><span>${esc([d.city, d.title].filter(Boolean).join('・'))}</span></div>
    <div class="bar"><i style="width:${items.length ? (done / items.length) * 100 : 0}%"></i></div><div class="prog-l"><span>任務進度</span><span>${done} / ${items.length}</span></div>${d.note ? `<p class="dnote">${esc(d.note)}</p>` : ''}</div>`;

  const next = nx ? `<h3>下一個任務</h3><div class="win nextq"><div class="nq-top">${icon(KICON[nx.kind] || 'mark', 'ic-lg')}<div><span class="px t">${esc(nx.time || '時間未定')}</span><b>${esc(nx.title)}</b>${nx.place ? `<span class="pl">${esc(nx.place)}</span>` : ''}</div></div>${nx.note ? `<p class="nt">${esc(nx.note)}</p>` : ''}
    <div class="row">${placeQuery(nx) ? `<a class="btn pri" href="${esc(mapDir(placeQuery(nx)))}" target="_blank" rel="noopener">導航（大眾運輸）</a><a class="btn" href="${esc(mapDir(placeQuery(nx), 'walking'))}" target="_blank" rel="noopener">步行</a>` : ''}${docsFor(nx.id).map((c) => showBtn(c, '出示票券', 'btn')).join('')}<button class="btn" type="button" data-item="${esc(nx.id)}">詳細</button><button class="btn" type="button" data-clr="${esc(nx.id)}">完成任務</button></div></div>`
    : `<h3>下一個任務</h3><div class="win"><p class="empty">${items.length ? '今天的任務都完成了！' : '這一關還沒有任務'}</p></div>`;

  const tl = `<h3>今日任務 <small><a href="#plan">看完整行程</a></small></h3><ul class="win mini">${items.map((e) => `<li class="${isDone(e) ? 'cleared' : ''} ${nx && e.id === nx.id ? 'now' : ''}">${icon(KICON[e.kind] || 'mark', 'ic')}<span class="px t">${esc(e.time || '－')}</span><button type="button" class="tt2 linkish" data-item="${esc(e.id)}">${esc(e.title)}</button><button type="button" class="clr sm ${isDone(e) ? 'on' : ''}" data-clr="${esc(e.id)}" aria-pressed="${isDone(e) ? 'true' : 'false'}" aria-label="${isDone(e) ? '取消完成' : '標記完成'}：${esc(e.title)}">${isDone(e) ? '✓' : ''}</button></li>`).join('') || '<li class="empty">沒有任務</li>'}</ul>`;

  const tdocs = todayDocs(d.date);
  const docH = tdocs.length ? `<h3>今日票券 <small><a href="#more-info">冒險手冊</a></small></h3><ul class="win docs">${tdocs.map((c) => `<li class="doc"><button type="button" class="dbtn" data-cs="${esc(c.id)}">${thumb(c)}<span class="dtx"><b>${esc(c.title)}</b><span class="chips"><span class="chip">${DTYPES[dtypeOf(c)][0]}</span><span class="chip own">${esc(c.memberId ? member(c.memberId)?.name || '' : '全家')}</span></span></span></button>${showBtn(c, '出示', 'btn sm show')}</li>`).join('')}</ul>` : '';
  const moves = transportOn(d.date); const rem = reminders(d.date);
  const remH = rem.length ? `<h3>今日提醒</h3><ul class="win remind">${rem.map((x) => `<li class="${x.cls || ''}">${x.go ? `<a class="linkish" href="${x.go}"${x.mode ? ` data-golist="${x.mode}"` : ''}>${esc(x.t)}</a>` : `<button type="button" class="linkish" data-cs="${esc(x.id)}">${esc(x.t)}</button>`}</li>`).join('')}</ul>` : '';
  const moveH = moves.length ? `<h3>今日交通</h3><ul class="win places cl">${moves.map((c) => cardRow(c)).join('')}</ul>` : '';
  const innQ = inn ? (inn.addressJa || inn.nameJa || inn.title) : '';
  const innH = inn ? `<h3>今晚住哪</h3><div class="win inn">${icon('bed', 'ic-lg')}<div><b>${esc(inn.title)}</b>${inn.nameJa ? `<span class="ja">${esc(inn.nameJa)}</span>` : ''}${inn.addressJa ? `<span class="ja sm">${esc(inn.addressJa)}</span>` : (!ro ? `<button class="linkbtn" type="button" data-card="${esc(inn.id)}">填飯店日文名稱與地址</button>` : '')}</div>
    <div class="row"><a class="btn pri" href="${esc(mapDir(innQ))}" target="_blank" rel="noopener">回飯店</a>${inn.nameJa || inn.addressJa ? `<button class="btn" type="button" data-driver="${esc(inn.id)}">給司機看</button>` : ''}<button class="btn" type="button" data-cs="${esc(inn.id)}">飯店資料</button></div></div>`
    : (fi < n - 1 ? `<h3>今晚住哪</h3><div class="win"><p class="empty">這晚還沒有住宿資料${ro ? '' : '，可到「更多 → 冒險手冊」新增並填入住日期'}</p></div>` : '');

  const keys = `<h3>快捷鍵</h3><div class="keys">${ro ? '' : `<button type="button" class="key" data-quick="expense">${icon('coin')}<span>記一筆帳</span></button>`}<a class="key" href="#talk">${icon('talk')}<span>常用語</span></a><a class="key" href="#more-rate">${icon('potion')}<span>匯率換算</span></a><a class="key sos" href="#more-sos">${icon('sos')}<span>緊急資訊</span></a></div>`;

  document.getElementById('v-today').innerHTML = head + stage + remH + next + docH + moveH + tl + innH + keys;
}
