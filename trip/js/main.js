// App entry: routing, header, map band, floating + button, search, and all click handling.
import * as S from './store.js';
import { $, esc, dayLabel, toast, copyText, saveFile, ymd, armed, md } from './util.js';
import { icon, pix, drawScene, dayIcon, memberSprite } from './sprites.js';
import { initDialog, openForm, showBig, speak, showSheet, closeSheet } from './ui.js';
import { editPhrase } from './forms.js';
import { editEvent, newEvent, editDay, editExpense, editCard, editMember, SECS, duplicateEvent, moveEvent, costToExpense, editBalance, hotelToExpense } from './forms.js';
import { cardSheet, cardLine } from './views/travel.js';
import { quickSheet, quickDefaults, csvText } from './views/money.js';
import { editCash, editCheck, buyToExpense } from './forms.js';
import { templateItems } from './views/lists.js';
import { openViewer, closeViewer, viewerStep, viewerDelete, pinPad, meetOf } from './views/docs.js';
import { addFiles, removeAllFiles, hydrate, hasPin, isLocked, tryPin, setPin, lockNow } from './files.js';
import { editMeet } from './forms.js';
import { seal, collect } from './secret.js';
import { ui } from './state.js';
import { renderToday } from './views/today.js';
import { renderPlan, itemSheet } from './views/plan.js';
import { renderMap, setNewAt, focusPlace, closeMapCard, locate } from './views/map.js';
import { renderTalk, allPhrases, phrase, fillSheet, bigLines, allergyCards, ANSWERS, convoHtml, SITUATIONS } from './views/talk.js';
import { renderMore, PAGES } from './views/more.js';

const TABS = ['today', 'plan', 'map', 'talk', 'more'];
let view = 'today', sub = '';

