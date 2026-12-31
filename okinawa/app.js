{
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Escape, then turn *重點* into <em>. */
const rich = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const plain = (s) => String(s).replace(/\*/g, '');

const I = {
  car: 'M5 11l1.6-4.4A2.5 2.5 0 0 1 9 5h6a2.5 2.5 0 0 1 2.4 1.6L19 11a2 2 0 0 1 2 2v5h-2v2h-3v-2H8v2H5v-2H3v-5a2 2 0 0 1 2-2zm2.2 0h9.6l-1.2-3.4a.8.8 0 0 0-.7-.6H9.1a.8.8 0 0 0-.7.6zM6.5 16a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8zm11 0a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8z',
  plane: 'M21 16v-2l-7.5-5V3.7a1.5 1.5 0 0 0-3 0V9L3 14v2l7.5-2.3v5L8.5 20v1.6l3.5-1 3.5 1V20l-2-1.3v-5z',
  key: 'M8 6a6 6 0 1 0 5.7 8H16v3h3v-3h3v-4h-8.3A6 6 0 0 0 8 6zm0 8.2a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4z',
  fork: 'M6 2v7a3 3 0 0 0 2 2.8V22h2.5V11.8A3 3 0 0 0 12.500 9V2H11v6H10V2H8.500v6h-1V2zM18.500 2c-2.500 1-3.500 4-3.500 7v5h2v8h2.500V2z',
  view: 'M12 4a5 5 0 0 1 4.900 6H7.100A5 5 0 0 1 12 4zM2 13c2.500-2 4.500-2 6.700 0 2.200 2 4.400 2 6.600 0 2.200-2 4.200-2 6.700 0v7H2z',
  bed: 'M2 5h2.500v8H11V8h7a4 4 0 0 1 4 4v7h-2.500v-3h-15v3H2zm5.300 7.300a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z',
  bag: 'M8 8V6.500a4 4 0 0 1 8 0V8h4l1 13H3L4 8zm2 0h4V6.500a2 2 0 0 0-4 0z',
  castle: 'M11 2h6l-1.500 2L17 6h-4.500v3H15V7.500h2V10h2V8h2.500v13H14v-4a2 2 0 0 0-4 0v4H2.500V8H5v2h2V7.500h2V9h2z',
  cup: 'M4 9h13v1.500h1.500a3.200 3.200 0 0 1 0 6.500H16a5 5 0 0 1-4 3H9a5 5 0 0 1-5-5zm13 3.300v2.900h1.300a1.450 1.450 0 0 0 0-2.900zM7 3h1.800v4H7zm4.200 0H13v4h-1.800z',
  fish: 'M2 7l4.500 3.200C8.500 7.500 11.500 6 14.500 6 18.500 6 21 9 22 12c-1 3-3.500 6-7.500 6-3 0-6-1.500-8-4.200L2 17l1.500-5zm15.500 4.800a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600z',
  stamp: 'M12 2.500a4 4 0 0 1 3.600 5.700c-.8 1.700-1.100 2.800-1.100 4.300H19a1.500 1.500 0 0 1 1.500 1.500v3h-17v-3A1.500 1.500 0 0 1 5 12.500h4.500c0-1.500-.3-2.600-1.100-4.300A4 4 0 0 1 12 2.500zM4 19h16v2.500H4z',
  torii: 'M1.500 3.500c7 1.500 14 1.500 21 0V7H20v2.500h1V12h-2.200l.7 9.500H17L16.300 12H7.700L7 21.500H4.500L5.200 12H3V9.500h1V7H1.500zM6.500 7v2.500h4.200V7zm6.800 0v2.500h4.200V7z',
  house: 'M12 3l10 9h-3v9h-5v-6h-4v6H5v-9H2z',
  walk: 'M13.500 5.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM10 7.500l3.200-.8 2 3.600 3.300 1.200-.7 1.900-4-1.400-.7-1-.8 3.200 2.700 2.600 1 5.200h-2.300l-.9-4.200-3-2.600-1.300 3.500L5.200 22l-1.500-1.500 2.900-3 2.200-8.300-1.600.8-.8 3.400-2-.5 1-4.300z',
  train: 'M7 2.500h10A3 3 0 0 1 20 5.500V15a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5.500a3 3 0 0 1 3-3zM6.500 6v5h11V6zm2 9.800a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600zm7 0a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600zM3 20h18v2H3z',
  sun: 'M12 6.500a5.500 5.500 0 1 1 0 11 5.500 5.500 0 0 1 0-11zM11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM3.500 4.900l1.400-1.400 2.900 2.900-1.400 1.400zm12.700 12.700l1.400-1.400 2.900 2.900-1.400 1.400zM3.500 19.100l2.900-2.900 1.400 1.400-2.900 2.900zM16.200 6.400l2.900-2.900 1.400 1.400-2.900 2.900z',
  list: 'M4 3h16v18H4zm3 4v2h10V7zm0 4v2h10v-2zm0 4v2h7v-2z',
  pin: 'M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 9.700a2.700 2.700 0 1 0 0-5.400 2.700 2.700 0 0 0 0 5.400z',
  talk: 'M3 3h18v13H11l-5 5v-5H3zm4 4v2h10V7zm0 3.500v2h7v-2z',
  info: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1.300 4.500v2.600h2.600V6.500zm0 4.500v6.500h2.600V11z',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" fill-rule="evenodd" aria-hidden="true"><path fill-rule="evenodd" d="${I[n]}"/></svg>`;

// ---------- 存在這支手機的資料 ----------
const KEY = 'okinawa2027';
let st = { done: {}, memo: {}, todo: {}, draft: '' };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* 無痕模式等情況就不記錄 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { toast('這個瀏覽器沒辦法儲存'); } };
let tId; const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tId); tId = setTimeout(() => t.classList.remove('on'), 1800); };

