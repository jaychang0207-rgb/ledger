// 更多: menu of the other modules, each its own page (#more-xxx).
import { st, arr, members, member, rate, days, loc, readOnly, lodgingFor, focusIndex, storageKind, changeCount, base, secret } from '../store.js';
import { esc, fmt, dayLabel, md } from '../util.js';
import { icon, memberSprite } from '../sprites.js';
import { CATS, SECS, SECRPG } from '../forms.js';
import { movePage, innPage, lockPage } from './travel.js';
import { ui } from '../state.js';

export const PAGES = {
  money: ['金幣袋', '旅費記帳與分帳', 'coin'],
  list: ['道具欄', '行李與購物清單', 'bag'],
  move: ['交通', '航班、鐵路、票券、IC 卡', 'train'],
  inn: ['旅店', '每晚住哪、訂房資料', 'bed'],
  info: ['冒險手冊', '票券、預約、證件、保險', 'book'],
  sos: ['求救訊號', '緊急電話與家人資料', 'sos'],
  party: ['隊伍成員', '家人資料、顏色、權限', 'party'],
  rate: ['兌換所', '日圓台幣換算', 'potion'],
  trip: ['旅程設定', '名稱、日期、城市、匯率', 'flag'],
  prefs: ['顯示設定', '字級、長輩模式、我是誰', 'gear'],
  save: ['存檔與讀檔', '備份、還原、匯出', 'save'],
  lock: ['家庭密語', '訂位代號、地址加密分享', 'key'],
};
const ELDER_PAGES = ['sos', 'inn', 'rate', 'prefs'];
const back = '<a class="back" href="#more">◀ 更多</a>';
const title = (k) => `${back}<h2>${PAGES[k][0]}<small>${PAGES[k][1]}</small></h2>`;
const avatar = (m, cls = 'av') => `<span class="${cls}">${memberSprite(m, '', 'face')}</span>`;

export function renderMore(sub) {
  const el = document.getElementById('v-more');
  if (!sub || !PAGES[sub]) {
    const keys = loc.prefs.elder ? ELDER_PAGES : Object.keys(PAGES);
    el.innerHTML = `<h2>更多<small>其他功能</small></h2><div class="menu">${keys.map((k) => `<a class="win mitem ${k === 'sos' ? 'sos' : ''}" href="#more-${k}">${icon(PAGES[k][2], 'ic-lg')}<b class="px">${PAGES[k][0]}</b><span>${PAGES[k][1]}</span></a>`).join('')}</div>`;
    return;
  }
  el.innerHTML = title(sub) + ({ money, list, info, sos, party, rate: rateP, trip, prefs, save, move: movePage, inn: innPage, lock: lockPage })[sub]();
}

