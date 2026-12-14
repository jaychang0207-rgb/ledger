// Edit forms for each kind of record, shared by every page that can add or edit it.
import { put, del, days, members, member, st, focusIndex, loc, arr, byTime, itemsOn, STATUS, PRIORITY } from './store.js';
import { openForm } from './ui.js';
import { toast, dayLabel, ymd, md, parseLL } from './util.js';

const llText = (o) => (o.lat !== undefined && o.lat !== '' && o.lng !== undefined ? `${o.lat}, ${o.lng}` : '');
/** Turn the form's 地圖位置 text (or a Google Maps URL with coordinates) into lat/lng. */
function setLL(o) { const t = String(o.ll || '').trim(); delete o.ll; const p = parseLL(t) || (!t ? parseLL(o.mapUrl) : null); if (p) { o.lat = p.lat; o.lng = p.lng; } else if (!t) { o.lat = ''; o.lng = ''; } else toast('看不懂地圖位置，請寫成「緯度, 經度」'); }
import { KINDS } from './sprites.js';

import { CATS, METHODS, quickDefaults } from './views/money.js';
import { PACK_GROUPS, BAGS, SHOPS } from './views/lists.js';
import { DTYPES, CKINDS, secOf, dtypeOf, isDoc } from './views/docs.js';
import { removeAllFiles } from './files.js';
export { CATS };
export const SECS = { flight: '航班', train: '鐵路・新幹線', pass: '交通票券', car: '租車', ic: 'IC 卡', hotel: '住宿', ticket: '票券・預約', doc: '證件・保險', contact: '緊急聯絡' };
export const SECRPG = { flight: '飛空艇', train: '魔導列車', pass: '通行證', car: '坐騎', ic: '魔法卡', hotel: '旅店', ticket: '入場券', doc: '冒險者證件', contact: '求救符文' };
export const COLORS = ['#4a8cff', '#ff6b8a', '#ffd54a', '#72e38f', '#c58cff', '#ff9f43', '#5ee0e0', '#f2f2f2'];
const dayOpts = () => days().map((d) => [d.date, `第${d.i + 1}天 ${dayLabel(d.date)}`]);
const memberOpts = () => members().map((m) => [m.id, m.name]);