// ---------- 時間（日本 +9，標 t 的是台灣 +8）----------
const at = (d, s) => Date.parse(`${d}T${s.slice(0, 5)}:00+0${s.endsWith('t') ? 8 : 9}:00`);
const ITEMS = DAYS.flatMap((day, di) => day.items.map(([time, icon, title, note, spot], ii) => {
  const [a, b] = time.split('-');
  return { id: `${di}-${ii}`, di, a, b, icon, title, note, spot, s: at(day.d, a), e: b ? at(day.d, b) : null };
}));
ITEMS.forEach((x, i) => { x.e ??= ITEMS[i + 1] ? ITEMS[i + 1].s : x.s + 36e5; });
const byId = (id) => ITEMS.find((x) => x.id === id);
const jpToday = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); // 日本當地日期
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8)}`;
const tt = (s) => s.replace('t', '');
const isTw = (x) => x.a.endsWith('t') || (x.b || '').endsWith('t');
const span = (x) => `${tt(x.a)}${x.a.endsWith('t') && x.b && !x.b.endsWith('t') ? '（台灣）' : ''}${x.b ? '–' + tt(x.b) : ''}${x.b && x.b.endsWith('t') ? '（台灣）' : x.a.endsWith('t') && !x.b ? '（台灣）' : ''}`;

let view = 'today', day = 0, mapDay = -1, cat = '寶寶';
{ const i = DAYS.findIndex((d) => d.d === jpToday()); if (i >= 0) { day = i; mapDay = i; } }

const nav = (k) => { const s = SPOTS[k]; return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s[9] || s[1] + ' 沖縄')}`; };
const tel = (n) => `<a href="tel:${n.replace(/-/g, '')}">${n}</a>`;