// ---------- routing ----------
function parseHash() {
  const h = location.hash.slice(1);
  const [v, s] = h.startsWith('more-') ? ['more', h.slice(5)] : [h, ''];
  view = TABS.includes(v) ? v : 'today'; sub = s;
  if (S.loc.prefs.elder && (view === 'plan' || view === 'map')) view = 'today';
}
function applyView() {
  TABS.forEach((t) => $('v-' + t).classList.toggle('on', t === view));
  document.querySelectorAll('#tabs a').forEach((a) => { const on = a.dataset.v === view; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('world').hidden = !(view === 'today' || view === 'plan');
  renderFab();
}
window.addEventListener('hashchange', () => { parseHash(); applyView(); render(); scrollTo(0, 0); });

// ---------- render ----------
function renderHeader() {
  const ds = S.days(); const n = ds.length; const k = S.todayIndex();
  $('tripName').textContent = S.st.trip.name || '旅行';
  $('dayChip').textContent = k < 0 ? `出發倒數 ${-k} 天` : k < n ? `Day ${k + 1}／${n}` : '旅程結束';
  $('cd').innerHTML = k < 0 ? `<span>冒險開始倒數</span><b>${-k}</b><span>天</span>` : k < n ? `<span>冒險第</span><b>${k + 1}</b><span>天／${n}</span>` : '<span>冒險完成！歡迎回家</span>';
  const party = S.members().slice(0, 4).map((m) => memberSprite(m, 'hero')).join('');
  const sel = view === 'today' ? S.focusIndex() : ui.cur;
  $('route').innerHTML = ds.map((d, i) => `<button type="button" data-d="${i}" class="${i === sel ? 'on' : ''}" aria-label="第${i + 1}關 ${dayLabel(d.date)} ${esc(d.city || '')}">${i === sel ? `<span class="party">${party || icon('hero', 'hero')}</span>` : ''}<i>${icon(dayIcon(d, i, n))}</i><span class="dl">${md(d.date)}</span></button>`).join('');
  $('route').classList.toggle('dense', n > 10);
}
let netOk = navigator.onLine;
function renderStatus() {
  const s = $('status');
  s.textContent = netOk ? '● 已存在本機' : '○ 離線中・照常可用';
  s.className = 'status ' + (netOk ? 'ok' : 'off');
}
function render() {
  if (ui.cur >= S.days().length) ui.cur = S.days().length - 1;
  document.documentElement.dataset.fs = S.loc.prefs.elder ? 'xl' : S.loc.prefs.font || 'm';
  document.body.classList.toggle('elder', !!S.loc.prefs.elder);
  document.body.classList.toggle('ro', S.readOnly());
  renderHeader(); renderStatus();
  if (view === 'today') renderToday();
  if (view === 'plan') renderPlan();
  if (view === 'map') renderMap();
  if (view === 'talk') renderTalk();
  if (view === 'more') renderMore(sub);
  renderFab();
  if ($('sheet').open && ui.sheetId) { const it = ui.sheetCard ? S.st.cards[ui.sheetId] : S.st.events[ui.sheetId]; if (it) $('sheetBody').innerHTML = ui.sheetCard ? cardSheet(it, phraseIdx()) : itemSheet(it); else closeSheet(); }
  hydrate();
  requestAnimationFrame(sceneNow);
}
S.onChange(render);

// ---------- map band ----------
function sceneNow() { if ($('world').hidden) return; const r = $('route').getBoundingClientRect(), w = $('world').getBoundingClientRect(); drawScene($('scene'), r.top - w.top + 6); }
const sceneRO = new ResizeObserver(() => sceneNow());
sceneRO.observe($('world'));

// ---------- floating + ----------
function fabAction() {
  if (S.readOnly()) return null;
  if (view === 'plan' || view === 'map') return ['新增任務', () => newEvent(view === 'plan' && ui.planMode === 'idea' ? '' : S.days()[ui.cur]?.date)];
  if (view === 'more' && sub === 'list') return ['新增項目', () => editCheck(ui.list === 'buy' ? { list: 'buy', group: '藥妝店', text: '' } : { list: 'pack', group: '其他', owner: ui.packWho && ui.packWho !== 'all' ? ui.packWho : '', text: '' })];
  if (view === 'more' && sub === 'info') return ['新增文件', () => editCard({ sec: 'ticket', title: '', lines: '', link: '' })];
  if (view === 'more' && sub === 'sos') return ['新增電話', () => editCard({ sec: 'contact', kind: 'insurance' })];
  if (view === 'more' && sub === 'move') return ['新增鐵路', () => editCard({ sec: 'train', date: S.days()[S.focusIndex()]?.date })];
  if (view === 'more' && sub === 'inn') return ['新增住宿', () => editCard({ sec: 'hotel' })];
  if (view === 'more' && sub === 'lock') return null;
  if (view === 'more' && sub === 'party') return ['新增成員', () => editMember({})];
  if (view === 'talk') return null;
  return ['記一筆帳', openQuick];
}
function renderFab() { const a = fabAction(); $('fab').hidden = !a; if (a) { $('fabLabel').textContent = a[0]; $('fab').setAttribute('aria-label', a[0]); } }
$('fab').onclick = () => { const a = fabAction(); a && a[1](); };

// ---------- search ----------
function search(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const hit = (...xs) => xs.some((x) => String(x || '').toLowerCase().includes(q));
  const out = [];
  S.arr('events').forEach((e) => { if (hit(e.title, e.place, e.note, e.nameJa, e.addressJa, e.bookingRef)) out.push({ t: e.title, s: `行程・${e.date ? dayLabel(e.date) : '想去清單'} ${e.time || ''} ${e.place || ''}`, go: () => { if (e.date) ui.cur = Math.max(0, S.dayIndex(e.date)); ui.planMode = e.date ? 'day' : 'idea'; if (view !== 'plan') location.hash = 'plan'; openItem(e.id); } }); });
  S.arr('cards').forEach((c) => { if (hit(c.title, c.lines, c.nameJa, c.nameEn, c.addressJa, c.bookingRef, c.flightNo, c.fromStation, c.toStation, c.line, c.note, c.tel, c.hours)) out.push({ t: c.title, s: `${SECS[c.sec] || ''}・${cardLine(c)}`, go: () => openCard(c.id) }); });
  Object.values(S.st.expenses).forEach((x) => { if (hit(x.title, x.note, x.cat)) out.push({ t: `${x.title} ¥${Math.round(x.amt || 0).toLocaleString('zh-TW')}`, s: `花費・${x.date ? dayLabel(x.date) : ''}`, go: () => { location.hash = 'more-money'; } }); });
  S.arr('checks').forEach((c) => { if (hit(c.text, c.group)) out.push({ t: c.text, s: c.list === 'pack' ? '行李清單' : '購物清單', go: () => { ui.list = c.list; location.hash = 'more-list'; render(); } }); });
  allPhrases().forEach((p) => { if (hit(p.zh, p.ja, p.ro, p.cat)) out.push({ t: p.zh, s: `常用語・${p.ja}`, go: () => (/_{2,}/.test(p.ja) ? showSheet(fillSheet(p)) : showPhrase(p.id)) }); });
  return out.slice(0, 40);
}
let results = [];
$('searchBtn').onclick = () => { $('q').value = ''; $('sres').innerHTML = ''; $('searchDlg').showModal(); $('q').focus(); };
$('searchClose').onclick = () => $('searchDlg').close();
$('q').oninput = () => { results = search($('q').value); $('sres').innerHTML = results.length ? results.map((r, i) => `<li><button type="button" data-res="${i}"><b>${esc(r.t)}</b><span>${esc(r.s)}</span></button></li>`).join('') : ($('q').value.trim() ? '<li class="empty">找不到</li>' : ''); };
$('sres').onclick = (e) => { const b = e.target.closest('[data-res]'); if (!b) return; const r = results[+b.dataset.res]; $('searchDlg').close(); r && r.go(); };

// ---------- phrases & show-big ----------
function openQuick() { ui.sheetId = ''; ui.qCur = 'JPY'; showSheet(quickSheet()); setTimeout(() => $('qAmt')?.focus(), 50); }
function showPhrase(id, fz, fj) { const p = phrase(id); if (!p) return; const b = bigLines(p, fz, fj); closeSheet(); showBig(b.lines, b.say); }
function showAllergy(mid) { const a = allergyCards().find((x) => x.m.id === mid); if (a) showBig([...a.ja.split('\n').map((t, i) => ({ t, cls: i === 1 ? 'ja huge' : 'ja' })), { t: a.zh, cls: 'zh' }], a.ja.replace(/\n/g, '')); }
// conversation mode
let cv = { id: '', ans: '' };
function openConvo(id) { cv = { id: id || '', ans: '' }; drawConvo(); if (!$('convo').open) $('convo').showModal(); }
function drawConvo() { $('convoBody').innerHTML = convoHtml(phrase(cv.id), cv.ans); }
$('convo').addEventListener('click', (e) => {
  const a = e.target.closest('[data-ans]'); if (a) { const [j, z] = ANSWERS[+a.dataset.ans]; cv.ans = `${z}（${j}）`; drawConvo(); return; }
  if (e.target.id === 'cvClose') $('convo').close();
  if (e.target.id === 'cvSay') speak(phrase(cv.id)?.ja || 'こんにちは。日本語が少ししか話せません。');
});
$('convo').addEventListener('change', (e) => { if (e.target.id === 'cvPick') { cv = { id: e.target.value, ans: '' }; drawConvo(); } });
$('convo').addEventListener('input', (e) => { if (e.target.id === 'cvNum') { const r = $('convo').querySelector('.cv-reply'); r.innerHTML = e.target.value ? `對方寫：<b>${esc(e.target.value)}</b>` : ''; } });
// voice input
function listen(lang) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
  const r = new SR(); r.lang = lang; r.interimResults = false; r.maxAlternatives = 1;
  r.onresult = (ev) => { const t = ev.results[0][0].transcript; if ($('trText')) { $('trText').value = t; $('trText').dataset.lang = lang; } toast('聽到了：' + t); };
  r.onerror = () => toast('沒有聽清楚，或沒有允許使用麥克風');
  try { r.start(); toast(lang === 'ja-JP' ? '請對方說日文…' : '請說中文…'); } catch { /* already listening */ }
}
function openItem(id) { const it = S.st.events[id]; if (!it) return; ui.sheetId = id; ui.sheetCard = false; showSheet(itemSheet(it)); }
const phraseIdx = () => 'luggage';
function openCard(id) { const c = S.st.cards[id]; if (!c) return; ui.sheetId = id; ui.sheetCard = true; showSheet(cardSheet(c, phraseIdx())); hydrate($('sheetBody')); }
window.addEventListener('opencard', (e) => openCard(e.detail));
// PIN pad for the 冒險手冊 (shown in the sheet)
let pin = { mode: '', buf: '', first: '', then: null };
const PIN_T = { unlock: '輸入 PIN', set: '設定新的 4 位數 PIN', confirm: '再輸入一次確認' };
function askPin(mode, then = null) { pin = { mode, buf: '', first: '', then }; ui.sheetId = ''; drawPin(''); }
function drawPin(msg) { showSheet(pinPad(PIN_T[pin.mode], msg, pin.buf.length)); }
async function pinKey(k) {
  if (k === 'del') pin.buf = pin.buf.slice(0, -1); else if (pin.buf.length < 4) pin.buf += k;
  if (pin.buf.length < 4) return drawPin('');
  const v = pin.buf; pin.buf = '';
  if (pin.mode === 'unlock') { if (await tryPin(v)) { closeSheet(); const f = pin.then; pin.then = null; render(); if (f) f(); } else drawPin('PIN 不對，再試一次'); return; }
  if (pin.mode === 'set') { pin.first = v; pin.mode = 'confirm'; drawPin(''); return; }
  if (v === pin.first) { await setPin(v); closeSheet(); toast('PIN 設好了，15 分鐘後會自動上鎖'); } else { pin.mode = 'set'; drawPin('兩次不一樣，請重新設定'); }
}
const guarded = (fn) => (isLocked() ? askPin('unlock', fn) : fn());
$('vClose').onclick = closeViewer; $('vPrev').onclick = () => viewerStep(-1); $('vNext').onclick = () => viewerStep(1); $('vDel').onclick = viewerDelete;
$('viewer').addEventListener('close', () => closeViewer());
function showStaff(c) { const to = c.toJa || `${c.toStation}駅`; showBig([{ t: to, cls: 'ja huge' }, { t: `${to}まで行きたいです`, cls: 'ja' }, { t: [c.line, c.trainNo].filter(Boolean).join(' '), cls: 'ja' }, { t: `我想去 ${c.toStation || ''}`, cls: 'zh' }], `${to}まで行きたいです`); }
function showItem(e) { showBig([{ t: e.nameJa || e.title, cls: 'ja huge' }, { t: e.addressJa || '', cls: 'ja' }, { t: 'ここに行きたいです', cls: 'ja' }, { t: '我想去這裡', cls: 'zh' }], `ここに行きたいです。${e.nameJa || ''}`); }
function showDriver(id) {
  const c = S.st.cards[id]; if (!c) return;
  showBig([{ t: 'このホテルまでお願いします', cls: 'ja' }, { t: c.nameJa || c.title, cls: 'ja huge' }, { t: c.addressJa || '', cls: 'ja' }, { t: '請載我們到這間飯店', cls: 'zh' }], `このホテルまでお願いします。${c.nameJa || ''}`);
}

// ---------- clicks ----------
document.addEventListener('click', (e) => {
  const bl = e.target.closest('[data-golist]'); if (bl) { ui.list = 'pack'; ui.packMode = bl.dataset.golist; ui.packWho = 'all'; }
  const t = e.target.closest('[data-docf],[data-pinkey],[data-pinopen],[data-pinset],[data-pinoff],[data-pinlock],[data-pinforgot],[data-file],[data-meet],[data-meetshow],[data-pw],[data-pmode],[data-backreset],[data-tpl],[data-editck],[data-clerk],[data-buyexp],[data-qcat],[data-qmore],[data-qcur],[data-newcash],[data-cashe],[data-fav],[data-fillsheet],[data-fill],[data-acard],[data-convo],[data-editphrase],[data-newphrase],[data-mic],[data-retr],[data-savetr],[data-trall],[data-mapk],[data-locate],[data-mapgo],[data-pick],[data-pickcancel],[data-mapclose],[data-d],[data-go],[data-id],[data-item],[data-cs],[data-bal],[data-hcost],[data-staff],[data-pm],[data-copytext],[data-showitem],[data-edititem],[data-cost],[data-dup],[data-up],[data-down],[data-clr],[data-editday],[data-card],[data-newcard],[data-driver],[data-exp],[data-ef],[data-ls],[data-rm],[data-mapf],[data-talk],[data-say],[data-show],[data-copy],[data-quick],[data-member],[data-newmember],[data-edittrip],[data-font],[data-elder]');
  if (!t) return; const d = t.dataset; const ro = S.readOnly();
  if (d.d != null) { ui.cur = +d.d; ui.planMode = 'day'; if (view !== 'plan') location.hash = 'plan'; else { render(); scrollTo(0, 0); } return; }
  if (d.pm) { ui.planMode = d.pm; render(); return; }
  if (d.mapk) { ui.mapK = d.mapk; render(); return; }
  if (d.locate != null) return locate(render);
  if (d.mapgo) return focusPlace(d.mapgo);
  if (d.mapclose != null) return closeMapCard();
  if (d.pickcancel != null) { ui.pick = null; render(); return; }
  if (d.pick && !ro) { const [col, id] = d.pick.split(':'); const o = S.st[col]?.[id]; if (!o) return; closeSheet(); ui.pick = { col, id }; const di = S.dayIndex(o.date || o.checkIn); if (di >= 0) { ui.cur = di; ui.mapF = 'day'; } else ui.mapF = 'all'; if (view !== 'map') location.hash = 'map'; else { render(); scrollTo({ top: 0, behavior: 'smooth' }); } toast('點一下地圖設定位置'); return; }
  if (d.item) return openItem(d.item);
  if (d.cs) return openCard(d.cs);
  if (d.docf) { ui.docF = d.docf; render(); return; }
  if (d.pinkey) return pinKey(d.pinkey);
  if (d.pinopen != null) return askPin('unlock');
  if (d.pinset != null) return hasPin() ? guarded(() => askPin('set')) : askPin('set');
  if (d.pinoff != null) return guarded(async () => { if (confirm('移除 PIN？之後打開冒險手冊不用再輸入。')) { await setPin(''); toast('已移除 PIN'); } });
  if (d.pinlock != null) { lockNow(); render(); toast('已上鎖'); return; }
  if (d.pinforgot != null) {
    if (!confirm('忘記 PIN 只能「清除這支手機冒險手冊裡的所有檔案」並移除 PIN。文件名稱和內容不受影響，檔案要重新加入。確定嗎？')) return;
    (async () => { for (const cid of Object.keys(S.loc.files || {})) await removeAllFiles(cid); await setPin(''); closeSheet(); toast('已清除檔案並移除 PIN'); })(); return;
  }
  if (d.file) { const [cid, fid] = d.file.split(':'); return guarded(() => openViewer(cid, fid)); }
  if (d.meet && !ro) { const dd = S.days().find((x) => x.id === d.meet); if (dd) editMeet(dd); return; }
  if (d.meetshow != null) { const mt = meetOf(S.days()[S.focusIndex()]); if (mt) showBig([{ t: mt.ja || mt.t, cls: 'ja huge' }, { t: 'ここへ行きたいです。道を教えてください。', cls: 'ja' }, { t: `我想去這裡（${mt.t}），請告訴我怎麼走`, cls: 'zh' }], `${mt.ja}へ行きたいです。道を教えてください。`); return; }
  if (d.staff) { const c = S.st.cards[d.staff]; if (c) { closeSheet(); showStaff(c); } return; }
  if (d.copytext) return copyText(d.copytext);
  if (d.showitem) { const it = S.st.events[d.showitem]; if (it) { closeSheet(); showItem(it); } return; }
  if (d.go != null) { ui.cur = +d.go; render(); return; }
  if (d.clr && S.st.events[d.clr]?.status === 'done' && !S.loc.cleared[d.clr]) { toast('這個任務的狀態是「已完成」，要改請按任務編輯'); return; }
  if (d.clr) { const on = S.toggleCleared(d.clr); if (on) toast('任務完成！'); return; }
  if (d.driver) { closeSheet(); return showDriver(d.driver); }
  if (d.ef != null) { ui.expF = d.ef; render(); return; }
  if (d.ls) { ui.list = d.ls; render(); return; }
  if (d.pw != null) { ui.packWho = d.pw; render(); return; }
  if (d.pmode) { ui.packMode = d.pmode; render(); if (d.pmode === 'back') toast('回程模式：打勾＝已經收回行李'); return; }
  if (d.clerk) { const c = S.st.checks[d.clerk]; if (c) showBig([{ t: c.nameJa || c.text, cls: 'ja huge' }, { t: 'これはありますか？', cls: 'ja' }, { t: `${c.text}${+c.qty > 1 ? ` ×${c.qty}` : ''}・請問有這個嗎？`, cls: 'zh' }], `${c.nameJa || ''}はありますか？`, c.photo); return; }
  if (d.mapf) { ui.mapF = d.mapf; render(); return; }
  if (d.talk) { ui.talkCat = d.talk; render(); return; }
  if (d.say) { const p = phrase(d.say); if (p) speak(p.ja); return; }
  if (d.show) return showPhrase(d.show);
  if (d.fav) { toast(S.toggleFav(d.fav) ? '已收藏' : '已取消收藏'); return; }
  if (d.fillsheet) { const p = phrase(d.fillsheet); if (p) showSheet(fillSheet(p)); return; }
  if (d.fill) return showPhrase(d.fill, d.fz, d.fj);
  if (d.acard) return showAllergy(d.acard);
  if (d.convo != null) return openConvo(d.convo);
  if (d.mic) return listen(d.mic);
  if (d.retr != null) { const h = (S.loc.trHist || [])[+d.retr]; if (h) gTranslate(h.t, h.dir === 'ja' ? 'ja' : 'zh-TW', h.dir === 'ja' ? 'zh-TW' : 'ja'); return; }
  if (d.trall != null) { ui.trAll = true; render(); return; }
  if (d.font) { S.setPrefs({ font: d.font }); return; }
  if (d.elder != null) { S.setPrefs({ elder: d.elder === '1' }); toast(d.elder === '1' ? '已開啟長輩模式' : '已關閉長輩模式'); location.hash = d.elder === '1' ? 'today' : 'more-prefs'; return; }
  if (ro) return;
  if (d.id) return editEvent(S.st.events[d.id]);
  if (d.edititem) { const it = S.st.events[d.edititem]; closeSheet(); return it && editEvent(it); }
  if (d.cost) { const it = S.st.events[d.cost]; closeSheet(); return it && costToExpense(it); }
  if (d.dup) { const it = S.st.events[d.dup]; if (it) duplicateEvent(it); return; }
  if (d.up || d.down) { const it = S.st.events[d.up || d.down]; if (!it) return; const l = S.itemsOn(it.date); const i = l.findIndex((x) => x.id === it.id); const j = d.up ? i - 1 : i + 1; if (j < 0 || j >= l.length) return;
    if (l[i].time && l[j].time && l[i].time !== l[j].time) { toast('這兩個任務有不同時間，請改時間來調整順序'); return; }
    [l[i], l[j]] = [l[j], l[i]]; S.reorder(l); return; }
  if (d.editday) return editDay(S.days().find((x) => x.id === d.editday));
  if (d.card) { closeSheet(); return editCard(S.st.cards[d.card]); }
  if (d.bal) { closeSheet(); return editBalance(S.st.cards[d.bal]); }
  if (d.hcost) { closeSheet(); return hotelToExpense(S.st.cards[d.hcost]); }
  if (d.newcard) return editCard({ sec: d.newcard, title: '', lines: '', link: '' });
  if (d.exp) return editExpense(S.st.expenses[d.exp]);
  if (d.rm) { S.del('checks', d.rm); return; }
  if (d.quick === 'expense') return openQuick();
  if (d.qcat) { const v = +$('qAmt').value; if (!v) { toast('先輸入金額'); $('qAmt').focus(); return; } S.put('expenses', { ...quickDefaults(), amt: v, cat: d.qcat, title: d.qcat }); closeSheet(); toast(`記好了：${ui.qCur === 'TWD' ? 'NT$' : '¥'}${v.toLocaleString('zh-TW')} ${d.qcat}`); return; }
  if (d.qmore != null) { const v = +$('qAmt').value; closeSheet(); return editExpense({ ...quickDefaults(), amt: v || '', cat: '餐飲', title: '' }); }
  if (d.qcur != null) { ui.qCur = ui.qCur === 'TWD' ? 'JPY' : 'TWD'; t.textContent = ui.qCur === 'TWD' ? 'NT$' : '¥'; $('qAmt').focus(); return; }
  if (d.newcash != null) return editCash({});
  if (d.editck) { const c = S.st.checks[d.editck]; return c && editCheck(c); }
  if (d.buyexp) { const c = S.st.checks[d.buyexp]; return c && buyToExpense(c); }
  if (d.tpl != null) { const add = templateItems(); if (!add.length) { toast('範本裡的東西都已經在清單上了'); return; } S.putMany('checks', add); ui.packWho = 'all'; toast(`加入了 ${add.length} 樣東西`); return; }
  if (d.backreset != null) { const xs = S.arr('checks').filter((c) => c.list === 'pack' && c.back); if (!xs.length) { toast('目前沒有打勾的'); return; } S.putMany('checks', xs.map((c) => ({ ...c, back: false }))); toast('已清空，可以重新檢查'); return; }
  if (d.cashe) { const c = S.st.cash[d.cashe]; return c && editCash(c); }
  if (d.member) return editMember(S.st.members[d.member]);
  if (d.newmember != null) return editMember({});
  if (d.edittrip != null) return editTrip();
  if (d.newphrase != null) return editPhrase({}, SITUATIONS);
  if (d.editphrase) { const p = S.st.phrases[d.editphrase]; return p && editPhrase(p, SITUATIONS); }
  if (d.savetr != null) { const h = (S.loc.trHist || [])[+d.savetr]; if (h) editPhrase(h.dir === 'ja' ? { ja: h.t, zh: '' } : { zh: h.t, ja: '' }, SITUATIONS); }
});
document.addEventListener('change', (e) => {
  const fc = e.target.dataset?.addfile;
  if (fc) {
    const fs = [...(e.target.files || [])]; e.target.value = ''; if (!fs.length) return;
    toast('存進這支手機…');
    addFiles(fc, fs).then((r) => toast(r.ok ? `加入了 ${r.ok} 個檔案${r.bad.length ? `；${r.bad[0]}` : ''}` : r.bad[0] || '沒有加入任何檔案'));
    return;
  }
  const id = e.target.dataset?.ck;
  if (id) { if (S.readOnly() && e.target.dataset.fld === 'reimbursed') return; S.put('checks', { ...S.st.checks[id], [e.target.dataset.fld || 'done']: e.target.checked }); return; }
  if (e.target.id === 'meSel') { S.setPrefs({ me: e.target.value }); toast('已設定'); }
  const mv = e.target.dataset?.moveto ?? e.target.dataset?.sched;
  if (mv != null && !S.readOnly()) { const it = S.st.events[mv]; const to = e.target.value; if (!it || to === '__' || (e.target.dataset.sched != null && !to)) return; if (e.target.dataset.moveto) closeSheet(); moveEvent(it, to); }
});
document.addEventListener('submit', (e) => {
  if (e.target.id === 'qexp') { e.preventDefault(); toast('再點一個分類就記好了'); return; }
  if (e.target.id === 'qa') {
    e.preventDefault(); const v = $('qaText').value.trim(); if (!v) return;
    S.put('checks', ui.list === 'buy' ? { list: 'buy', group: $('qaGroup').value, text: v, qty: 1, done: false } : { list: 'pack', group: $('qaGroup').value, text: v, qty: 1, owner: ui.packWho && ui.packWho !== 'all' ? ui.packWho : '', bag: '', done: false, back: false }); setTimeout(() => $('qaText')?.focus(), 0);
  }
  if (e.target.id === 'trForm') { e.preventDefault(); openTranslate($('trText').dataset.lang === 'ja-JP' ? 'ja' : 'zh-TW', $('trText').dataset.lang === 'ja-JP' ? 'zh-TW' : 'ja'); }
  if (e.target.id === 'fillForm') { e.preventDefault(); const v = $('fillIn').value.trim(); if (!v) { toast('請先輸入要填的字'); return; } showPhrase(e.target.dataset.pid, v, v); }
  if (e.target.id === 'passForm') {
    e.preventDefault(); const p = $('passIn').value.trim(); if (p.length < 6) { toast('密語至少 6 個字'); return; }
    S.unlock(p).then((ok) => toast(ok ? (S.secret.state === 'open' ? `解鎖成功，讀到 ${S.secret.n} 項資料` : '密語已設定') : '密語不對，請再試一次'));
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'trText') delete e.target.dataset.lang;
  if (e.target.id === 'cvJ' || e.target.id === 'cvT') {
    const r = S.rate(); const j = e.target.id === 'cvJ' ? +e.target.value || 0 : r ? (+e.target.value || 0) / r : 0;
    ui.cvJ = Math.round(j); if (e.target.id === 'cvJ') $('cvT').value = Math.round(j * r); else $('cvJ').value = Math.round(j);
    $('cvR').textContent = `¥${Math.round(j).toLocaleString('zh-TW')} ≈ NT$${Math.round(j * r).toLocaleString('zh-TW')}`;
  }
});
document.addEventListener('click', (e) => { if (e.target.id === 'trJa') openTranslate('ja', 'zh-TW'); });
function openTranslate(sl, tl) {
  const text = ($('trText')?.value || '').trim(); if (!text) { toast('請先輸入要翻譯的文字'); return; }
  S.addTrHist(text, sl === 'ja' ? 'ja' : 'zh'); gTranslate(text, sl, tl);
}
function gTranslate(text, sl, tl) { const a = document.createElement('a'); a.href = `https://translate.google.com/?sl=${sl}&tl=${tl}&text=${encodeURIComponent(text)}&op=translate`; a.target = '_blank'; a.rel = 'noopener'; a.click(); }
document.addEventListener('keydown', (e) => {
  if (view !== 'plan' || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'ArrowLeft' && ui.cur > 0) { ui.cur--; render(); }
  if (e.key === 'ArrowRight' && ui.cur < S.days().length - 1) { ui.cur++; render(); }
});

function editTrip() {
  const t = S.st.trip;
  openForm('旅程設定', [
    { k: 'name', l: '旅程名稱', req: 1 },
    [{ k: 'startDate', l: '出發日', t: 'date', req: 1 }, { k: 'endDate', l: '回程日', t: 'date', req: 1 }],
    { k: 'cities', l: '城市（用逗號分隔）' },
    { k: 'defaultRate', l: '匯率：1 日圓 = ? 台幣', t: 'number', req: 1 },
    [{ k: 'budgetTotal', l: '總預算（台幣，可空白）', t: 'number' }, { k: 'budgetDaily', l: '每日預算（日圓，可空白）', t: 'number' }],
  ], { ...t, cities: (t.cities || []).join('、') }, (o) => {
    if (o.endDate < o.startDate) { toast('回程日不能早於出發日'); return; }
    S.setTrip({ name: o.name, startDate: o.startDate, endDate: o.endDate, cities: String(o.cities).split(/[,，、]+/).map((s) => s.trim()).filter(Boolean), defaultRate: +o.defaultRate || t.defaultRate, budgetTotal: +o.budgetTotal || '', budgetDaily: +o.budgetDaily || '' });
    toast('旅程設定已更新');
  });
}

// ---------- backup buttons (rendered on the 存檔 page) ----------
document.addEventListener('click', async (e) => {
  if (e.target.id === 'backup') { const ok = await saveFile(`日本旅行備份-${ymd()}.json`, await S.backupJson(), 'application/json'); if (ok) { S.markBackup(); render(); toast('存檔完成！請存到「檔案」或 iCloud'); } }
  if (e.target.id === 'csv') { if (!Object.keys(S.st.expenses).length) { toast('還沒有花費可以匯出'); return; } saveFile(`日本旅行花費-${ymd()}.csv`, csvText(), 'text/csv'); }

  if (e.target.id === 'forgetPass') { await S.forgetPass(); toast('這支手機已忘記密語'); }
  if (e.target.id === 'mkPack') {
    const { data, n } = collect(S.st); if (!n) { toast('還沒有任何 🔒 資料可以加密'); return; }
    const blob = await seal(data, S.getPass()); $('packOut').value = JSON.stringify(blob); $('packBox').hidden = false;
    $('packInfo').textContent = `已加密 ${n} 項資料（${Object.entries(data).map(([c, o]) => `${{ cards: '交通住宿票券', members: '家人', events: '行程' }[c]} ${Object.keys(o).length} 筆`).join('、')}）。這串亂碼沒有密語打不開，可以放心傳送。`;
  }
  if (e.target.id === 'packCopy') { try { await navigator.clipboard.writeText($('packOut').value); toast('已複製加密包'); } catch { $('packOut').select(); toast('請長按全選複製'); } }
  if (e.target.id === 'resetBase') {
    const b = e.target; if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = '再按一次：清掉這支手機對行程的修改'; return; }
    S.resetToBase(); $('baseNew').hidden = true; toast('已換成最新的共用行程');
  }
});
$('restoreFile').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { await S.restoreJson(await f.text()); toast('讀檔完成，已合併，同一筆不會重複'); } catch { toast('這不是旅行 App 的備份檔'); }
};
$('baseApply').onclick = () => { S.resetToBase(); $('baseNew').hidden = true; toast('已換成最新的共用行程'); };
$('baseKeep').onclick = () => { $('baseNew').hidden = true; };

