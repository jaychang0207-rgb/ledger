// 更多: menu of the other modules, each its own page (#more-xxx).
import { st, arr, members, member, rate, days, loc, readOnly, lodgingFor, focusIndex, storageKind, changeCount, base, secret } from '../store.js';
import { esc, fmt, dayLabel, md } from '../util.js';
import { icon, memberSprite } from '../sprites.js';
import { CATS, SECS, SECRPG } from '../forms.js';
import { movePage, innPage, lockPage } from './travel.js';
import { moneyPage } from './money.js';
import { listPage } from './lists.js';
import { docsPage, sosPage } from './docs.js';
import { ui } from '../state.js';

export const PAGES = {
  money: ['金幣袋', '旅費記帳與分帳', 'coin'],
  list: ['道具欄', '行李與購物清單', 'bag'],
  move: ['交通', '航班、鐵路、票券、IC 卡', 'train'],
  inn: ['旅店', '每晚住哪、訂房資料', 'bed'],
  info: ['冒險手冊', '票券、QR Code、證件、保險', 'book'],
  sos: ['求救訊號', '緊急電話、集合點、家人資料', 'sos'],
  party: ['隊伍成員', '家人資料、顏色、權限', 'party'],
  rate: ['兌換所', '日圓台幣換算', 'potion'],
  trip: ['旅程設定', '名稱、日期、城市、匯率', 'flag'],
  prefs: ['顯示設定', '字級、長輩模式、我是誰', 'gear'],
  save: ['存檔與讀檔', '備份、還原、匯出', 'save'],
  lock: ['家庭密語', '訂位代號、地址加密分享', 'key'],
};
const ELDER_PAGES = ['sos', 'info', 'inn', 'rate', 'prefs'];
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
  el.innerHTML = title(sub) + ({ money: moneyPage, list: listPage, info: docsPage, sos: sosPage, party, rate: rateP, trip, prefs, save, move: movePage, inn: innPage, lock: lockPage })[sub]();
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
  return `<div class="win kv"><dl><dt>旅程名稱</dt><dd>${esc(t.name)}</dd><dt>日期</dt><dd>${dayLabel(t.startDate)} ～ ${dayLabel(t.endDate)}（${days().length} 天）</dd><dt>城市</dt><dd>${esc((t.cities || []).join('、'))}</dd><dt>時區</dt><dd>日本時間（Asia/Tokyo）</dd><dt>匯率</dt><dd>1 日圓 = ${esc(t.defaultRate)} 台幣</dd><dt>預算</dt><dd>${t.budgetTotal ? `總共 NT$${fmt(t.budgetTotal)}` : '總預算未設'}・${t.budgetDaily ? `每天 ¥${fmt(t.budgetDaily)}` : '每日預算未設'}</dd></dl>${readOnly() ? '' : '<div class="row"><button class="btn pri" type="button" data-edittrip>編輯旅程設定</button></div>'}</div><p class="note">改出發日或回程日，第 1 天～第 N 天會自動重新排；已排好的行程照日期保留。</p>`;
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
  return `<div class="win"><p>行程的共用版本放在 GitHub（目前第 ${base.rev} 版），大家打開都一樣。你在 App 裡的修改、記帳、打勾、成員資料只存在這支手機（${storageKind}）${n ? `，目前改過 ${n} 處行程或資訊` : ''}。換手機或清除瀏覽資料前請先存檔。</p><p class="note">存檔也會包含「冒險手冊」裡的檔案（可能有護照影本），備份檔請自己保管，不要傳到群組。</p><div class="bk"><button class="btn pri" id="backup" type="button">存檔（備份全部）</button><label class="btn" for="restoreFile">讀檔（從備份還原）</label><button class="btn" id="csv" type="button">匯出花費 CSV</button>${readOnly() ? '' : '<button class="btn" id="resetBase" type="button">還原成共用行程</button>'}</div><p class="note" id="lastBackup">${loc.lastBackup ? `上次存檔：${new Date(loc.lastBackup).toLocaleDateString('zh-TW')}` : '還沒有存檔過。'}</p></div>`;
}