// ---------- 今日 ----------
const nowCard = (x, lab) => `<div class="card now" style="--c:${DAYS[x.di].c}"><span class="lab">${lab}</span><h3>${esc(plain(x.title))}</h3><p class="t">${md(DAYS[x.di].d)}　${span(x)}</p><p>${rich(x.note)}</p><div class="row">${x.spot ? `<a class="btn on" href="${nav(x.spot)}" target="_blank" rel="noopener">${ic('pin')}Google 地圖</a>` : ''}<button class="btn" data-item="${x.id}">詳細</button></div></div>`;
const todoList = () => `<ul class="card todo" style="--c:var(--red)">${TODO.map(([k, t, n, x]) => `<li><input type="checkbox" id="td-${k}" data-todo="${k}" ${st.todo[k] ? 'checked' : ''}><label for="td-${k}"><b>${esc(t)}${x ? '<span class="tag">補充</span>' : ''}</b><small>${esc(n)}</small></label></li>`).join('')}</ul>`;
function today() {
  const n = Date.now(), t = jpToday(), di = DAYS.findIndex((d) => d.d === t);
  const cur = ITEMS.find((x) => x.s <= n && n < x.e), next = ITEMS.find((x) => x.s > n);
  const left = Math.round((Date.parse(DAYS[0].d) - Date.parse(t)) / 864e5);
  const count = left > 0 ? `<span>距離出發還有</span><b>${left} 天</b>` : di >= 0 ? `<span>${md(t)}（${DAYS[di].w}）</span><b>第 ${di + 1} 天</b>` : '<span>平安回家</span><b>旅程結束</b>';
  const open = TODO.filter(([k]) => !st.todo[k]).length;
  const shown = di >= 0 ? di : 0, D = DAYS[shown];
  return `<section class="hero"><img src="img/hero.webp" alt="插畫：一家三口開著露營車經過首里城、鯨鯊與風獅爺" width="1440" height="1009"><div class="count">${count}</div></section>
  <section>${cur ? nowCard(cur, '現在') : ''}${next ? nowCard(next, left > 0 ? '第一站' : '接下來') : ''}${!cur && !next ? '<div class="card"><p>六天五夜順利結束，辛苦了！行程和備註都還留在這裡。</p></div>' : ''}</section>
  ${next || cur ? `<section><h2>${left > 0 ? '出發當天' : '今天'}</h2><div class="card" style="--c:${D.c}"><p><b>${md(D.d)}（${D.w}）</b>　${esc(D.t)}</p>${D.stay ? `<p class="note">今晚住：${esc(SPOTS[D.stay][0])}</p>` : ''}<div class="row"><button class="btn on" data-goday="${shown}">看這天的行程</button>${D.stay ? `<button class="btn" data-spot="${D.stay}">今晚飯店</button>` : ''}</div></div></section>
  <section><h2>要確認的事${open ? `（剩 ${open} 項）` : '（全部完成）'}</h2>${todoList()}</section>` : ''}`;
}

// ---------- 行程 ----------
const dayBtns = (sel, all) => `<div class="days ${all ? 'seven' : ''}" role="group" aria-label="選擇日期">${all ? `<button data-mday="-1" aria-pressed="${sel < 0}" style="--d:var(--indigo)">全部<small>六天</small></button>` : ''}${DAYS.map((d, i) => `<button data-${all ? 'mday' : 'day'}="${i}" aria-pressed="${i === sel}" style="--d:${d.c}">${md(d.d)}<small>週${d.w}</small></button>`).join('')}</div>`;
function plan() {
  const D = DAYS[day], n = Date.now();
  const li = (x) => {
    const cls = [x.icon === 'fork' || /【/.test(x.title) ? 'food' : !x.spot || ['car', 'train'].includes(x.icon) ? 'move' : '', st.done[x.id] ? 'done' : '', x.s <= n && n < x.e ? 'cur' : ''].join(' ');
    return `<li class="${cls}"><div class="tm">${tt(x.a)}${x.b ? `<small>–${tt(x.b)}</small>` : ''}${isTw(x) ? `<small>${x.a.endsWith('t') ? (x.b && !x.b.endsWith('t') ? '台灣起飛' : '台灣時間') : '抵達台灣'}</small>` : ''}</div><div class="ic">${ic(x.icon)}</div><button class="it" data-item="${x.id}"><b>${rich(x.title)}</b><span>${rich(x.note)}</span>${st.memo[x.id] ? `<span class="mm">${esc(st.memo[x.id])}</span>` : ''}</button></li>`;
  };
  return `<div style="--c:${D.c}">${dayBtns(day)}<div class="strip" style="--img:url(img/d${day + 1}.webp)"><div><b>第 ${'一二三四五六'[day]} 天</b>${md(D.d)}（週${D.w}）</div></div><h2 class="dtitle" style="margin:0;font-family:inherit">${esc(D.t)}</h2>${D.stay ? `<button class="stay" data-spot="${D.stay}">${ic('bed')}<span>今晚住：${esc(SPOTS[D.stay][0])}</span></button>` : ''}<ol class="line">${ITEMS.filter((x) => x.di === day).map(li).join('')}</ol></div>`;
}