// ---------- nav icons, network, service worker ----------
document.querySelectorAll('#tabs a').forEach((a) => { a.insertAdjacentHTML('afterbegin', `<svg class="nico" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${pix(a.dataset.ic)}</svg>`); });
window.addEventListener('online', () => { netOk = true; renderStatus(); S.loadBase().catch(() => {}); });
window.addEventListener('offline', () => { netOk = false; renderStatus(); });
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let re = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || re) return; re = true; location.reload(); });
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (w) => { $('update').hidden = false; $('updateBtn').onclick = () => w.postMessage('skip-waiting'); };
    if (reg.waiting && had) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && had) offer(w); }); });
  }).catch(() => {});
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

setNewAt((lat, lng) => editEvent({ date: ui.mapF === 'all' ? '' : S.days()[ui.cur]?.date || '', kind: '景點', title: '', place: '', note: '', lat, lng }));

// ---------- boot ----------
initDialog();
(async () => {
  await S.loadLocal();
  ui.cur = S.focusIndex(); parseHash(); applyView(); render();
  try { const newer = await S.loadBase(); if (newer) $('baseNew').hidden = false; ui.cur = Math.min(ui.cur, S.days().length - 1); }
  catch { if (!S.base.rev) { $('status').textContent = '無法讀取共用行程，請連網後再開一次'; } }
})();
