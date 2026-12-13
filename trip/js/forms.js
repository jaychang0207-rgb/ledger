// Edit forms for each kind of record, shared by every page that can add or edit it.
import { put, del, days, members, st, focusIndex, loc } from './store.js';
import { openForm } from './ui.js';
import { toast, dayLabel, ymd } from './util.js';
import { KINDS } from './sprites.js';

export const CATS = ['餐飲', '交通', '住宿', '門票', '購物', '伴手禮', '藥妝', '其他'];
export const SECS = { flight: '機票・航班', hotel: '住宿', ticket: '票券・預約', doc: '證件・保險' };
export const SECRPG = { flight: '傳送門', hotel: '旅店', ticket: '通行證', doc: '冒險者證件' };
export const COLORS = ['#4a8cff', '#ff6b8a', '#ffd54a', '#72e38f', '#c58cff', '#ff9f43', '#5ee0e0', '#f2f2f2'];
const dayOpts = () => days().map((d) => [d.date, `第${d.i + 1}天 ${dayLabel(d.date)}`]);
const memberOpts = () => members().map((m) => [m.id, m.name]);

export function editEvent(e) {
  const isNew = !e.id;
  openForm(isNew ? '新增任務（行程）' : '編輯任務（行程）', [
    { k: 'title', l: '行程名稱', req: 1 },
    [{ k: 'time', l: '開始時間', t: 'time' }, { k: 'kind', l: '類型', opts: KINDS }],
    { k: 'date', l: '日期', opts: dayOpts() },
    { k: 'place', l: '地點（會產生地圖導航）', ph: '例：名古屋城' },
    { k: 'note', l: '備註', area: 1, ph: '必吃、拍照點、注意事項' },
    { k: 'link', l: '參考連結（https://…）', t: 'url' },
  ], e, (o) => { if (o.seq == null) o.seq = Date.now(); put('events', o); toast(isNew ? '接到新任務！' : '記錄完成！'); }, isNew ? null : () => { del('events', e.id); toast('任務已移除'); });
}
export const newEvent = (date) => editEvent({ date: date || days()[focusIndex()]?.date, time: '', title: '', place: '', kind: '景點', note: '', link: '' });

export function editDay(d) {
  openForm(`第 ${d.i + 1} 關｜${dayLabel(d.date)}`, [
    { k: 'title', l: '當日標題', ph: '例：犬山城、名古屋城' },
    { k: 'city', l: '主要城市', ph: '例：名古屋' },
    { k: 'note', l: '當日備註', area: 1 },
  ], d, (o) => { put('days', { id: d.id, date: d.date, title: o.title, city: o.city, note: o.note }); toast('關卡資料已更新'); });
}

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

