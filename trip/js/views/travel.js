// 交通與住宿: flights, trains, passes, rental cars, IC cards and hotels —
// the 更多 pages, the detail sheet for one card, and what the 今日 page should say about them.
import { arr, members, member, readOnly, base, secret, hasPass, days } from '../store.js';
import { esc, fmt, md, dayLabel, addDays, ymd, mapDir, mapSearch, safeUrl, diffDays, parseDate } from '../util.js';
import { icon } from '../sprites.js';
import { SECS, SECRPG, SECICON, FARE, PAY } from '../forms.js';
import { isDoc, docDetail, CKINDS, DTYPES, dtypeOf } from './docs.js';

const cards = (sec) => arr('cards').filter((c) => c.sec === sec);
const when = (d, t) => [d ? dayLabel(d) : '', t || ''].filter(Boolean).join(' ');
const tel = (n) => `<a href="tel:${esc(String(n).replace(/[^\d+]/g, ''))}">${esc(n)}</a>`;
const lockNote = (v) => (v ? esc(v) : base.secret && secret.state !== 'open' ? '<span class="blank">🔒 輸入家庭密語後顯示</span>' : '<span class="blank">未填</span>');
const airportQ = (s) => (/機場|空港|airport/i.test(s) ? s : `${s} 機場`);
const stationQ = (ja, zh) => ja || (zh ? `${zh}駅` : '');

/** Departure time of a flight as a Date (phone's clock; flights are entered in local time). */
export function departs(c) { if (!c.departDate) return null; const d = parseDate(c.departDate); const [h, m] = String(c.departTime || '00:00').split(':').map(Number); d.setHours(h || 0, m || 0); return d; }
function countdown(c) {
  const t = departs(c); if (!t || !c.departTime) return ''; const min = Math.round((t - Date.now()) / 6e4);
  if (min < 0 || min > 48 * 60) return ''; return `起飛倒數 ${Math.floor(min / 60)} 小時 ${min % 60} 分`;
}
const timeOf = (c) => ({ flight: c.departTime, train: c.departTime, car: c.pickupTime }[c.sec] || '');

/** Flights, trains and car pick-ups/drop-offs on a date, in time order. */
export function transportOn(date) {
  return arr('cards').filter((c) => (c.sec === 'flight' && (c.departDate === date || c.arriveDate === date)) || (c.sec === 'train' && c.date === date) || (c.sec === 'car' && (c.pickupDate === date || c.dropoffDate === date)))
    .sort((a, b) => String(timeOf(a) || '99').localeCompare(String(timeOf(b) || '99')));
}

/** One-line summary used in lists. */
export function cardLine(c) {
  if (c.sec === 'flight') return `${when(c.departDate, c.departTime)} ${c.from || ''} → ${c.arriveTime ? c.arriveTime + ' ' : ''}${c.to || ''}`;
  if (c.sec === 'train') return `${when(c.date, c.departTime)}${c.arriveTime ? '～' + c.arriveTime : ''} ${c.line || ''}${c.purchased ? '・已買票' : c.fareType === 'reserved' ? '・還沒買票' : ''}`;
  if (c.sec === 'pass') return `${c.validFrom ? md(c.validFrom) : '?'} ～ ${c.validTo ? md(c.validTo) : '?'}${(c.memberIds || []).length ? '・' + c.memberIds.map((id) => member(id)?.name || '').join('、') : ''}`;
  if (c.sec === 'car') return `${when(c.pickupDate, c.pickupTime)} 取車 → ${c.dropoffDate ? md(c.dropoffDate) : ''} 還車`;
  if (c.sec === 'ic') return `餘額 ¥${fmt(c.balance)}${+c.balance < +(c.lowThreshold || 0) ? '・該儲值了' : ''}`;
  if (c.sec === 'hotel') return `${c.checkIn ? md(c.checkIn) : '?'} 入住 → ${c.checkOut ? md(c.checkOut) : '?'} 退房（${c.checkIn && c.checkOut ? diffDays(c.checkIn, c.checkOut) : '?'} 晚）`;
  return String(c.lines || '').split('\n')[0];
}
export const cardRow = (c, extra = '') => `<li>${icon(SECICON[c.sec] || 'mark', 'ic')}<button type="button" class="cardline" data-cs="${esc(c.id)}"><b>${esc(c.title)}</b><span class="pl">${esc(cardLine(c))}</span>${extra}</button></li>`;