// ---------- 地圖 ----------
const kx = Math.cos(26.45 * Math.PI / 180) * 1000;
const xy = (k) => [(SPOTS[k][4] - 127) * kx, (27 - SPOTS[k][3]) * 1000];
/** 某天依序經過的地點（出發飯店、各站、當晚飯店），去掉連續重複。 */
function stops(di) {
  const D = DAYS[di];
  return [D.from, ...ITEMS.filter((x) => x.di === di).flatMap((x) => (x.spot ? [x.spot, ...(ALSO[x.spot] || [])] : []))]
    .filter((k) => k && SPOTS[k][3]).map(String).filter((k, i, a) => k !== a[i - 1]);
}
const label = (k) => ({ h1: '宿', h2: '宿', h3: '宿', ots: '車', apt: '機' }[k] || k);
function mapView() {
  const all = mapDay < 0, D = all ? null : DAYS[mapDay], seen = new Set();
  const rows = (di) => stops(di).filter((k) => !seen.has(k) && seen.add(k)).map((k) => `<li style="--d:${DAYS[di].c}"><span class="num">${label(k)}</span><button class="nm" data-spot="${k}">${esc(SPOTS[k][0])}<small lang="ja">${esc(SPOTS[k][1])}</small></button><a class="btn" style="--c:${DAYS[di].c}" href="${nav(k)}" target="_blank" rel="noopener">導航</a></li>`).join('');
  return `<div style="--c:${all ? 'var(--indigo)' : D.c}">${dayBtns(mapDay, true)}<svg id="map" role="group" aria-label="沖繩手繪地圖"></svg><section><p class="note" style="margin:0 0 8px">圖上是大略位置，點圖釘看介紹。「導航」會用日文店名打開 Google 地圖，出發前看一下找到的店對不對。</p>${(all ? DAYS.map((_, i) => i) : [mapDay]).map((i) => { const r = rows(i); return `${all ? `<h2 style="margin-top:20px;color:${DAYS[i].c}">第 ${'一二三四五六'[i]} 天　${DAYS[i].s}</h2>` : ''}<ul class="card list" style="--c:${DAYS[i].c}">${r}</ul>`; }).join('')}</section></div>`;
}
function drawMap() {
  const svg = $('#map'); if (!svg) return;
  const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
  const all = mapDay < 0, ds = all ? DAYS.map((_, i) => i) : [mapDay];
  const pins = []; ds.forEach((di) => stops(di).forEach((k) => { if (!pins.some((p) => p.k === k)) pins.push({ k, di, p: xy(k) }); }));
  const xs = pins.map((p) => p.p[0]), ys = pins.map((p) => p.p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const m = 46, s = Math.min((W - 2 * m) / Math.max(x1 - x0, 8), (H - 2 * m) / Math.max(y1 - y0, 8));
  const ox = W / 2 - s * (x0 + x1) / 2, oy = H / 2 - s * (y0 + y1) / 2, P = ([x, y]) => [x * s + ox, y * s + oy];
  const r = all ? 9 : 15;
  pins.forEach((q) => { [q.tx, q.ty] = P(q.p); q.x = q.tx; q.y = q.ty; });
  // 圖釘互相推開，避免重疊
  for (let n = 0; n < 200; n++) {
    let hit = false;
    pins.forEach((a, i) => pins.slice(i + 1).forEach((b) => {
      let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || .01, gap = 2 * r + 3;
      if (d < gap) { hit = true; if (d < .1) { dx = 1; dy = i % 2 ? 1 : -1; } const f = (gap - d) / 2 / Math.max(d, .5); a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f; }
    }));
    pins.forEach((q) => { q.x = Math.max(r + 4, Math.min(W - r - 4, q.x)); q.y = Math.max(r + 4, Math.min(H - r - 4, q.y)); });
    if (!hit) break;
  }
  const area = [['美麗海', 127.80, 26.725], ['古宇利島', 128.10, 26.725], ['名護', 128.06, 26.6], ['恩納', 127.92, 26.475], ['讀谷', 127.66, 26.42], ['北谷', 127.68, 26.325], ['那霸', 127.6, 26.235], ['系滿', 127.6, 26.13], ['宇流麻', 127.9, 26.37]];
  const names = area.map(([t, lng, lat]) => [t, ...P([(lng - 127) * kx, (27 - lat) * 1000])]).filter(([, x, y]) => x > 24 && x < W - 24 && y > 16 && y < H - 10 && !pins.some((q) => Math.abs(q.x - x) < r + 26 && Math.abs(q.y - 5 - y) < r + 11));
  const lines = all ? '' : `<polyline points="${stops(mapDay).map((k) => { const q = pins.find((z) => z.k === k); return `${q.x},${q.y}`; }).join(' ')}" fill="none" stroke="#1f2f45" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs><pattern id="sg" width="40" height="20" patternUnits="userSpaceOnUse"><g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.3"><circle cx="20" cy="20" r="19"/><circle cx="20" cy="20" r="13"/><circle cx="20" cy="20" r="7"/><path d="M0 1a19 19 0 0 1 19 19M0 7a13 13 0 0 1 13 13M0 13a7 7 0 0 1 7 7M40 1a19 19 0 0 0-19 19M40 7a13 13 0 0 0-13 13M40 13a7 7 0 0 0-7 7"/></g></pattern></defs>
  <rect width="100%" height="100%" fill="url(#sg)"/>
  <g transform="translate(${ox} ${oy}) scale(${s})" stroke-linejoin="round"><path d="${COAST}" fill="#efe3c2" stroke="#efe3c2" stroke-width="${9 / s}" opacity=".35"/><path d="${COAST}" fill="none" stroke="#1f2f45" stroke-width="${4 / s}"/><path d="${COAST}" fill="#7fa077" stroke="#7fa077" stroke-width="${1 / s}"/></g>
  ${names.map(([t, x, y]) => `<text x="${x}" y="${y}" font-size="15" fill="#fffdf6" stroke="#1f2f45" stroke-width="3.5" paint-order="stroke">${t}</text>`).join('')}${lines}
  ${pins.map((q) => (Math.hypot(q.x - q.tx, q.y - q.ty) > r ? `<path d="M${q.tx},${q.ty}L${q.x},${q.y}" stroke="#1f2f45" stroke-width="1.5"/><circle cx="${q.tx}" cy="${q.ty}" r="3" fill="#1f2f45"/>` : '')).join('')}
  ${pins.map((q) => `<g class="pin" data-spot="${q.k}" tabindex="0" role="button" aria-label="${esc(SPOTS[q.k][0])}"><circle cx="${q.x}" cy="${q.y}" r="${r + 5}" fill="transparent"/><circle cx="${q.x}" cy="${q.y}" r="${r}" fill="${/\d/.test(q.k[0]) ? DAYS[q.di].c : '#fdf6e7'}" stroke="${/\d/.test(q.k[0]) ? '#fdf6e7' : DAYS[q.di].c}" stroke-width="2"/><text x="${q.x}" y="${q.y + (all ? 3.5 : 5)}" font-size="${all ? 10 : 15}" fill="${/\d/.test(q.k[0]) ? '#fff' : DAYS[q.di].c}">${label(q.k)}</text></g>`).join('')}`;
}

// ---------- 日文 ----------
const gt = (t, to) => `https://translate.google.com/?sl=auto&tl=${to}&op=translate&text=${encodeURIComponent(t)}`;
const canSay = 'speechSynthesis' in window;
function say(t) {
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = .85; const v = speechSynthesis.getVoices().find((x) => /^ja/i.test(x.lang)); if (v) u.voice = v; u.onerror = (e) => { if (e.error !== 'canceled' && e.error !== 'interrupted') toast('這支手機沒辦法唸出來'); }; speechSynthesis.speak(u); } catch { toast('這支手機沒辦法唸出來'); }
}
const talk = () => `<section style="--c:var(--red)"><h2>常用日文</h2><div class="chips" role="group" aria-label="情境">${CATS.map((c) => `<button class="btn ${c === cat ? 'on' : ''}" aria-pressed="${c === cat}" data-cat="${c}">${c}</button>`).join('')}</div>
  ${TALK.map((p, i) => [p, i]).filter(([p]) => p[0] === cat).map(([p, i]) => `<div class="card say"><button class="tx" data-big="${i}"><b>${esc(p[1])}</b><span class="ja" lang="ja">${esc(p[2])}</span><small>${esc(p[3])}</small></button>${canSay ? `<button class="btn" data-say="${i}">唸</button>` : ''}</div>`).join('')}
  <p class="note">點句子會放大，可以直接拿給對方看。</p></section>
  <section style="--c:var(--indigo)"><h2>翻譯其他的話</h2><div class="card"><label for="tr">輸入中文或日文</label><textarea id="tr" rows="3" placeholder="例：這道菜可以不要加蔥嗎？">${esc(st.draft)}</textarea><div class="row"><a class="btn on" id="toJa" target="_blank" rel="noopener" href="${gt(st.draft, 'ja')}">翻成日文</a><a class="btn" id="toZh" target="_blank" rel="noopener" href="${gt(st.draft, 'zh-TW')}">翻成中文</a><a class="btn" target="_blank" rel="noopener" href="https://translate.google.com/?sl=ja&amp;tl=zh-TW&amp;op=images">翻譯照片</a></div><p class="note">會打開 Google 翻譯，需要網路。</p></div></section>`;

