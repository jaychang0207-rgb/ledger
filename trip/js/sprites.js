// 8x8 pixel sprites drawn as SVG rects, and the overworld scene behind the map band.
export const PAL = { y: '#ffd54a', o: '#d9971c', w: '#ffffff', d: '#2b2140', r: '#e84a4a', g: '#3faa5a', b: '#4a8cff', l: '#bfe3ff', k: '#ffd3a8', n: '#8a5a2b', s: '#9aa3c8', p: '#ff9bd2', t: '#6b4a2b' };
export const SPR = {
  castle: ['...gg...', '..gggg..', '...ww...', '.gggggg.', '..wwww..', 'gggggggg', '.wwddww.', '.wwddww.'],
  house: ['...ww...', '..wwnn..', '.wwnnnn.', 'wwnnnnnn', '.yyyyyy.', '.ydyydy.', '.yyyyyy.', '.yyddyy.'],
  gate: ['rrrrrrrr', '.rrrrrr.', '..r..r..', 'rrrrrrrr', '..r..r..', '..r..r..', '..r..r..', '.dd..dd.'],
  wave: ['........', '..ll....', '.lbbl...', 'lbbbbl.l', 'bbbbbbll', 'bbllbbbb', 'bbbbbbbb', 'bbbbbbbb'],
  plane: ['...w....', '...ww...', 'w..ww...', 'wwwwwwww', 'w..ww...', '...ww...', '...w....', '........'],
  hero: ['..rrr...', '.rrrrr..', '..kkk...', '..kdk...', '.bbbbb..', 'k.bbb.k.', '..b.b...', '.dd.dd..'],
  face: ['..dddd..', '.dddddd.', '.dkkkkd.', '.kdkkdk.', '.kkkkkk.', '..kddk..', '.bbbbbb.', 'bbbbbbbb'],
  train: ['.wwwwww.', 'wbbbbbbw', 'wblbblbw', 'wbbbbbbw', 'wwwwwwww', 'wyywwyyw', 'wwwwwwww', '.d.dd.d.'],
  star: ['...y....', '..yyy...', 'yyyyyyy.', '.yyyyy..', '..yyy...', '.yy.yy..', '.y...y..', '........'],
  rice: ['...ww...', '..wwww..', '..wwww..', '.wwwwww.', '.wddddw.', 'wwddddww', 'wwddddww', '........'],
  bed: ['........', 'd.......', 'dww.....', 'dwwrrrrr', 'drrrrrrr', 'dddddddd', 'd......d', '........'],
  bag: ['..d..d..', '.d....d.', 'pppppppp', 'pppppppp', 'ppwppwpp', 'pppppppp', 'pppppppp', 'pppppppp'],
  flag: ['.r......', '.rrr....', '.rrrrr..', '.rrr....', '.r......', '.d......', '.d......', 'ddd.....'],
  cup: ['........', '.w.w....', '..w.w...', 'llllll..', 'lwwwwlll', 'lwwwwl.l', '.llll.ll', '........'],
  mark: ['...yy...', '...yy...', '...yy...', '...yy...', '...yy...', '........', '...yy...', '...yy...'],
  coin: ['..yyyy..', '.yyyyyy.', 'yyoyyyyy', 'yyoyyyyy', 'yyoyyyyy', 'yyoyyyyy', '.yyyyyy.', '..yyyy..'],
  map: ['yyyyyyy.', 'ywwwwwyy', '.wgwbww.', '.wggbbw.', '.wwgwrw.', '.wwwwww.', 'yywwwwwy', '.yyyyyyy'],
  book: ['rrrrrrr.', 'rwwwwwr.', 'rwddwwr.', 'rwwwwwr.', 'rwddwwr.', 'rwwwwwr.', 'rrrrrrrw', '.wwwwwww'],
  potion: ['...dd...', '...ww...', '..wwww..', '.wbbbbw.', '.bbbbbb.', '.bblbbb.', '.bbbbbb.', '..bbbb..'],
  sun: ['...y....', '.y.y.y..', '..yyy...', 'yyyyyyy.', '..yyy...', '.y.y.y..', '...y....', '........'],
  pin: ['..rrrr..', '.rrrrrr.', '.rrwwrr.', '.rrwwrr.', '.rrrrrr.', '..rrrr..', '...rr...', '...rr...'],
  talk: ['wwwwwww.', 'wbbbbbw.', 'wbwbwbw.', 'wbbbbbw.', 'wwwwwww.', '..ww....', '.w......', '........'],
  chest: ['.nnnnnn.', 'nyyyyyyn', 'nnnnnnnn', 'ntttyttn', 'nttyyttn', 'nttttttn', 'nnnnnnnn', '........'],
  sos: ['rrrrrrrr', 'rwwrwwrr', 'rwrrwrwr', 'rwwrwrwr', 'rrwrwrwr', 'rwwrwwrr', 'rrrrrrrr', '........'],
  party: ['.d....d.', 'dkd..dkd', '.k....k.', 'bbb..rrr', '.b....r.', 'b.b..r.r', '........', '........'],
  gear: ['...ss...', '.s.ss.s.', '..ssss..', 'sss..sss', 'sss..sss', '..ssss..', '.s.ss.s.', '...ss...'],
  save: ['bbbbbbb.', 'bwwwwbbb', 'bwwwwbbb', 'bbbbbbbb', 'bllllllb', 'blddddlb', 'bllllllb', 'bbbbbbbb'],
  key: ['..yyy...', '.y...y..', '.y...y..', '..yyy...', '...y....', '...yy...', '...y....', '...yy...'],
  ticket: ['........', 'oyyyyyyo', 'yydyyyyy', 'yyyyyyyy', 'yydyyyyy', 'oyyyyyyo', '........', '........'],
  car: ['........', '..rrrr..', '.rllllr.', 'rrrrrrrr', 'rwrrrrwr', 'rrrrrrrr', '.dd..dd.', '........'],
  ic: ['........', 'gggggggg', 'gyyggggg', 'gyyggggg', 'gggggggg', 'gggwwwwg', 'gggggggg', '........'],
  sword: ['......ww', '.....www', '....www.', '.y.www..', '..yww...', '..ny....', '.n..y...', 'n.......'],
};