const evDateOpts = () => [['', '想去清單（還沒排進哪一天）'], ...dayOpts()];
export function editEvent(e) {
  const isNew = !e.id;
  const others = arr('events').filter((x) => x.id !== e.id && x.status !== 'cancelled').sort((a, b) => String(a.date).localeCompare(String(b.date)) || byTime(a, b));
  openForm(isNew ? '新增任務（行程）' : '編輯任務（行程）', [
    { head: '基本' },
    { k: 'title', l: '行程名稱（中文）', req: 1 },
    [{ k: 'kind', l: '類型', opts: KINDS }, { k: 'date', l: '日期', opts: evDateOpts() }],
    { k: 'nameJa', l: '日文名稱（給當地人看）', ph: '例：名古屋城' },
    { head: '時間' },
    [{ k: 'time', l: '開始', t: 'time' }, { k: 'endTime', l: '結束', t: 'time' }],
    { k: 'timeTbd', l: '時間未定', check: 1 },
    { head: '地點' },
    { k: 'place', l: '地點名稱', ph: '例：名古屋城' },
    { k: 'addressJa', l: '日文地址（導航優先用這個）' },
    { k: 'mapUrl', l: 'Google Maps 連結（可直接貼上分享連結）', t: 'url' },
    { k: 'll', l: '地圖位置（緯度, 經度；可空白，或到地圖頁點選）', ph: '35.1856, 136.8992' },
    [{ k: 'hours', l: '營業時間', ph: '9:00–16:30' }, { k: 'closedDays', l: '公休日', ph: '例：週一' }],
    { head: '門票與預約' },
    [{ k: 'price', l: '價格／門票', ph: '大人 ¥500' }, { k: 'bookingRef', l: '預約代號 🔒' }],
    { k: 'bookingUrl', l: '購票／預約網址', t: 'url' },
    [{ k: 'estCost', l: '預估花費', t: 'number' }, { k: 'estCur', l: '幣別', opts: [['JPY', '日圓'], ['TWD', '台幣']] }],
    { head: '誰去、狀態' },
    { k: 'memberIds', l: '參加成員（不勾＝全家）', multi: memberOpts() },
    [{ k: 'status', l: '狀態', opts: Object.entries(STATUS) }, { k: 'priority', l: '優先度', opts: Object.entries(PRIORITY) }],
    { k: 'rainPlanId', l: '雨天備案（下雨時改去哪）', opts: [['', '（沒有）'], ...others.map((x) => [x.id, `${x.date ? md(x.date) : '想去'}・${x.title}`])] },
    { head: '其他' },
    { k: 'note', l: '備註', area: 1, ph: '必吃、拍照點、注意事項' },
    { k: 'cardId', l: '連到交通／住宿資料', opts: [['', '（沒有）'], ...arr('cards').filter((c) => ['flight', 'train', 'pass', 'car', 'hotel'].includes(c.sec)).map((c) => [c.id, `${SECS[c.sec]}・${c.title}`])] },
    { k: 'links', l: '參考連結（一行一個，https 開頭：部落格、官網、IG）', area: 1, rows: 2 },
  ], { estCur: 'JPY', status: 'confirmed', priority: 'must', memberIds: [], ...e, links: Array.isArray(e.links) ? e.links.join('\n') : (e.links || e.link || ''), ll: llText(e) }, (o) => {
    setLL(o);
    if (o.seq == null) o.seq = Date.now();
    o.links = String(o.links || '').split(/\s+/).filter((u) => /^https:\/\//.test(u)); o.link = '';
    put('events', o); toast(isNew ? '接到新任務！' : '記錄完成！');
  }, isNew ? null : () => { del('events', e.id); toast('任務已移除'); });
}
export const newEvent = (date) => editEvent({ date: date ?? days()[focusIndex()]?.date, time: '', title: '', place: '', kind: '景點', note: '' });

/** Copy of an item (same day unless a date is given). */
export function duplicateEvent(e, date) { const { id, ...rest } = e; put('events', { ...rest, date: date ?? e.date, seq: (e.seq ?? 0) + 1, title: rest.title }); toast('已複製一份'); }
export function moveEvent(e, date) { put('events', { ...e, date, seq: Date.now() }); toast(date ? `已移到 ${dayLabel(date)}` : '已移回想去清單'); }
export function copyDay(from, to) { itemsOn(from).forEach((e, i) => { const { id, ...rest } = e; put('events', { ...rest, date: to, seq: Date.now() + i }); }); toast(`已把 ${md(from)} 的行程複製到 ${md(to)}`); }
export function swapDays(a, b) {
  const A = itemsOn(a), B = itemsOn(b);
  A.forEach((e) => { loc.edits.events[e.id] = { ...e, date: b }; }); B.forEach((e) => { loc.edits.events[e.id] = { ...e, date: a }; });
  const da = days().find((d) => d.date === a), db = days().find((d) => d.date === b);
  if (da && db) { put('days', { id: da.id, date: a, title: db.title, city: db.city, note: db.note }); put('days', { id: db.id, date: b, title: da.title, city: da.city, note: da.note }); }
  else put('events', A[0] || B[0]);
  toast(`${md(a)} 和 ${md(b)} 的行程已對調`);
}
/** Turn an item's estimated cost into an expense record. */
export function costToExpense(e) {
  const cat = { 餐廳: '餐飲', 交通: '交通', 住宿: '住宿', 購物: '購物', 景點: '門票', 活動: '門票' }[e.kind] || '其他';
  editExpense({ date: e.date || days()[focusIndex()]?.date, amt: +e.estCost || '', cur: e.estCur === 'TWD' ? 'TWD' : 'JPY', cat, title: e.title, payerId: st.members[loc.prefs.me] ? loc.prefs.me : members()[0]?.id || '', itemId: e.id });
}

export function dayMenu(d) {
  const others = days().filter((x) => x.date !== d.date).map((x) => [x.date, `第${x.i + 1}天 ${dayLabel(x.date)}`]);
  openForm(`第 ${d.i + 1} 關｜${dayLabel(d.date)}`, [
    { k: 'title', l: '當日標題', ph: '例：犬山城、名古屋城' },
    { k: 'city', l: '主要城市', ph: '例：名古屋' },
    { k: 'note', l: '當日備註', area: 1 },
    { head: '走散集合點（空白＝當晚飯店）' },
    [{ k: 'meet', l: '集合點', ph: '例：名古屋站金時計' }, { k: 'meetJa', l: '日文名稱或地址', ph: '例：名古屋駅 金の時計' }],
    { head: '整天操作（選了才會執行）' },
    { k: 'copyTo', l: '把這天的行程複製到', opts: [['', '（不複製）'], ...others] },
    { k: 'swapWith', l: '和哪一天整天對調', opts: [['', '（不對調）'], ...others] },
  ], { ...d, copyTo: '', swapWith: '' }, (o) => {
    put('days', { id: d.id, date: d.date, title: o.title, city: o.city, note: o.note, meet: o.meet, meetJa: o.meetJa });
    if (o.copyTo) copyDay(d.date, o.copyTo);
    if (o.swapWith) swapDays(d.date, o.swapWith);
    if (!o.copyTo && !o.swapWith) toast('關卡資料已更新');
  });
}
export const editDay = (d) => dayMenu(d);
/** Just the 走散集合點 of one day (from the 求救訊號 page). */
export function editMeet(d) {
  openForm(`走散集合點｜${dayLabel(d.date)}`, [{ k: 'meet', l: '集合點', ph: '例：名古屋站金時計' }, { k: 'meetJa', l: '日文名稱或地址（導航、給路人看）', ph: '例：名古屋駅 金の時計' }], d, (o) => {
    put('days', { id: d.id, date: d.date, title: d.title, city: d.city, note: d.note, meet: o.meet, meetJa: o.meetJa }); toast(o.meet ? '集合點已更新' : '集合點改回當晚飯店');
  }, null, '走散了就到這裡會合。空白的話預設是當晚的飯店大廳。');
}

export function editExpense(x) {
  const isNew = !x.id; const ms = memberOpts(); const r = +st.trip.defaultRate || 0;
  const custom = x.custom || {};
  const cf = []; for (let i = 0; i < ms.length; i += 2) cf.push(ms.slice(i, i + 2).map(([id, name]) => ({ k: 'c_' + id, l: `${name} 分到`, t: 'number', ph: '平均' })));
  const o0 = { cur: 'JPY', rate: r, method: 'cash', splitIds: [], ...x }; cf.flat().forEach((f) => { o0[f.k] = custom[f.k.slice(2)] ?? ''; });
  openForm(isNew ? '記一筆花費' : '編輯花費', [
    [{ k: 'amt', l: '金額', t: 'number', req: 1 }, { k: 'cur', l: '幣別', opts: [['JPY', '日圓 ¥'], ['TWD', '台幣 NT$']] }],
    [{ k: 'cat', l: '分類', opts: CATS }, { k: 'method', l: '付款方式', opts: Object.entries(METHODS) }],
    { k: 'title', l: '項目', ph: '例：一蘭拉麵' },
    [{ k: 'date', l: '日期', opts: dayOpts() }, { k: 'time', l: '時間', t: 'time' }],
    { k: 'payerId', l: '誰付的', opts: ms.length ? ms : [['', '（先到更多 → 隊伍成員新增）']] },
    { k: 'splitIds', l: '誰要分攤（不勾＝全部平分）', multi: ms },
    { head: '不均分（可空白，空白的人平分剩下的）' }, ...cf,
    [{ k: 'rate', l: '匯率（1 日圓＝? 台幣）', t: 'number' }, { k: 'taxFree', l: '免稅', check: 1 }],
    { k: 'photo', l: '收據照片', photo: 1 },
    { k: 'note', l: '備註' },
  ], o0, (o) => {
    o.title = o.title || o.cat; o.custom = {};
    Object.keys(o).filter((k) => k.startsWith('c_')).forEach((k) => { if (o[k] !== '' && o[k] != null) o.custom[k.slice(2)] = +o[k]; delete o[k]; });
    if (o.splitIds.length === members().length) o.splitIds = [];
    if (!o.rate) o.rate = r;
    put('expenses', o); if (o.checkId && st.checks[o.checkId]) put('checks', { ...st.checks[o.checkId], expId: o.id });
    toast(isNew ? `獲得一筆紀錄：${o.cur === 'TWD' ? 'NT$' : '¥'}${Math.round(o.amt || 0).toLocaleString('zh-TW')}` : '記錄完成！');
  }, isNew ? null : () => { del('expenses', x.id); toast('已刪除這筆花費'); }, '刷卡的話可以把匯率改成帳單上的實際匯率。');
}
/** 換匯紀錄 for the cash wallet. */
export function editCash(c) {
  const isNew = !c.id;
  openForm(isNew ? '記錄換匯' : '編輯換匯', [
    [{ k: 'jpy', l: '換到多少日圓', t: 'number', req: 1 }, { k: 'twd', l: '花了多少台幣', t: 'number' }],
    [{ k: 'date', l: '日期', t: 'date' }, { k: 'memberId', l: '誰的錢包', opts: [['', '全家共用'], ...memberOpts()] }],
    { k: 'note', l: '備註', ph: '例：台灣銀行、機場換匯' },
  ], { date: ymd(), ...c }, (o) => { put('cash', o); toast('記錄完成！'); }, isNew ? null : () => { del('cash', c.id); toast('已刪除'); });
}

const L = (t) => `${t} 🔒`; // 🔒 = shared only encrypted (家庭密語)
export const SECICON = { flight: 'plane', train: 'train', pass: 'ticket', car: 'car', ic: 'ic', hotel: 'bed', ticket: 'flag', doc: 'book', contact: 'sos' };
export const AMENITIES = ['投幣洗衣機', '大浴場', '寄放行李', '停車場', '免費 Wi-Fi', '加濕器', '微波爐', '嬰兒床'];
export const FARE = { reserved: '指定席', free: '自由席', pass: '用票券', ic: 'IC 卡' };
export const PAY = { paid: '已付清', hotel: '到店付', deposit: '付了訂金' };
const INTRO = '標 🔒 的欄位（訂位代號、地址、電話…）不會公開，要分享給家人請用「更多 → 家庭密語」加密。';

/** The edit form for any card, by its kind. */
export function editCard(c) {
  const isNew = !c.id; const f = FORMS[c.sec] || FORMS.ticket;
  const fields = f(c); const defaults = DEFAULTS[c.sec] || {};
  openForm(`${isNew ? '新增' : '編輯'}${isDoc(c) ? '文件' : SECS[c.sec] || '資訊'}`, fields, { ...defaults, ...c, ll: llText(c) }, (o) => {
    if (c.sec === 'hotel') setLL(o); else delete o.ll;
    if (!o.title) o.title = autoTitle(o);
    if (o.sec === 'pass' || o.sec === 'ic') o.memberIds = o.memberIds || [];
    if (isDoc(o)) o.sec = secOf(o.dtype);
    put('cards', o); toast('記錄完成！');
    // a new document: open it right away so its files can be added
    if (isNew && isDoc(o)) setTimeout(() => window.dispatchEvent(new CustomEvent('opencard', { detail: o.id })), 50);
  }, isNew ? null : () => { del('cards', c.id); removeAllFiles(c.id); toast('已刪除'); }, isDoc(c) ? '檔案（圖片、PDF）存檔後在詳細頁加入，只存在這支手機。標 🔒 的內容要用家庭密語加密才會分享。' : INTRO);
}
const DEFAULTS = { ticket: { memberId: '', dtype: 'admission' }, doc: { memberId: '', dtype: 'other' }, contact: { kind: 'other' }, hotel: { checkInTime: '15:00', checkOutTime: '10:00', rooms: 1, paymentStatus: 'paid', costCur: 'TWD', amenities: [] }, ic: { lowThreshold: 1000, type: 'Suica' }, train: { fareType: 'reserved', purchased: false }, car: { fuelPolicy: '滿油還車' } };
export function autoTitle(o) {
  if (o.sec === 'flight') return [o.flightNo, o.from && o.to ? `${o.from} → ${o.to}` : ''].filter(Boolean).join(' ') || '航班';
  if (o.sec === 'train') return o.fromStation && o.toStation ? `${o.fromStation} → ${o.toStation}` : '鐵路';
  if (o.sec === 'ic') return `${member(o.memberId)?.name || ''}的 ${o.type || 'IC 卡'}`;
  if (o.sec === 'car') return o.company || '租車';
  if (isDoc(o)) return DTYPES[dtypeOf(o)][0];
  return SECS[o.sec] || '資訊';
}
const seatFields = () => { const ms = members(); const out = []; for (let i = 0; i < ms.length; i += 2) out.push(ms.slice(i, i + 2).map((m) => ({ k: 'seat_' + m.id, l: L(`${m.name} 座位`), ph: '32A' }))); return out; };
const FORMS = {
  flight: () => [
    { k: 'title', l: '名稱（空白會自動用航班號）', ph: '例：去程' },
    [{ k: 'airline', l: '航空公司', ph: '星宇航空' }, { k: 'flightNo', l: '航班號', ph: 'JX838', req: 1 }],
    { head: '出發（當地時間）' },
    [{ k: 'from', l: '機場', ph: '桃園 TPE' }, { k: 'fromTerminal', l: '航廈', ph: 'T1' }],
    [{ k: 'departDate', l: '日期', t: 'date', req: 1 }, { k: 'departTime', l: '起飛', t: 'time' }],
    { head: '抵達（當地時間）' },
    [{ k: 'to', l: '機場', ph: '名古屋中部 NGO' }, { k: 'toTerminal', l: '航廈' }],
    [{ k: 'arriveDate', l: '日期', t: 'date' }, { k: 'arriveTime', l: '降落', t: 'time' }],
    { head: '訂位與行李' },
    [{ k: 'bookingRef', l: L('訂位代號') }, { k: 'checkInDeadline', l: '報到截止', t: 'time' }],
    ...seatFields(),
    { k: 'baggage', l: '行李額度', ph: '托運 23kg×2、手提 7kg' },
    { k: 'link', l: '電子機票／航空公司連結', t: 'url' },
    { k: 'note', l: '備註', area: 1, rows: 2 },
  ],
  train: () => [
    [{ k: 'date', l: '日期', t: 'date', req: 1 }, { k: 'line', l: '路線／列車', ph: '北陸新幹線' }],
    [{ k: 'fromStation', l: '出發站', req: 1, ph: '名古屋' }, { k: 'fromJa', l: '日文站名', ph: '名古屋駅' }],
    [{ k: 'toStation', l: '到達站', req: 1, ph: '金澤' }, { k: 'toJa', l: '日文站名', ph: '金沢駅' }],
    [{ k: 'departTime', l: '發車', t: 'time' }, { k: 'arriveTime', l: '抵達', t: 'time' }],
    [{ k: 'trainNo', l: '車次', ph: 'しらさぎ 5号' }, { k: 'platform', l: '月台', ph: '12' }],
    [{ k: 'car', l: '車廂', ph: '5 號車' }, { k: 'seats', l: '座位', ph: '8A–8D' }],
    [{ k: 'fareType', l: '票種', opts: Object.entries(FARE) }, { k: 'fare', l: '票價（每人日圓）', t: 'number' }],
    { k: 'purchased', l: '已經買票', check: 1 },
    { k: 'transferNote', l: '轉乘說明', area: 1, rows: 2, ph: '例：敦賀站下車，同一層對面月台轉車，約 10 分鐘' },
    { k: 'link', l: '時刻表／購票連結', t: 'url' },
    { k: 'note', l: '備註', area: 1, rows: 2 },
  ],
  pass: () => [
    { k: 'title', l: '票券名稱', req: 1, ph: '例：北陸地區鐵路周遊券' },
    [{ k: 'validFrom', l: '開始', t: 'date' }, { k: 'validTo', l: '到期', t: 'date' }],
    { k: 'coverage', l: '適用範圍', area: 1, rows: 2, ph: '可搭的路線、區間' },
    [{ k: 'price', l: '價格（每人）', ph: '¥5,090' }, { k: 'activateDate', l: '啟用日', t: 'date' }],
    { k: 'exchangePlace', l: '兌換地點', ph: '例：金澤站綠色窗口' },
    { k: 'memberIds', l: '誰有這張票', multi: memberOpts() },
    [{ k: 'bookingRef', l: L('訂單編號') }, { k: 'link', l: '說明／購買連結', t: 'url' }],
    { k: 'note', l: '備註', area: 1, rows: 2 },
  ],
  car: () => [
    [{ k: 'company', l: '租車公司', req: 1 }, { k: 'carType', l: '車型' }],
    { k: 'pickupPlace', l: '取車地點' },
    [{ k: 'pickupDate', l: '取車日', t: 'date', req: 1 }, { k: 'pickupTime', l: '時間', t: 'time' }],
    { k: 'dropoffPlace', l: '還車地點' },
    [{ k: 'dropoffDate', l: '還車日', t: 'date' }, { k: 'dropoffTime', l: '時間', t: 'time' }],
    [{ k: 'bookingRef', l: L('預約編號') }, { k: 'emergencyPhone', l: L('緊急聯絡電話') }],
    { k: 'insurance', l: '保險內容' },
    [{ k: 'fuelPolicy', l: '加油規則' }, { k: 'etc', l: '有 ETC 卡', check: 1 }],
    { k: 'note', l: '備註', area: 1, rows: 2 },
  ],
  ic: () => [
    [{ k: 'memberId', l: '誰的卡', opts: memberOpts() }, { k: 'type', l: '種類', opts: ['Suica', 'ICOCA', 'manaca', 'PASMO', 'TOICA', '其他'] }],
    [{ k: 'balance', l: '目前餘額（日圓）', t: 'number' }, { k: 'lowThreshold', l: '低於多少提醒', t: 'number' }],
    { k: 'last4', l: L('卡號末四碼') },
    { k: 'note', l: '備註' },
  ],
  hotel: () => [
    { k: 'title', l: '中文名稱／簡稱', req: 1, ph: '例：名古屋飯店' },
    { k: 'nameJa', l: L('日文名稱（給司機看）') },
    { k: 'nameEn', l: L('英文名稱（對訂房網站）') },
    { k: 'addressJa', l: L('日文地址') },
    [{ k: 'postal', l: L('郵遞區號'), ph: '〒450-0002' }, { k: 'nearestStation', l: '最近車站・步行', ph: '名古屋站 步行 5 分' }],
    { k: 'mapUrl', l: L('Google Maps 連結'), t: 'url' },
    { k: 'll', l: L('地圖位置（緯度, 經度）'), ph: '35.17, 136.88' },
    { head: '入住與退房' },
    [{ k: 'checkIn', l: '入住日', t: 'date', req: 1 }, { k: 'checkInTime', l: '時間', t: 'time' }],
    [{ k: 'checkOut', l: '退房日', t: 'date', req: 1 }, { k: 'checkOutTime', l: '時間', t: 'time' }],
    { head: '訂房' },
    [{ k: 'platform', l: '訂房平台', ph: 'Agoda、Booking.com、官網' }, { k: 'bookingRef', l: L('訂單編號') }],
    [{ k: 'roomType', l: '房型', ph: '家庭房' }, { k: 'rooms', l: '房間數', t: 'number' }],
    [{ k: 'guestsPerRoom', l: '每房人數', t: 'number' }, { k: 'freeCancelUntil', l: '免費取消期限', t: 'date' }],
    [{ k: 'cost', l: '費用', t: 'number' }, { k: 'costCur', l: '幣別', opts: [['TWD', '台幣'], ['JPY', '日圓']] }],
    { k: 'paymentStatus', l: '付款狀態', opts: Object.entries(PAY) },
    { k: 'breakfast', l: '含早餐', check: 1 },
    { k: 'breakfastInfo', l: '早餐時間與地點', ph: '6:30–10:00 2 樓餐廳' },
    { head: '聯絡與設施' },
    [{ k: 'phone', l: L('電話') }, { k: 'email', l: L('Email'), t: 'email' }],
    { k: 'amenities', l: '設施', multi: AMENITIES.map((a) => [a, a]) },
    { k: 'link', l: '訂房確認信／網址', t: 'url' },
    { k: 'note', l: '備註', area: 1, rows: 2 },
  ],
  ticket: (c) => [
    { k: 'title', l: '名稱', req: 1, ph: '例：Visit Japan Web QR、合掌村一日團' },
    { k: 'dtype', l: '類型', opts: Object.entries(DTYPES).map(([k, v]) => [k, v[0]]) },
    [{ k: 'memberId', l: '誰的', opts: [['', '全家'], ...members().map((m) => [m.id, m.name])] }, { k: 'date', l: '使用日期', t: 'date' }],
    { k: 'eventId', l: '關聯行程（當天會出現在「今日」）', opts: [['', '（沒有）'], ...arr('events').filter((e) => e.date).sort(byTime).map((e) => [e.id, `${md(e.date)} ${e.title}`])] },
    { k: 'lines', l: L('內容（訂單編號、集合時間…）'), area: 1, rows: 3 },
    { k: 'note', l: '備註', area: 1, rows: 2 },
    { k: 'link', l: '連結（https://…）', t: 'url' },
  ],
  contact: () => [
    { k: 'title', l: '名稱', req: 1, ph: '例：國泰產險海外急難救助' },
    { k: 'kind', l: '種類', opts: Object.entries(CKINDS) },
    [{ k: 'tel', l: '電話', t: 'tel', ph: '例：+886-2-1234-5678' }, { k: 'tel2', l: '第二支電話', t: 'tel' }],
    { k: 'hours', l: '服務時間', ph: '例：24 小時、中文可' },
    { k: 'bookingRef', l: L('保單號碼／會員編號（不要填卡號）') },
    { k: 'note', l: '備註', area: 1, rows: 2 },
  ],
};
FORMS.doc = FORMS.ticket;

/** Quick balance update for an IC card. */
export function editBalance(c) {
  openForm(`更新餘額：${c.title}`, [{ k: 'balance', l: '目前餘額（日圓）', t: 'number', req: 1 }], c, (o) => { put('cards', o); toast(`餘額 ¥${Math.round(o.balance || 0).toLocaleString('zh-TW')}`); });
}
/** A hotel's cost as an expense record. */
export function hotelToExpense(c) {
  editExpense({ date: c.checkIn, amt: +c.cost || '', cur: c.costCur === 'TWD' ? 'TWD' : 'JPY', cat: '住宿', title: c.title, method: 'card', payerId: st.members[loc.prefs.me] ? loc.prefs.me : members()[0]?.id || '', cardId: c.id });
}

/** One of the family's own phrases (shared like everything else in the itinerary). */
export function editPhrase(p, sits) {
  const isNew = !p.id;
  openForm(isNew ? '自己加一句常用語' : '編輯常用語', [
    { k: 'cat', l: '分類', opts: [...sits, '自訂'] },
    { k: 'zh', l: '中文', req: 1 },
    { k: 'ja', l: '日文（可以從 Google 翻譯複製貼上）', req: 1, area: 1, rows: 2 },
    { k: 'ro', l: '羅馬拼音（可空白）' },
  ], { cat: '自訂', ...p }, (o) => { delete o.own; put('phrases', o); toast(isNew ? '學會新咒語了！' : '記錄完成！'); }, isNew ? null : () => { del('phrases', p.id); toast('已刪除'); }, '「___」可以當作填空的位置。');
}

/** A packing or shopping list item. */
export function editCheck(c) {
  const isNew = !c.id; const buy = c.list === 'buy';
  const fam = members().map((m) => m.name);
  const fields = buy ? [
    [{ k: 'text', l: '商品名稱', req: 1 }, { k: 'qty', l: '數量', t: 'number' }],
    { k: 'nameJa', l: '日文名稱（給店員看）', ph: '例：アリナミンEXプラス' },
    [{ k: 'group', l: '在哪種店買', opts: SHOPS }, { k: 'area', l: '地區／分店', ph: '例：金澤 近江町' }],
    { k: 'forWhom', l: '幫誰買（親友名字＝代購）', ph: ['自己家', ...fam].join('、') },
    [{ k: 'budget', l: '預算（每個，日圓）', t: 'number' }, { k: 'price', l: '實際花了（日圓）', t: 'number' }],
    [{ k: 'done', l: '已經買到', check: 1 }, { k: 'reimbursed', l: '代購已收款', check: 1 }],
    { k: 'photo', l: '商品照片（直接拿給店員看）', photo: 1 },
    { k: 'note', l: '備註' },
  ] : [
    [{ k: 'text', l: '東西', req: 1 }, { k: 'qty', l: '數量', t: 'number' }],
    [{ k: 'group', l: '分類', opts: PACK_GROUPS }, { k: 'owner', l: '誰的', opts: [['', '公用'], ...memberOpts()] }],
    { k: 'bag', l: '放哪個行李', opts: [['', '（還沒決定）'], ...Object.entries(BAGS)] },
    [{ k: 'done', l: '已打包', check: 1 }, { k: 'back', l: '回程已收回', check: 1 }],
    { k: 'note', l: '備註' },
  ];
  openForm(isNew ? (buy ? '新增要買的東西' : '新增行李') : (buy ? '購物清單' : '行李清單'), fields, { qty: 1, ...c }, (o) => { o.qty = +o.qty || 1; put('checks', o); toast('記錄完成！'); }, isNew ? null : () => { del('checks', c.id); toast('已刪除'); });
}
/** A bought item's price as an expense. */
export function buyToExpense(c) {
  const cat = { 藥妝店: '藥妝', 伴手禮店: '伴手禮' }[c.group] || '購物';
  editExpense({ ...quickDefaults(), method: 'card', amt: +c.price || '', cat, title: c.text, note: c.forWhom ? `幫 ${c.forWhom} 買` : '', checkId: c.id });
}

export function editMember(m) {
  const isNew = !m.id;
  openForm(isNew ? '新的隊伍成員' : `隊伍成員：${m.name}`, [
    [{ k: 'name', l: '名字／暱稱', req: 1 }, { k: 'role', l: '權限', opts: [['editor', '可編輯'], ['viewer', '只能看']] }],
    { k: 'color', l: '代表顏色', colors: COLORS },
    { k: 'romanName', l: '日文拼音名（羅馬拼音，填表、訂位用）', ph: '例：CHANG YA CHUN' },
    { k: 'allergies', l: '過敏／飲食限制', ph: '例：蝦、花生' },
    [{ k: 'medications', l: '常用藥物' }, { k: 'bloodType', l: '血型', opts: ['', 'A', 'B', 'O', 'AB'] }],
    { k: 'phone', l: '手機號碼／LINE ID' },
  ], { color: COLORS[members().length % COLORS.length], role: 'editor', ...m }, (o) => { put('members', o); toast(isNew ? `${o.name} 加入了隊伍！` : '記錄完成！'); }, isNew ? null : () => { del('members', m.id); toast('成員已移除'); },
  '電話、過敏、藥物這些個人資料只存在這支手機；要分享給家人，請用「更多 → 家庭密語」加密後再放上網。');
}

