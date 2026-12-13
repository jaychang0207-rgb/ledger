// Edit forms for each kind of record, shared by every page that can add or edit it.
import { put, del, days, members, st, focusIndex, loc, arr, byTime, itemsOn, STATUS, PRIORITY } from './store.js';
import { openForm } from './ui.js';
import { toast, dayLabel, ymd, md } from './util.js';
import { KINDS } from './sprites.js';

export const CATS = ['餐飲', '交通', '住宿', '門票', '購物', '伴手禮', '藥妝', '其他'];
export const SECS = { flight: '機票・航班', hotel: '住宿', ticket: '票券・預約', doc: '證件・保險' };
export const SECRPG = { flight: '傳送門', hotel: '旅店', ticket: '通行證', doc: '冒險者證件' };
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
    [{ k: 'hours', l: '營業時間', ph: '9:00–16:30' }, { k: 'closedDays', l: '公休日', ph: '例：週一' }],
    { head: '門票與預約' },
    [{ k: 'price', l: '價格／門票', ph: '大人 ¥500' }, { k: 'bookingRef', l: '預約代號' }],
    { k: 'bookingUrl', l: '購票／預約網址', t: 'url' },
    [{ k: 'estCost', l: '預估花費', t: 'number' }, { k: 'estCur', l: '幣別', opts: [['JPY', '日圓'], ['TWD', '台幣']] }],
    { head: '誰去、狀態' },
    { k: 'memberIds', l: '參加成員（不勾＝全家）', multi: memberOpts() },
    [{ k: 'status', l: '狀態', opts: Object.entries(STATUS) }, { k: 'priority', l: '優先度', opts: Object.entries(PRIORITY) }],
    { k: 'rainPlanId', l: '雨天備案（下雨時改去哪）', opts: [['', '（沒有）'], ...others.map((x) => [x.id, `${x.date ? md(x.date) : '想去'}・${x.title}`])] },
    { head: '其他' },
    { k: 'note', l: '備註', area: 1, ph: '必吃、拍照點、注意事項' },
    { k: 'links', l: '參考連結（一行一個，https 開頭：部落格、官網、IG）', area: 1, rows: 2 },
  ], { estCur: 'JPY', status: 'confirmed', priority: 'must', memberIds: [], ...e, links: Array.isArray(e.links) ? e.links.join('\n') : (e.links || e.link || '') }, (o) => {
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
  const r = +st.trip.defaultRate || 0; const jpy = e.estCur === 'TWD' && r ? Math.round(+e.estCost / r) : +e.estCost;
  const cat = { 餐廳: '餐飲', 交通: '交通', 住宿: '住宿', 購物: '購物', 景點: '門票', 活動: '門票' }[e.kind] || '其他';
  editExpense({ date: e.date || days()[focusIndex()]?.date, amt: jpy || '', cat, title: e.title, payerId: st.members[loc.prefs.me] ? loc.prefs.me : members()[0]?.id || '', note: e.estCur === 'TWD' ? `由台幣 ${e.estCost} 換算` : '', itemId: e.id });
}

export function dayMenu(d) {
  const others = days().filter((x) => x.date !== d.date).map((x) => [x.date, `第${x.i + 1}天 ${dayLabel(x.date)}`]);
  openForm(`第 ${d.i + 1} 關｜${dayLabel(d.date)}`, [
    { k: 'title', l: '當日標題', ph: '例：犬山城、名古屋城' },
    { k: 'city', l: '主要城市', ph: '例：名古屋' },
    { k: 'note', l: '當日備註', area: 1 },
    { head: '整天操作（選了才會執行）' },
    { k: 'copyTo', l: '把這天的行程複製到', opts: [['', '（不複製）'], ...others] },
    { k: 'swapWith', l: '和哪一天整天對調', opts: [['', '（不對調）'], ...others] },
  ], { ...d, copyTo: '', swapWith: '' }, (o) => {
    put('days', { id: d.id, date: d.date, title: o.title, city: o.city, note: o.note });
    if (o.copyTo) copyDay(d.date, o.copyTo);
    if (o.swapWith) swapDays(d.date, o.swapWith);
    if (!o.copyTo && !o.swapWith) toast('關卡資料已更新');
  });
}
export const editDay = (d) => dayMenu(d);

export function editExpense(x) {
  const isNew = !x.id; const ms = memberOpts();
  openForm(isNew ? '記一筆花費' : '編輯花費', [
    [{ k: 'amt', l: '金額（日圓）', t: 'number', req: 1 }, { k: 'cat', l: '分類', opts: CATS }],
    { k: 'title', l: '項目', ph: '例：一蘭拉麵' },
    [{ k: 'date', l: '日期', opts: dayOpts() }, { k: 'payerId', l: '誰付的', opts: ms.length ? ms : [['', '（先到更多 → 隊伍成員新增）']] }],
    { k: 'note', l: '備註' },
  ], x, (o) => { o.title = o.title || o.cat; put('expenses', o); toast(isNew ? `獲得一筆紀錄：¥${Math.round(o.amt || 0).toLocaleString('zh-TW')}` : '記錄完成！'); }, isNew ? null : () => { del('expenses', x.id); toast('已刪除這筆花費'); });
}
export function newExpense() {
  const t = ymd(); const ds = days(); const date = ds.some((d) => d.date === t) ? t : ds[focusIndex()]?.date;
  const meId = st.members[loc.prefs.me] ? loc.prefs.me : members()[0]?.id;
  editExpense({ date, amt: '', cat: '餐飲', title: '', payerId: meId || '', note: '' });
}

export function editCard(c) {
  const isNew = !c.id; const hotel = c.sec === 'hotel';
  const f = [{ k: 'title', l: '標題', req: 1 }, { k: 'sec', l: '分類', opts: Object.entries(SECS) }];
  if (hotel) f.push([{ k: 'checkIn', l: '入住日', t: 'date' }, { k: 'checkOut', l: '退房日', t: 'date' }], { k: 'nameJa', l: '飯店日文名稱（給司機看）' }, { k: 'addressJa', l: '日文地址（給司機看）' });
  f.push({ k: 'lines', l: '內容（班機、地址、訂位代號…）', area: 1, rows: 4 }, { k: 'link', l: '連結（https://…，例如訂房確認信）', t: 'url' });
  openForm(isNew ? '新增資訊' : '編輯資訊', f, c, (o) => { put('cards', o); toast('記錄完成！'); }, isNew ? null : () => { del('cards', c.id); toast('已刪除'); });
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
  '電話、過敏、藥物這些個人資料只存在這支手機，不會放到網路上。');
}