// ---------- 資訊 ----------
const box = (c, icon, t, body) => `<div class="box" style="--c:${c}"><h3>${ic(icon)}${t}</h3>${body}</div>`;
const leg = (a, at1, no, b, bt, tz) => `<div><div class="leg"><span><small>${a}</small><b>${at1}</b></span><i>${no}${ic('plane')}</i><span><small>${b}</small><b>${bt}</b></span></div><p class="note" style="text-align:center;margin-top:4px">${tz}</p></div>`;
const info = () => `<section><h2>航班與接送</h2>
  ${box('#24507e', 'plane', '航班資訊', leg('台北', '10:15', 'NU302', '沖繩', '12:45', '去程 1/2（週六）　起飛是台灣時間，抵達是日本時間') + leg('沖繩', '17:55', 'NU307', '台北', '18:40', '回程 1/7（週四）　起飛是日本時間，抵達是台灣時間'))}
  ${box('#a83226', 'car', '機場接送', '<div><h4>1/2（週六）06:55</h4><p>台北 → 臺灣桃園國際機場<br>車牌請看手冊</p></div><div><h4>1/7（週四）18:40</h4><p>臺灣桃園國際機場 → 台北<br>車牌：<em>未定</em></p></div>')}
  <h2>住宿與租車</h2>
  ${box('#5a4978', 'bed', '住宿安排', [['1/2、1/3 晚上', 'h1'], ['1/4、1/5 晚上', 'h2'], ['1/6 晚上', 'h3']].map(([t, k]) => `<div><p>${t}</p><h4>${esc(SPOTS[k][0])}</h4><p class="jp" lang="ja">${esc(SPOTS[k][1])}</p><div class="row" style="margin-top:8px"><a class="btn on" href="${nav(k)}" target="_blank" rel="noopener">導航</a><button class="btn" data-spot="${k}">地址電話</button></div></div>`).join(''))}
  ${box('#4d6e48', 'key', '租車與交通', `<div><h4>OTS 臨空豐崎營業所</h4><p>1/2 抵達後取車，車型 Suzuki Solio</p><p>${rich(SPOTS.ots[6])}</p><p>1/7 以單軌列車搭配計程車為主。</p><div class="row" style="margin-top:8px"><a class="btn on" href="${nav('ots')}" target="_blank" rel="noopener">導航</a><button class="btn" data-spot="ots">地址電話</button></div></div>`)}
  <h2>新年期間注意</h2>
  ${TIPS.map(([t, b, i, d]) => box(DAYS[d].c, i, esc(t), `<div><p>${rich(b)}</p></div>`)).join('')}
  <h2>緊急電話</h2>
  ${box('#a83226', 'info', '有狀況先打這裡', SOS.map(([n, t, b]) => `<div class="sos"><h4>${esc(t)}</h4><a href="tel:${encodeURIComponent(n.replace(/-/g, ''))}">${n}</a><p>${esc(b)}</p></div>`).join(''))}
  <p class="note">行程出自旅遊手冊最終版。飯店、店家的地址電話與緊急電話是另外查的，出發前請再核對一次。勾選和備註只存在這支手機。</p></section>`;