/** Reminders for one day (checkout, flights, passes, IC balance, tickets not yet bought). */
export function reminders(date) {
  const out = []; const tmr = addDays(date, 1);
  cards('hotel').forEach((c) => {
    if (c.checkOut === date) out.push({ t: `今天${c.checkOutTime ? ` ${c.checkOutTime} 前` : ''}從「${c.title}」退房，大件行李可以請櫃台寄放`, id: c.id, cls: 'warn' }, { t: '退房前打開「道具欄 → 回程模式」，確認沒有東西留在房間', go: '#more-list', mode: 'back' });
    if (c.checkIn === date) out.push({ t: `今天入住「${c.title}」${c.checkInTime ? `（${c.checkInTime} 起）` : ''}`, id: c.id });
  });
  cards('flight').forEach((c) => {
    if (c.departDate === tmr) out.push({ t: `明天搭 ${c.flightNo || c.title}${c.departTime ? `，${c.departTime} 起飛` : ''}，記得線上報到、整理行李`, id: c.id, cls: 'warn' });
    if (c.departDate === date) out.push({ t: `今天搭 ${c.flightNo || c.title}${c.departTime ? `，${c.departTime} 起飛` : ''}${c.checkInDeadline ? `，${c.checkInDeadline} 前報到` : '，提早 2.5 小時到機場'}`, id: c.id, cls: 'warn' });
  });
  cards('pass').forEach((c) => {
    if (c.validTo === date) out.push({ t: `「${c.title}」今天到期`, id: c.id, cls: 'warn' });
    if (c.validTo === tmr) out.push({ t: `「${c.title}」明天到期`, id: c.id });
    if (c.activateDate === date) out.push({ t: `今天開始用「${c.title}」${c.exchangePlace ? `（兌換：${c.exchangePlace}）` : ''}`, id: c.id });
  });
  cards('train').forEach((c) => { if (c.date === date && !c.purchased && c.fareType === 'reserved') out.push({ t: `「${c.title}」還沒買票（指定席）`, id: c.id, cls: 'warn' }); });
  cards('car').forEach((c) => { if (c.pickupDate === date) out.push({ t: `今天取車（${c.company || c.title}）`, id: c.id }); if (c.dropoffDate === date) out.push({ t: `今天還車${c.dropoffTime ? ` ${c.dropoffTime} 前` : ''}，${c.fuelPolicy || '記得加油'}`, id: c.id }); });
  cards('ic').forEach((c) => { if (c.balance !== '' && c.balance != null && +c.balance < +(c.lowThreshold || 0)) out.push({ t: `${c.title} 餘額 ¥${fmt(c.balance)}，記得儲值`, id: c.id }); });
  return out;
}

/** Before departure: things still missing for transport and lodging. */
export function travelTodos() {
  const out = []; const today = ymd();
  if (base.secret && secret.state !== 'open') out.push({ t: '輸入家庭密語，才看得到訂位代號和飯店地址', go: '#more-lock' });
  cards('flight').forEach((c) => { if (!c.bookingRef) out.push({ t: `「${c.title}」還沒填訂位代號`, go: '#more-move' }); });
  cards('hotel').forEach((c) => {
    if (!c.nameJa && !c.addressJa) out.push({ t: `住宿「${c.title}」還沒填飯店日文名稱和地址`, go: '#more-inn' });
    if (c.freeCancelUntil && c.freeCancelUntil >= today && diffDays(today, c.freeCancelUntil) <= 14) out.push({ t: `「${c.title}」免費取消到 ${dayLabel(c.freeCancelUntil)}`, go: '#more-inn' });
  });
  const unpaid = cards('train').filter((c) => !c.purchased && c.fareType === 'reserved').length;
  if (unpaid) out.push({ t: `${unpaid} 段鐵路車票還沒買`, go: '#more-move' });
  return out;
}

