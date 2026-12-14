// 文件與緊急資訊: the document folder (tickets, QR codes, passport copies, insurance), the full-screen
// viewer for showing a QR code at a gate, and the 求救訊號 page (phones, meeting point, family data).
import { arr, members, member, readOnly, days, focusIndex, lodgingFor, itemsOn, st, base, secret } from '../store.js';
import { esc, dayLabel, md, mapDir } from '../util.js';
import { icon, memberSprite } from '../sprites.js';
import { ui } from '../state.js';
import { fileList, isImage, isPdf, hasPin, isLocked, usedMB, fileCount, fileUrl, removeFile, MAX_MB } from '../files.js';

export const DTYPES = {
  eticket: ['電子機票', 'plane'], admission: ['門票・預約', 'flag'], transit: ['交通票', 'ticket'], entryqr: ['入境 QR Code', 'ic'],
  insurance: ['保險單', 'book'], idcopy: ['證件影本', 'key'], other: ['其他', 'mark'],
};
export const DOCSECS = ['ticket', 'doc'];
export const isDoc = (c) => DOCSECS.includes(c.sec);
export const dtypeOf = (c) => (DTYPES[c.dtype] ? c.dtype : c.sec === 'doc' ? 'other' : 'admission');
export const secOf = (dtype) => (['insurance', 'idcopy', 'other'].includes(dtype) ? 'doc' : 'ticket');
export const CKINDS = { office: '駐外館處', hotline: '熱線', insurance: '保險・海外救援', card: '信用卡掛失', other: '其他' };
const ownerName = (c) => (c.memberId ? member(c.memberId)?.name || '?' : '全家');
const telHref = (n) => `tel:${String(n).replace(/[^\d+]/g, '')}`;
const lockNote = (v) => (v ? esc(v) : base.secret && secret.state !== 'open' ? '<span class="blank">🔒 輸入家庭密語後顯示</span>' : '');

/** Documents to have at hand on a date: dated that day, linked to that day's plans, or the entry QR on day 1. */
export function todayDocs(date) {
  const evs = new Set(itemsOn(date).map((e) => e.id));
  return arr('cards').filter((c) => isDoc(c) && (c.date === date || (c.eventId && evs.has(c.eventId)) || (!c.date && dtypeOf(c) === 'entryqr' && date === st.trip.startDate)));
}
export const docsFor = (eventId) => arr('cards').filter((c) => isDoc(c) && c.eventId === eventId);
/** The button that shows a document: straight to the file when there is one, otherwise its details. */
export function showBtn(c, label = '出示', cls = 'btn sm') {
  const f = fileList(c.id)[0];
  return f ? `<button class="${cls}" type="button" data-file="${esc(c.id)}:${esc(f.id)}">${esc(label)}</button>` : `<button class="${cls}" type="button" data-cs="${esc(c.id)}">${esc(label === '出示' ? '看內容' : label)}</button>`;
}
/** A small picture for a document: its first image (hidden while locked), a PDF tile, or the type's icon. */
export function thumb(c) {
  const f = fileList(c.id)[0];
  if (f && isImage(f) && !isLocked()) return `<img class="dimg" data-fthumb="${esc(f.id)}" alt="">`;
  if (f && isPdf(f)) return '<span class="dimg pdf px">PDF</span>';
  return `<span class="dimg ico">${icon(DTYPES[dtypeOf(c)][1], 'ic-lg')}</span>`;
}
const docRow = (c) => { const n = fileList(c.id).length; return `<li class="doc"><button type="button" class="dbtn" data-cs="${esc(c.id)}">${thumb(c)}<span class="dtx"><b>${esc(c.title)}</b><span class="chips"><span class="chip">${DTYPES[dtypeOf(c)][0]}</span><span class="chip own">${esc(ownerName(c))}</span>${c.date ? `<span class="chip">${md(c.date)}</span>` : ''}${n ? `<span class="chip ok">${n} 個檔案</span>` : '<span class="chip blank">還沒放檔案</span>'}</span></span></button>${n ? showBtn(c, '出示', 'btn sm show') : ''}</li>`; };