// ---------- 詳細 ----------
function spotHtml(k) {
  const s = SPOTS[k];
  const facts = s[5].split('|').map((f) => { const i = f.indexOf('：'); return i < 0 ? ['注意', f] : [f.slice(0, i), f.slice(i + 1)]; });
  return `<article><h3>${esc(s[0])}</h3><p class="jp" lang="ja">${esc(s[1])}</p><dl>${facts.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}${s[8] ? `<dt>電話</dt><dd>${tel(s[8])}</dd>` : ''}</dl>${s[6] ? `<p class="desc">${rich(s[6])}</p>` : ''}<div class="row"><a class="btn on" href="${nav(k)}" target="_blank" rel="noopener">${ic('pin')}Google 地圖</a><button class="btn" data-bigspot="${k}">給司機看</button></div></article>`;
}
const closeBtn = '<div class="row"><button class="btn" data-close style="flex:1">關閉</button></div>';
function openSheet(html, c) { const d = $('#sheet'); d.style.setProperty('--c', c); $('#sheetBody').innerHTML = html + closeBtn; if (!d.open) d.showModal(); d.scrollTop = 0; }
const openSpot = (k) => openSheet(spotHtml(k), DAYS[SPOTS[k][7] - 1].c);
function openItem(id) {
  const x = byId(id), D = DAYS[x.di], ks = x.spot ? [x.spot, ...(ALSO[x.spot] || [])] : [];
  openSheet(`<p>第 ${x.di + 1} 天　${md(D.d)}　<b>${span(x)}</b></p>${ks.length && !['car', 'train'].includes(x.icon) ? '' : `<h3>${esc(plain(x.title))}</h3>`}<p style="margin-bottom:12px">${rich(x.note)}</p><label for="memo">備註</label><textarea id="memo" rows="2" data-memo="${id}" placeholder="例：訂位代號、想點的東西">${esc(st.memo[id])}</textarea><div class="row" style="margin-bottom:18px"><button class="btn ${st.done[id] ? 'on' : ''}" data-done="${id}" aria-pressed="${!!st.done[id]}">${st.done[id] ? '已完成' : '標記完成'}</button></div>${ks.map(spotHtml).join('')}`, D.c);
}
function openBig(ja, zh) {
  $('#bigBody').innerHTML = `<p class="ja" lang="ja">${esc(ja)}</p><p style="margin-top:14px">${esc(zh)}</p><div class="row">${canSay ? '<button class="btn on" id="bigSay">唸出來</button>' : ''}<button class="btn" data-close>關閉</button></div>`;
  $('#bigSay')?.addEventListener('click', () => say(ja)); $('#big').showModal();
}