function money() {
  const r = rate(), ms = members(), ex = Object.values(st.expenses), ro = readOnly();
  const tot = ex.reduce((s, e) => s + (+e.amt || 0), 0);
  const fi = focusIndex(); const fd = days()[fi]?.date; const td = ex.filter((e) => e.date === fd).reduce((s, e) => s + (+e.amt || 0), 0);
  const sum = `<div class="sum"><div><small>總花費</small><b>¥${fmt(tot)}</b><small>約 NT$${fmt(tot * r)}</small></div><div><small>每人平均（${ms.length} 人）</small><b>¥${fmt(ms.length ? tot / ms.length : 0)}</b><small>約 NT$${fmt(ms.length ? (tot * r) / ms.length : 0)}</small></div><div><small>${fd ? dayLabel(fd) : ''} 花費</small><b>¥${fmt(td)}</b><small>共 ${ex.length} 筆</small></div></div>`;
  const by = CATS.map((c) => [c, ex.filter((e) => e.cat === c).reduce((s, e) => s + (+e.amt || 0), 0)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const mx = by[0]?.[1] || 1;
  const bars = `<h3>花費類別</h3><div class="bars win">${by.length ? by.map(([c, v]) => `<div class="br"><span>${c}</span><span class="tr"><i style="width:${(v / mx) * 100}%"></i></span><span>¥${fmt(v)}</span></div>`).join('') : '<p class="empty">還沒有花費</p>'}</div>`;
  const paid = {}; ms.forEach((m) => { paid[m.id] = 0; }); ex.forEach((e) => { if (e.payerId in paid) paid[e.payerId] += +e.amt || 0; });
  const share = ms.length ? tot / ms.length : 0; const bal = ms.map((m) => ({ m, v: paid[m.id] - share }));
  const cr = bal.filter((b) => b.v > 0.5).sort((a, b) => b.v - a.v), dr = bal.filter((b) => b.v < -0.5).sort((a, b) => a.v - b.v); const tx = [];
  let i = 0, j = 0; while (i < cr.length && j < dr.length) { const x = Math.min(cr[i].v, -dr[j].v); tx.push(`${esc(dr[j].m.name)} 要給 ${esc(cr[i].m.name)} <b>¥${fmt(x)}</b>（約 NT$${fmt(x * r)}）`); cr[i].v -= x; dr[j].v += x; if (cr[i].v < 0.5) i++; if (dr[j].v > -0.5) j++; }
  const settle = `<h3>隊伍分帳 <small>平均分攤，誰要給誰多少</small></h3><div class="settle">${ms.map((m) => `<div class="pm">${avatar(m)}${esc(m.name)} 已付 ¥${fmt(paid[m.id])}</div>`).join('')}${tx.length ? tx.map((t) => `<div>${t}</div>`).join('') : '<div>目前大家付得一樣多，不用找錢</div>'}</div>`;
  const f = ui.expF; const seg = `<div class="seg">${[['all', '全部'], ...days().map((d) => [d.date, md(d.date)])].map(([v, n]) => `<button type="button" data-ef="${v}" class="${f === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const rows = ex.filter((e) => f === 'all' || e.date === f).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
  const list = `<h3>交易紀錄</h3>${seg}<ul class="rows">${rows.length ? rows.map((e) => { const m = member(e.payerId); return `<li data-exp="${esc(e.id)}" ${ro ? 'aria-disabled="true"' : ''}><div><b>${esc(e.title)}</b><br><small>${e.date ? dayLabel(e.date) : ''}・${esc(e.cat)}・${esc(m ? m.name : e.payer || '')} 付</small></div><div class="amt">¥${fmt(e.amt)}<small>NT$${fmt((+e.amt || 0) * r)}</small></div></li>`; }).join('') : '<li class="empty">這天還沒有記帳</li>'}</ul>`;
  return sum + bars + settle + list + (ro ? '' : '<p class="note">右下角「＋」記一筆。金額用日圓記，台幣用「兌換所」的匯率換算。</p>');
}

function list() {
  const it = arr('checks').filter((c) => c.list === ui.list); const dn = it.filter((c) => c.done).length; const ro = readOnly();
  const gs = [...new Set(it.map((c) => c.group || '其他'))];
  const seg = `<div class="seg">${[['pack', '行李清單'], ['buy', '購物清單']].map(([v, n]) => `<button type="button" data-ls="${v}" class="${ui.list === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const prog = `<div class="prog"><i style="width:${it.length ? (dn / it.length) * 100 : 0}%"></i></div><p class="note" style="margin:6px 0 0">${it.length ? `已準備 ${dn} / ${it.length} 項${dn === it.length ? '，全部到手！' : ''}` : ''}</p>`;
  const groups = (it.length ? '' : '<p class="empty">清單是空的</p>') + gs.map((g) => { const gi = it.filter((c) => (c.group || '其他') === g); return `<h3>${esc(g)} <small>${gi.filter((c) => c.done).length}/${gi.length}</small></h3><ul class="chk">${gi.map((c) => `<li class="${c.done ? 'done' : ''}"><label><input type="checkbox" data-ck="${esc(c.id)}" ${c.done ? 'checked' : ''}><span>${esc(c.text)}</span></label>${ro ? '' : `<button type="button" class="x" data-rm="${esc(c.id)}" aria-label="刪除 ${esc(c.text)}">×</button>`}</li>`).join('')}</ul>`; }).join('');
  const qa = ro ? '' : `<form class="qa" id="qa"><input id="qaText" placeholder="新增項目，例如：暖暖包" aria-label="新增項目"><select id="qaGroup" aria-label="分類">${[...new Set([...gs, ui.list === 'pack' ? '衣物' : '伴手禮', '其他'])].map((g) => `<option>${esc(g)}</option>`).join('')}</select><button class="btn pri" type="submit">加入</button></form>`;
  return seg + prog + groups + qa;
}

function info() {
  const ro = readOnly();
  return Object.entries(SECS).filter(([k]) => k === 'ticket' || k === 'doc').map(([k, n]) => { const cs = arr('cards').filter((c) => c.sec === k); return `<h3>${SECRPG[k]} <small>${n}</small></h3><div class="cards">${cs.map((c) => `<div class="card"><button type="button" class="cardbtn" data-cs="${esc(c.id)}"><b>${esc(c.title)}</b>${c.checkIn ? `<span class="pl">${md(c.checkIn)} 入住 → ${md(c.checkOut)} 退房</span>` : ''}${c.nameJa ? `<span class="ja">${esc(c.nameJa)}</span>` : ''}${c.addressJa ? `<span class="ja sm">${esc(c.addressJa)}</span>` : ''}<p>${c.lines ? esc(c.lines) : base.secret && secret.state !== 'open' ? '🔒 輸入家庭密語後顯示' : ''}</p></button>${c.nameJa || c.addressJa ? `<div class="row"><button class="btn sm" type="button" data-driver="${esc(c.id)}">給司機看</button></div>` : ''}</div>`).join('')}${ro ? '' : `<button type="button" class="btn add" data-newcard="${k}">＋ 新增${n}</button>`}</div>`; }).join('') + '<p class="note">航班、鐵路在「交通」，飯店在「旅店」。這裡的內容會用家庭密語加密後才分享，護照號碼建議只存在自己手機。</p>';
}

function sos() {
  const tel = (n) => `<a class="num px" href="tel:${n.replace(/[^\d+]/g, '')}">${esc(n)}</a>`;
  const fixed = [['警察', '110'], ['救護車・消防', '119'], ['日本觀光局 24 小時旅客熱線（中文可）', '050-3816-2787'], ['台北駐日經濟文化代表處（東京）', '03-3280-7811']];
  const inn = lodgingFor(days()[focusIndex()]?.date || '');
  const ms = members().map((m) => `<div class="win memcard">${avatar(m)}<div><b>${esc(m.name)}</b>${m.romanName ? `<span class="pl">${esc(m.romanName)}</span>` : ''}<dl>${[['電話', m.phone], ['過敏', m.allergies], ['常用藥', m.medications], ['血型', m.bloodType]].map(([a, b]) => `<dt>${a}</dt><dd>${b ? (a === '電話' ? tel(b) : esc(b)) : '<span class="blank">未填</span>'}</dd>`).join('')}</dl></div></div>`).join('');
  return `<div class="cards">${fixed.map(([a, n]) => `<div class="card emer"><b>${a}</b>${tel(n)}</div>`).join('')}</div><p class="note">代表處與觀光局電話出發前請再到官網確認一次。點號碼可以直接撥打。</p>
  <h3>今晚住宿 <small>走散時回這裡集合</small></h3><div class="win">${inn ? `<b>${esc(inn.title)}</b>${inn.nameJa ? `<p class="ja">${esc(inn.nameJa)}</p>` : ''}${inn.addressJa ? `<p class="ja sm">${esc(inn.addressJa)}</p>` : '<p class="note">還沒填日文地址（更多 → 旅店）</p>'}${inn.nameJa || inn.addressJa ? `<div class="row"><button class="btn sm" type="button" data-driver="${esc(inn.id)}">給司機看</button></div>` : ''}` : '<p class="empty">沒有住宿資料</p>'}</div>
  <h3>家人資料</h3><div class="cards">${ms || '<p class="empty">還沒有成員</p>'}</div>
  <h3>緊急日語</h3><div class="row"><button class="btn pri" type="button" data-show="ambulance">請叫救護車</button><button class="btn" type="button" data-show="lost">我們迷路了</button><button class="btn" type="button" data-show="help">請幫幫我</button><button class="btn" type="button" data-show="hospital">我想去醫院</button></div>`;
}

function party() {
  const ro = readOnly();
  return `<div class="cards">${members().map((m) => `<div class="win memcard"><span class="av big" style="--mc:${esc(m.color)}">${memberSprite(m, '', 'hero')}</span><div><b class="px">${esc(m.name)}</b><span class="pl">${m.role === 'viewer' ? '只能看' : '可編輯'}${m.id === loc.prefs.me ? '・這支手機是我' : ''}</span>${m.allergies ? `<span class="pl">過敏：${esc(m.allergies)}</span>` : ''}${ro ? '' : `<div class="row"><button class="btn sm" type="button" data-member="${esc(m.id)}">編輯</button></div>`}</div></div>`).join('')}</div>${ro ? '' : '<button class="btn add" type="button" data-newmember>＋ 新增成員</button>'}<p class="note">名字和顏色是全家共用的；電話、過敏、藥物、血型要用「家庭密語」加密後才會分享給家人。</p>`;
}

function rateP() {
  const r = rate();
  return `<div class="conv"><label>日圓 JPY<input id="cvJ" type="number" inputmode="decimal" value="${ui.cvJ ?? 1000}"></label><label>台幣 TWD<input id="cvT" type="number" inputmode="decimal" value="${Math.round((ui.cvJ ?? 1000) * r)}"></label><div class="res" id="cvR">¥${fmt(ui.cvJ ?? 1000)} ≈ NT$${fmt((ui.cvJ ?? 1000) * r)}</div></div>
  <div class="win quick">${[500, 1000, 3000, 5000, 10000, 30000].map((v) => `<div><span class="px">¥${fmt(v)}</span><span>NT$${fmt(v * r)}</span></div>`).join('')}</div><p class="note">目前匯率：1 日圓 = ${r} 台幣。要改請到「旅程設定」。</p>`;
}

function trip() {
  const t = st.trip;
  return `<div class="win kv"><dl><dt>旅程名稱</dt><dd>${esc(t.name)}</dd><dt>日期</dt><dd>${dayLabel(t.startDate)} ～ ${dayLabel(t.endDate)}（${days().length} 天）</dd><dt>城市</dt><dd>${esc((t.cities || []).join('、'))}</dd><dt>時區</dt><dd>日本時間（Asia/Tokyo）</dd><dt>匯率</dt><dd>1 日圓 = ${esc(t.defaultRate)} 台幣</dd></dl>${readOnly() ? '' : '<div class="row"><button class="btn pri" type="button" data-edittrip>編輯旅程設定</button></div>'}</div><p class="note">改出發日或回程日，第 1 天～第 N 天會自動重新排；已排好的行程照日期保留。</p>`;
}

function prefs() {
  const p = loc.prefs;
  const fs = [['m', '標準'], ['l', '大'], ['xl', '特大']];
  return `<h3>字級</h3><div class="seg">${fs.map(([v, n]) => `<button type="button" data-font="${v}" class="${p.font === v ? 'on' : ''}">${n}</button>`).join('')}</div>
  <h3>長輩模式</h3><div class="win"><p>開啟後只顯示今日、翻譯和緊急資訊，字放到最大，也不會不小心改到資料。</p><div class="row"><button class="btn ${p.elder ? '' : 'pri'}" type="button" data-elder="${p.elder ? 0 : 1}">${p.elder ? '關閉長輩模式' : '開啟長輩模式'}</button></div></div>
  <h3>這支手機是誰的</h3><div class="win"><p class="note" style="margin-top:0">記帳時預設由這個人付款；如果這位成員設成「只能看」，這支手機就不能修改資料。</p><select id="meSel" aria-label="這支手機是誰的"><option value="">（還沒選）</option>${members().map((m) => `<option value="${esc(m.id)}" ${m.id === p.me ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></div>`;
}

function save() {
  const n = changeCount();
  return `<div class="win"><p>行程的共用版本放在 GitHub（目前第 ${base.rev} 版），大家打開都一樣。你在 App 裡的修改、記帳、打勾、成員資料只存在這支手機（${storageKind}）${n ? `，目前改過 ${n} 處行程或資訊` : ''}。換手機或清除瀏覽資料前請先存檔。</p><div class="bk"><button class="btn pri" id="backup" type="button">存檔（備份全部）</button><label class="btn" for="restoreFile">讀檔（從備份還原）</label><button class="btn" id="csv" type="button">匯出花費 CSV</button>${readOnly() ? '' : '<button class="btn" id="resetBase" type="button">還原成共用行程</button>'}</div><p class="note" id="lastBackup">${loc.lastBackup ? `上次存檔：${new Date(loc.lastBackup).toLocaleDateString('zh-TW')}` : '還沒有存檔過。'}</p></div>`;
}