export function docsPage() {
  const ro = readOnly();
  if (hasPin() && isLocked()) return `<div class="win locked"><p class="big-ic">${icon('key', 'ic-lg')}</p><p><b>冒險手冊已上鎖</b></p><p class="note">這支手機設了 PIN 碼，輸入後 15 分鐘內不用再輸入。</p><div class="row"><button class="btn pri" type="button" data-pinopen>輸入 PIN</button></div></div>`;
  const all = arr('cards').filter(isDoc).sort((a, b) => String(a.date || '9').localeCompare(String(b.date || '9')) || String(a.title).localeCompare(String(b.title)));
  const today = days()[focusIndex()]?.date; const td = todayDocs(today);
  const types = Object.keys(DTYPES).filter((k) => all.some((c) => dtypeOf(c) === k));
  const f = ui.docF && (ui.docF === 'all' || types.includes(ui.docF)) ? ui.docF : 'all';
  const seg = `<div class="seg dtabs"><button type="button" data-docf="all" class="${f === 'all' ? 'on' : ''}">全部 <small>${all.length}</small></button>${types.map((k) => `<button type="button" data-docf="${k}" class="${f === k ? 'on' : ''}">${DTYPES[k][0]} <small>${all.filter((c) => dtypeOf(c) === k).length}</small></button>`).join('')}</div>`;
  const list = f === 'all' ? all : all.filter((c) => dtypeOf(c) === f);
  const tdH = td.length && f === 'all' ? `<h3>${dayLabel(today)} 要用 <small>${td.length} 份</small></h3><ul class="win docs">${td.map(docRow).join('')}</ul>` : '';
  const n = fileCount();
  const pin = `<h3>這支手機的檔案</h3><div class="win"><p>檔案（QR Code 截圖、電子票、護照影本…）<b>只存在這支手機</b>，不會上傳，也不會分享給家人；每個人在自己手機放自己需要的。沒有網路也能打開。</p><p class="note">目前 ${n} 個檔案，約 ${usedMB().toFixed(1)} MB（每個檔案最多 ${MAX_MB} MB）。「存檔與讀檔」備份時會一起存進去，換手機可以還原。</p>
    <div class="row">${hasPin() ? '<button class="btn sm" type="button" data-pinset>更改 PIN</button><button class="btn sm" type="button" data-pinoff>移除 PIN</button><button class="btn sm" type="button" data-pinlock>立刻上鎖</button>' : '<button class="btn sm pri" type="button" data-pinset>設定 4 位數 PIN 鎖</button>'}</div>
    <p class="note">PIN 是防止借手機的人亂看，不是加密；手機本身請設好螢幕鎖。</p></div>`;
  return seg + tdH + `<h3>${f === 'all' ? '全部文件' : DTYPES[f][0]}</h3><ul class="win docs">${list.map(docRow).join('') || '<li class="empty">還沒有文件</li>'}</ul>${ro ? '' : '<button type="button" class="btn add" data-newcard="ticket">＋ 新增文件或票券</button>'}`
    + pin + '<p class="note">航班、鐵路在「交通」，飯店在「旅店」。訂單編號等內容要用「家庭密語」加密後才會分享給家人。</p>';
}

/** Detail rows, actions and the file grid for one document (used by the card sheet). */
export function docDetail(c) {
  const rows = []; const acts = []; const row = (k, v, raw) => { if (v) rows.push(`<dt>${k}</dt><dd>${raw ? v : esc(v)}</dd>`); };
  row('類型', DTYPES[dtypeOf(c)][0]); row('誰的', ownerName(c)); row('使用日期', c.date ? dayLabel(c.date) : '');
  const ev = c.eventId && st.events[c.eventId]; if (ev) row('行程', `<button type="button" class="linkish" data-item="${esc(ev.id)}">${esc(ev.date ? md(ev.date) + ' ' : '')}${esc(ev.title)}</button>`, 1);
  const ln = lockNote(c.lines); if (ln) rows.push(`<dt>內容</dt><dd class="pre">${ln}</dd>`);
  const fs = fileList(c.id); let files;
  if (hasPin() && isLocked()) files = `<div class="win flock">${fs.length ? `${fs.length} 個檔案已上鎖` : '冒險手冊已上鎖'}<button class="btn sm pri" type="button" data-pinopen>輸入 PIN</button></div>`;
  else {
    files = `<div class="files">${fs.map((f) => `<button type="button" class="fthumb" data-file="${esc(c.id)}:${esc(f.id)}" aria-label="打開 ${esc(f.name)}">${isImage(f) ? `<img data-fthumb="${esc(f.id)}" alt="">` : '<span class="pdf px">PDF</span>'}<small>${esc(f.name)}</small></button>`).join('')}<label class="fadd">＋<small>加入圖片或 PDF</small><input type="file" accept="image/*,application/pdf" multiple data-addfile="${esc(c.id)}" hidden></label></div><p class="note">檔案只存在這支手機，不會上傳。</p>`;
    if (fs.length) acts.push(`<button class="btn pri sm" type="button" data-file="${esc(c.id)}:${esc(fs[0].id)}">全螢幕出示</button>`);
  }
  if (c.bookingRef) acts.push(`<button class="btn sm" type="button" data-copytext="${esc(c.bookingRef)}">複製編號</button>`);
  return { rows, acts, files };
}