// ---------- 畫面切換 ----------
const TABS = [['today', '今日', 'sun', today], ['plan', '行程', 'list', plan], ['map', '地圖', 'pin', mapView], ['talk', '日文', 'talk', talk], ['info', '資訊', 'info', info]];
function render(keep) {
  const t = TABS.find((x) => x[0] === view), y = scrollY;
  $('#main').innerHTML = t[3]();
  $('#tabs').innerHTML = TABS.map(([k, n, i]) => `<a href="#${k}" ${k === view ? 'aria-current="page"' : ''}>${ic(i)}${n}</a>`).join('');
  if (view === 'map') drawMap();
  scrollTo(0, keep ? y : 0);
}
function route() { const h = location.hash.slice(1); view = TABS.some((x) => x[0] === h) ? h : 'today'; render(); if (view === 'plan') $('.cur')?.scrollIntoView({ block: 'center' }); }
const go = (v) => { if (location.hash === '#' + v) route(); else location.hash = v; };

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-item],[data-spot],[data-day],[data-mday],[data-goday],[data-cat],[data-say],[data-big],[data-bigspot],[data-close],[data-done]');
  if (!b) { if (e.target.matches('dialog')) e.target.close(); return; }
  const d = b.dataset;
  if (d.item) openItem(d.item);
  else if (d.spot) openSpot(d.spot);
  else if (d.day) { day = +d.day; render(); }
  else if (d.mday) { mapDay = +d.mday; render(); }
  else if (d.goday) { day = +d.goday; go('plan'); }
  else if (d.cat) { cat = d.cat; render(true); }
  else if (d.say) say(TALK[d.say][2]);
  else if (d.big) openBig(TALK[d.big][2], TALK[d.big][1]);
  else if (d.bigspot) { const s = SPOTS[d.bigspot], ad = s[5].split('|').find((f) => f.startsWith('地址：')); openBig(ad ? `${s[1]}\n${ad.slice(3)}` : s[1], `${s[0]}`); }
  else if (d.done) { st.done[d.done] = !st.done[d.done]; save(); b.classList.toggle('on', st.done[d.done]); b.setAttribute('aria-pressed', st.done[d.done]); b.textContent = st.done[d.done] ? '已完成' : '標記完成'; if (view === 'plan') render(true); }
  else b.closest('dialog').close();
});
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.pin')) { e.preventDefault(); openSpot(e.target.dataset.spot); } });
document.addEventListener('change', (e) => { const k = e.target.dataset?.todo; if (k) { st.todo[k] = e.target.checked; save(); render(true); $('#td-' + k)?.focus(); } });
document.addEventListener('input', (e) => {
  if (e.target.id === 'tr') { st.draft = e.target.value; save(); $('#toJa').href = gt(st.draft, 'ja'); $('#toZh').href = gt(st.draft, 'zh-TW'); }
  if (e.target.dataset?.memo) { st.memo[e.target.dataset.memo] = e.target.value; save(); }
});
$('#sheet').addEventListener('close', () => { if (view === 'plan') render(true); });
addEventListener('hashchange', route);
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawMap, 120); });
// 回到 App 時更新「現在」與倒數（打字中不動）
document.addEventListener('visibilitychange', () => { if (!document.hidden && (view === 'today' || view === 'plan') && !$('dialog[open]')) render(true); });
setInterval(() => { if (view === 'today' && !document.hidden && !$('dialog[open]')) render(true); }, 60000);
route();

// 離線可用（放在自己的網址時才有；在 claude.ai 預覽裡不支援）
if ('serviceWorker' in navigator && self === top) navigator.serviceWorker.register('sw.js').catch(() => {});
}