// ---------- detail sheet ----------
export function cardSheet(c, phraseIdx = -1) {
  const ro = readOnly(); const rows = []; const acts = []; let files = '';
  const row = (k, v, raw) => { if (v !== '' && v != null && v !== false) rows.push(`<dt>${k}</dt><dd>${raw ? v : esc(v)}</dd>`); };
  const sec = (k) => rows.push(`<dt>${k}</dt><dd>${lockNote(c[{ 訂位代號: 'bookingRef', 訂單編號: 'bookingRef', 預約編號: 'bookingRef' }[k] || k])}</dd>`);
  const copyRef = () => { if (c.bookingRef) acts.push(`<button class="btn sm" type="button" data-copytext="${esc(c.bookingRef)}">複製${c.sec === 'flight' ? '訂位代號' : '編號'}</button>`); };
  if (c.sec === 'flight') {
    row('航空公司', c.airline); row('航班', c.flightNo);
    row('出發', `${when(c.departDate, c.departTime)} ${c.from || ''}${c.fromTerminal ? ' ' + c.fromTerminal : ''}`);
    row('抵達', `${when(c.arriveDate, c.arriveTime)} ${c.to || ''}${c.toTerminal ? ' ' + c.toTerminal : ''}`);
    const cd = countdown(c); if (cd) row('倒數', `<b class="gold">${cd}</b>`, 1);
    sec('訂位代號'); row('報到截止', c.checkInDeadline);
    const seats = members().map((m) => (c['seat_' + m.id] ? `${esc(m.name)} ${esc(c['seat_' + m.id])}` : '')).filter(Boolean); if (seats.length) row('座位', seats.join('、'), 1);
    row('行李', c.baggage);
    if (c.from) acts.push(`<a class="btn pri sm" href="${esc(mapDir(airportQ(c.from)))}" target="_blank" rel="noopener">導航到機場</a>`);
    if (c.flightNo) acts.push(`<a class="btn sm" href="https://www.google.com/search?q=${encodeURIComponent(c.flightNo + ' 航班動態')}" target="_blank" rel="noopener">查航班動態</a>`);
    copyRef();
  } else if (c.sec === 'train') {
    row('日期', dayLabel(c.date)); row('時間', [c.departTime, c.arriveTime].filter(Boolean).join(' → '));
    row('出發站', `${esc(c.fromStation || '')}${c.fromJa ? ` <span lang="ja">${esc(c.fromJa)}</span>` : ''}`, 1);
    row('到達站', `${esc(c.toStation || '')}${c.toJa ? ` <span lang="ja">${esc(c.toJa)}</span>` : ''}`, 1);
    row('路線', c.line); row('車次', c.trainNo); row('月台', c.platform); row('車廂・座位', [c.car, c.seats].filter(Boolean).join(' '));
    row('票種', `${FARE[c.fareType] || ''}${c.fare ? `・每人 ¥${fmt(c.fare)}` : ''}${c.fareType === 'reserved' ? (c.purchased ? '・已買票' : '・<b class="warn-i">還沒買票</b>') : ''}`, 1);
    row('轉乘', c.transferNote);
    const fq = stationQ(c.fromJa, c.fromStation), tq = stationQ(c.toJa, c.toStation);
    if (fq) acts.push(`<a class="btn pri sm" href="${esc(mapDir(fq))}" target="_blank" rel="noopener">導航到車站</a>`);
    if (fq && tq) acts.push(`<a class="btn sm" href="https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(fq)}&destination=${encodeURIComponent(tq)}&travelmode=transit" target="_blank" rel="noopener">查時刻・轉乘</a>`);
    if (c.toJa || c.toStation) acts.push(`<button class="btn sm" type="button" data-staff="${esc(c.id)}">給站務員看</button>`);
  } else if (c.sec === 'pass') {
    row('使用期間', `${c.validFrom ? dayLabel(c.validFrom) : '?'} ～ ${c.validTo ? dayLabel(c.validTo) : '?'}`); row('啟用日', c.activateDate ? dayLabel(c.activateDate) : '');
    row('適用範圍', c.coverage); row('價格', c.price); row('兌換地點', c.exchangePlace);
    row('誰有', (c.memberIds || []).map((id) => member(id)?.name || '').join('、') || '全家'); if (c.bookingRef || base.secret) sec('訂單編號');
    if (c.exchangePlace) acts.push(`<a class="btn sm" href="${esc(mapSearch(c.exchangePlace))}" target="_blank" rel="noopener">兌換地點</a>`); copyRef();
  } else if (c.sec === 'car') {
    row('車型', c.carType); row('取車', `${when(c.pickupDate, c.pickupTime)} ${c.pickupPlace || ''}`); row('還車', `${when(c.dropoffDate, c.dropoffTime)} ${c.dropoffPlace || ''}`);
    sec('預約編號'); row('保險', c.insurance); row('ETC 卡', c.etc ? '有' : ''); row('加油', c.fuelPolicy);
    if (c.emergencyPhone) row('緊急電話', tel(c.emergencyPhone), 1);
    if (c.pickupPlace) acts.push(`<a class="btn pri sm" href="${esc(mapDir(c.pickupPlace))}" target="_blank" rel="noopener">導航到取車點</a>`); copyRef();
  } else if (c.sec === 'ic') {
    row('誰的', member(c.memberId)?.name || ''); row('種類', c.type); row('餘額', `¥${fmt(c.balance)}${+c.balance < +(c.lowThreshold || 0) ? ' <b class="warn-i">該儲值了</b>' : ''}`, 1); row('提醒門檻', c.lowThreshold ? `¥${fmt(c.lowThreshold)}` : ''); row('末四碼', c.last4);
    if (!ro) acts.push(`<button class="btn pri sm" type="button" data-bal="${esc(c.id)}">更新餘額</button>`);
  } else if (c.sec === 'hotel') {
    rows.push(`<dt>日文名稱</dt><dd lang="ja">${lockNote(c.nameJa)}</dd>`); if (c.nameEn) row('英文名稱', c.nameEn);
    rows.push(`<dt>地址</dt><dd lang="ja">${c.postal ? esc(c.postal) + ' ' : ''}${lockNote(c.addressJa)}</dd>`);
    row('最近車站', c.nearestStation);
    row('入住', when(c.checkIn, c.checkInTime)); row('退房', when(c.checkOut, c.checkOutTime));
    row('訂房', c.platform); sec('訂單編號');
    row('房間', [c.roomType, c.rooms ? `${c.rooms} 間` : '', c.guestsPerRoom ? `每間 ${c.guestsPerRoom} 人` : ''].filter(Boolean).join('・'));
    row('早餐', c.breakfast ? `含早餐${c.breakfastInfo ? `（${c.breakfastInfo}）` : ''}` : '不含');
    row('費用', c.cost ? `${c.costCur === 'JPY' ? '¥' : 'NT$'}${fmt(c.cost)}・${PAY[c.paymentStatus] || ''}` : PAY[c.paymentStatus] || '');
    row('免費取消', c.freeCancelUntil ? `${dayLabel(c.freeCancelUntil)} 前` : '');
    if (c.phone) row('電話', tel(c.phone), 1); if (c.email) row('Email', `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`, 1);
    row('設施', (c.amenities || []).join('、'));
    const q = c.addressJa || c.nameJa || '';
    if (q) acts.push(`<a class="btn pri sm" href="${esc(mapDir(q))}" target="_blank" rel="noopener">回飯店</a>`, `<a class="btn sm" href="${esc(safeUrl(c.mapUrl) || mapSearch(q))}" target="_blank" rel="noopener">看位置</a>`);
    if (c.nameJa || c.addressJa) acts.push(`<button class="btn sm" type="button" data-driver="${esc(c.id)}">給司機看</button>`);
    if (c.addressJa) acts.push(`<button class="btn sm" type="button" data-copytext="${esc(c.addressJa)}">複製地址</button>`);
    copyRef();
    if (phraseIdx && phraseIdx !== -1) acts.push(`<button class="btn sm" type="button" data-show="${phraseIdx}">寄放行李（日文）</button>`);
    if (!ro) acts.push(`<button class="btn sm" type="button" data-pick="cards:${esc(c.id)}">${c.lat !== undefined && c.lat !== '' ? '改地圖位置' : '在地圖上設定位置'}</button>`);
    if (c.cost && !ro) acts.push(`<button class="btn sm" type="button" data-hcost="${esc(c.id)}">轉成記帳</button>`);
  } else if (isDoc(c)) {
    const x = docDetail(c); rows.push(...x.rows); acts.push(...x.acts); files = x.files;
  } else if (c.sec === 'contact') {
    row('種類', CKINDS[c.kind] || ''); if (c.tel) row('電話', tel(c.tel), 1); if (c.tel2) row('第二支電話', tel(c.tel2), 1); row('服務時間', c.hours);
    if (c.bookingRef) { row('保單／編號', c.bookingRef); copyRef(); }
  } else {
    rows.push(`<dt>內容</dt><dd class="pre">${lockNote(c.lines)}</dd>`);
  }
  if (c.note) row('備註', c.note);
  if (safeUrl(c.link)) acts.push(`<a class="btn sm" href="${esc(c.link)}" target="_blank" rel="noopener">開啟連結</a>`);
  const dt = isDoc(c) ? DTYPES[dtypeOf(c)] : null;
  return `<div class="sh-head">${icon(dt ? dt[1] : SECICON[c.sec] || 'mark', 'ic-lg')}<div><span class="tag">${esc(dt ? dt[0] : SECS[c.sec] || '')}</span><h3>${esc(c.title)}</h3></div></div>
  <dl class="kvs">${rows.join('')}</dl>${files}${acts.length ? `<div class="row">${acts.join('')}</div>` : ''}
  <div class="acts">${ro ? '' : `<button class="btn" type="button" data-card="${esc(c.id)}">編輯</button>`}<button class="btn pri" type="button" data-sheetclose>關閉</button></div>`;
}