// ---------- full-screen viewer (QR codes at the gate) ----------
const $ = (id) => document.getElementById(id);
let vw = { cid: '', i: 0, lock: null };
const isAndroid = /Android/i.test(navigator.userAgent);
export async function openViewer(cid, fid) {
  const fs = fileList(cid); const i = Math.max(0, fs.findIndex((f) => f.id === fid));
  vw.cid = cid; vw.i = i; await drawViewer();
  if (!$('viewer').open) $('viewer').showModal();
  try { vw.lock = await navigator.wakeLock?.request('screen'); } catch { vw.lock = null; }
}
async function drawViewer() {
  const c = st.cards[vw.cid]; const fs = fileList(vw.cid); const f = fs[vw.i];
  if (!c || !f) { closeViewer(); return; }
  const url = await fileUrl(f.id);
  $('vTitle').textContent = c.title; $('vCount').textContent = fs.length > 1 ? `${vw.i + 1} / ${fs.length}` : '';
  $('vBody').innerHTML = !url ? '<p class="empty">檔案不見了（可能被瀏覽器清掉），請重新加入。</p>'
    : isImage(f) ? `<img src="${url}" alt="${esc(f.name)}">`
      : `${isAndroid ? '' : `<iframe src="${url}" title="${esc(f.name)}"></iframe>`}<a class="btn pri" href="${url}" target="_blank" rel="noopener">打開 PDF</a>`;
  $('vPrev').hidden = $('vNext').hidden = fs.length < 2;
  $('vOpen').href = url || '#'; $('vOpen').download = f.name;
  $('vHint').textContent = ['eticket', 'admission', 'transit', 'entryqr'].includes(dtypeOf(c)) ? '掃 QR 前請把螢幕亮度調到最亮' : '';
}
export function viewerStep(d) { const n = fileList(vw.cid).length; if (!n) return; vw.i = (vw.i + d + n) % n; drawViewer(); }
export function closeViewer() { if ($('viewer').open) $('viewer').close(); try { vw.lock?.release(); } catch { /* ignore */ } vw.lock = null; }
export async function viewerDelete() {
  const f = fileList(vw.cid)[vw.i]; if (!f || !confirm(`刪除「${f.name}」？只會從這支手機刪除。`)) return;
  await removeFile(vw.cid, f.id); if (!fileList(vw.cid).length) closeViewer(); else { vw.i = 0; drawViewer(); }
}
document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && $('viewer')?.open && !vw.lock) { try { vw.lock = await navigator.wakeLock?.request('screen'); } catch { /* ignore */ } } });

// ---------- PIN pad ----------
export function pinPad(title, msg = '', n = 0) {
  return `<div class="pinpad"><h3>${esc(title)}</h3><p class="pmsg ${/不對|不一樣/.test(msg) ? 'bad' : ''}">${esc(msg) || '&nbsp;'}</p><div class="dots" aria-label="已輸入 ${n} 位">${[0, 1, 2, 3].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>
  <div class="keys9">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', '0', 'del'].map((k) => (k === 'x' ? '<span></span>' : `<button type="button" class="px" data-pinkey="${k}" aria-label="${k === 'del' ? '刪除' : k}">${k === 'del' ? '⌫' : k}</button>`)).join('')}</div>
  <div class="acts">${/輸入 PIN/.test(title) ? '<button class="btn sm" type="button" data-pinforgot>忘記 PIN</button>' : ''}<button class="btn" type="button" data-sheetclose>取消</button></div></div>`;
}