export function pix(name, over = {}) {
  const pal = { ...PAL, ...over };
  return (SPR[name] || []).map((row, y) => [...row].map((c, x) => (pal[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${pal[c]}"/>` : '')).join('')).join('');
}
export const icon = (name, cls = '', over) => `<svg class="${cls}" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${pix(name, over)}</svg>`;
/** A family member as a little hero in their own colour. */
export const memberSprite = (m, cls = '', kind = 'hero') => icon(kind, cls, { b: (m && m.color) || PAL.b });

export const KINDS = ['景點', '餐廳', '交通', '住宿', '購物', '活動', '休息', '其他'];
export const KICON = { 交通: 'train', 景點: 'star', 餐廳: 'rice', 住宿: 'bed', 購物: 'bag', 活動: 'flag', 休息: 'cup', 其他: 'mark' };

/** Icon for a day on the overworld path, from its place in the trip and its city. */
export function dayIcon(day, i, n) {
  if (i === 0 || i === n - 1) return 'plane';
  const c = `${day.city || ''}${day.title || ''}`;
  if (/合掌|白川/.test(c)) return 'house';
  if (/富山|海/.test(c)) return 'wave';
  if (/金澤|金沢|京都|神社/.test(c)) return 'gate';
  if (/名古屋|大阪|城/.test(c)) return 'castle';
  return 'star';
}

/** Night-sky overworld sized to the element's real pixels; ground starts at groundY. */
export function drawScene(svg, groundY) {
  const host = svg.parentElement; const W = Math.ceil(host.clientWidth), H = Math.ceil(host.clientHeight);
  if (!W || !H) return;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const G = Math.round(groundY);
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; const q = (v) => Math.round(v / 4) * 4;
  let o = `<defs><linearGradient id="sk" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#121848"/><stop offset="1" stop-color="#2e3d9c"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sk)"/>`;
  for (let i = 0; i < W / 8; i++) { const x = q(rnd() * W), y = q(rnd() * G * 0.7), z = rnd() < 0.2 ? 4 : 2; o += `<rect x="${x}" y="${y}" width="${z}" height="${z}" fill="#fff" opacity="${(0.35 + rnd() * 0.6).toFixed(2)}"/>`; }
  const mx = W - 70; o += `<g fill="#f6f0c8"><rect x="${mx}" y="24" width="24" height="24"/><rect x="${mx - 4}" y="28" width="32" height="16"/></g><rect x="${mx + 8}" y="30" width="6" height="6" fill="#e2d89e"/>`;
  const peak = (cx, h, body, shade) => { let p = ''; for (let i = 0; i < h; i += 8) { const w = q((h - i) * 1.5); const y = G - i - 8; const snow = i > h - 30; p += `<rect x="${cx - w}" y="${y}" width="${w}" height="8" fill="${snow ? '#ffffff' : body}"/><rect x="${cx}" y="${y}" width="${w}" height="8" fill="${snow ? '#d9e0ff' : shade}"/>`; } return p; };
  const n = Math.max(3, Math.round(W / 170));
  for (let i = 0; i < n; i++) { const cx = q((i + 0.5) * W / n + (rnd() - 0.5) * 40); o += peak(cx, q(Math.min(G * 0.42, 60 + rnd() * 50)), '#5868cf', '#4657bd'); }
  o += `<rect y="${G}" width="${W}" height="${H - G}" fill="#2f7d3e"/><rect y="${G}" width="${W}" height="6" fill="#4fa95c"/>`;
  for (let i = 0; i < W / 14; i++) { const x = q(rnd() * W), y = q(G + 12 + rnd() * Math.max(4, H - G - 16)); o += `<rect x="${x}" y="${y}" width="12" height="4" fill="#3f9a4d"/>`; }
  svg.innerHTML = o;
}