// ---------- 更多 pages ----------
const group = (sec, ro, sub = '') => { const cs = cards(sec).sort((a, b) => String(a.departDate || a.date || a.validFrom || a.pickupDate || a.checkIn || '').localeCompare(String(b.departDate || b.date || b.validFrom || b.pickupDate || b.checkIn || '')) || String(timeOf(a)).localeCompare(String(timeOf(b))));
  return `<h3>${SECRPG[sec]} <small>${SECS[sec]}${sub}</small></h3><ul class="win places cl">${cs.map((c) => cardRow(c)).join('') || '<li class="empty">還沒有資料</li>'}</ul>${ro ? '' : `<button type="button" class="btn add" data-newcard="${sec}">＋ 新增${SECS[sec]}</button>`}`; };

export function movePage() {
  const ro = readOnly();
  return group('flight', ro) + group('train', ro) + group('pass', ro) + group('ic', ro, '・每人一張，餘額不足會提醒') + group('car', ro)
    + '<p class="note">點一筆看詳細：導航到機場或車站、查轉乘、給站務員看日文站名。</p>';
}
export function innPage() {
  const ro = readOnly(); const n = days().length;
  const nights = days().slice(0, n - 1).map((d) => ({ d, h: cards('hotel').find((c) => c.checkIn && c.checkOut && d.date >= c.checkIn && d.date < c.checkOut) }));
  const gaps = nights.filter((x) => !x.h);
  return `${gaps.length ? `<p class="warnbox">⚠ 還有 ${gaps.length} 晚沒有住宿：${gaps.map((x) => md(x.d.date)).join('、')}</p>` : ''}${group('hotel', ro)}<p class="note">每晚會自動對應到入住～退房之間的那幾天；「今日」頁會顯示今晚住哪、回飯店導航和給司機看。</p>`;
}
export function lockPage() {
  const ro = readOnly(); const s = secret.state;
  const status = { none: hasPass() ? '這支手機已經設好密語。共用檔案裡目前還沒有加密資料。' : '共用檔案裡目前還沒有加密資料。', locked: '共用檔案裡有加密的資料（訂位代號、飯店地址、家人電話…），輸入家庭密語就能看到。', open: `已解鎖，從共用檔案讀到 ${secret.n} 項加密資料。`, wrong: '密語好像換過了，請輸入新的家庭密語。', unsupported: '這個瀏覽器不支援加密功能，請用 Safari 或 Chrome 最新版。' }[s];
  const form = s === 'open' || s === 'unsupported' ? '' : `<form id="passForm" class="pass"><label>家庭密語<input id="passIn" type="password" autocomplete="off" required minlength="6" placeholder="全家約定的一句話"></label><button class="btn pri" type="submit">${s === 'none' ? (hasPass() ? '更換' : '設定') : '解鎖'}</button></form>`;
  const pack = ro || !hasPass() ? '' : `<h3>分享給家人 <small>產生加密包</small></h3><div class="win"><p>把這支手機填的訂位代號、地址、電話等 🔒 資料加密成一串亂碼。把亂碼傳給負責維護 App 的人，放進共用行程檔（trip.json）的 secret 欄位，上線後全家輸入同一句密語就能看到。</p><div class="row"><button class="btn pri" id="mkPack" type="button">產生加密包</button></div><div id="packBox" hidden><textarea id="packOut" rows="5" readonly aria-label="加密包"></textarea><p class="note" id="packInfo"></p><div class="row"><button class="btn" id="packCopy" type="button">複製加密包</button></div></div></div>`;
  return `<div class="win"><p>${icon('key', 'ic-lg')} ${esc(status)}</p>${form}${hasPass() ? '<div class="row"><button class="btn sm" id="forgetPass" type="button">讓這支手機忘記密語</button></div>' : ''}</div>${pack}
  <h3>怎麼運作</h3><div class="win tips"><p>App 放在公開的 GitHub 上，任何人都看得到行程檔。標 🔒 的欄位只會以加密的方式放上網，鑰匙是全家約定的一句話，只存在各自的手機裡，維護 App 的人和 GitHub 都看不到。</p><p>密語請用一句只有家人知道的話（例如一句家裡的口頭禪），不要用生日或電話號碼。忘記了可以重新約一句，再產生一次加密包。</p></div>`;
}