// ---------- 求救訊號 ----------
export function meetOf(d) {
  if (!d) return null;
  if (d.meet) return { t: d.meet, ja: d.meetJa || '', q: d.meetJa || d.meet, own: true };
  const inn = lodgingFor(d.date); if (!inn) return null;
  return { t: `${inn.title}大廳`, ja: inn.nameJa || '', q: inn.addressJa || inn.nameJa || inn.title, own: false };
}
export function sosPage() {
  const ro = readOnly(); const d = days()[focusIndex()]; const inn = d && lodgingFor(d.date); const mt = meetOf(d);
  const call = `<div class="calls"><a class="call" href="tel:110"><b class="px">110</b><span>警察</span><small>事故、被偷、小孩走失</small></a><a class="call" href="tel:119"><b class="px">119</b><span>救護車・消防</span><small>受傷、生病、火災</small></a></div>
    <p class="note">日本的公共電話、沒有 SIM 卡的手機也能撥 110／119。接通後可以說「Chinese, please」或拿下面的日文給旁人看。</p>`;
  const say = `<h3>說不出日文時</h3><div class="row sayrow">${[['ambulance', '請叫救護車'], ['police', '請叫警察'], ['separated', '我和家人走散了'], ['help', '請幫幫我'], ['hospital', '我想去醫院'], ['lostItem', '我的東西不見了'], ['phone', '可以借我電話嗎']].map(([id, t], i) => `<button class="btn ${i < 2 ? 'pri' : ''}" type="button" data-show="${id}">${t}</button>`).join('')}</div>`;
  const meet = `<h3>走散集合點 <small>${d ? dayLabel(d.date) : ''}</small></h3><div class="win meet">${mt ? `<b>${esc(mt.t)}</b>${mt.ja ? `<p class="ja">${esc(mt.ja)}</p>` : ''}${mt.own ? '' : '<p class="note" style="margin:2px 0 0">沒有特別設定，預設是今晚的飯店。</p>'}
    <div class="row"><a class="btn pri sm" href="${esc(mapDir(mt.q))}" target="_blank" rel="noopener">導航過去</a>${mt.ja ? '<button class="btn sm" type="button" data-meetshow>給路人看</button>' : ''}${ro ? '' : `<button class="btn sm" type="button" data-meet="${esc(d.id)}">改集合點</button>`}</div>` : `<p class="empty">這天沒有住宿，也還沒設集合點</p>${ro || !d ? '' : `<div class="row"><button class="btn sm" type="button" data-meet="${esc(d.id)}">設定集合點</button></div>`}`}</div>`;
  const innH = inn ? `<h3>今晚住宿</h3><div class="win"><b>${esc(inn.title)}</b>${inn.nameJa ? `<p class="ja">${esc(inn.nameJa)}</p>` : ''}${inn.addressJa ? `<p class="ja sm">${esc(inn.addressJa)}</p>` : '<p class="note">還沒填日文地址（更多 → 旅店）</p>'}<div class="row">${inn.phone ? `<a class="btn sm" href="${telHref(inn.phone)}">打給飯店</a>` : ''}${inn.nameJa || inn.addressJa ? `<button class="btn sm" type="button" data-driver="${esc(inn.id)}">給司機看</button>` : ''}</div></div>` : '';
  const cs = arr('cards').filter((c) => c.sec === 'contact').sort((a, b) => Object.keys(CKINDS).indexOf(a.kind) - Object.keys(CKINDS).indexOf(b.kind) || (a.seq || 0) - (b.seq || 0));
  const contact = (c) => `<div class="win contact"><div class="ch"><b>${esc(c.title)}</b><span class="chip">${CKINDS[c.kind] || '其他'}</span></div>${c.tel ? `<a class="num px" href="${telHref(c.tel)}">${esc(c.tel)}</a>` : `<p class="blank">還沒填電話${ro ? '' : '，按「編輯」補上'}</p>`}${c.tel2 ? `<a class="num2" href="${telHref(c.tel2)}">${esc(c.tel2)}</a>` : ''}${c.hours ? `<p class="pl">${esc(c.hours)}</p>` : ''}${c.bookingRef ? `<p class="pl">保單／編號：${esc(c.bookingRef)}</p>` : ''}${c.note ? `<p class="note" style="margin:4px 0 0">${esc(c.note)}</p>` : ''}${ro ? '' : `<div class="row"><button class="btn sm" type="button" data-card="${esc(c.id)}">編輯</button></div>`}</div>`;
  const contacts = `<h3>緊急聯絡電話</h3><div class="cards">${cs.map(contact).join('') || '<p class="empty">還沒有</p>'}</div>${ro ? '' : '<button type="button" class="btn add" data-newcard="contact">＋ 新增電話（保險、信用卡掛失…）</button>'}<p class="note">代表處與外交部電話是 2026 年 12 月查的，出發前請再到官網確認一次。信用卡只存掛失電話，不要存卡號。</p>`;
  const ms = members().map((m) => `<div class="win memcard"><span class="av">${memberSprite(m, '', 'face')}</span><div><b>${esc(m.name)}</b>${m.romanName ? `<span class="pl">${esc(m.romanName)}</span>` : ''}<dl>${[['電話', m.phone], ['過敏', m.allergies], ['常用藥', m.medications], ['血型', m.bloodType]].map(([a, b]) => `<dt>${a}</dt><dd>${b ? (a === '電話' ? `<a class="px" href="${telHref(b)}">${esc(b)}</a>` : esc(b)) : '<span class="blank">未填</span>'}</dd>`).join('')}</dl>${m.allergies ? `<div class="row"><button class="btn sm" type="button" data-acard="${esc(m.id)}">過敏卡（日文）</button></div>` : ''}</div></div>`).join('');
  return call + say + meet + innH + contacts + `<h3>家人資料</h3><div class="cards">${ms || '<p class="empty">還沒有成員</p>'}</div><p class="note">這一頁不需要網路也打得開。電話、過敏、藥物、血型要在「隊伍成員」填，並用「家庭密語」加密後才會分享給家人。</p>`;
}
