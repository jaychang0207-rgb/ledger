// 道具欄: the packing list (by person + 公用, which bag, carry-on warnings, winter template,
// 回程模式) and the shopping list (by shop, Japanese name + photo for the clerk, who it's for,
// budget vs price, turn into an expense, 代購 paid back).
import { arr, members, member, readOnly } from '../store.js';
import { esc, fmt } from '../util.js';
import { ui } from '../state.js';

export const PACK_GROUPS = ['證件・錢', '電子產品', '衣物', '保暖', '盥洗・保養', '藥品', '其他'];
export const BAGS = { checked: '托運', carry: '手提', personal: '隨身' };
export const SHOPS = ['藥妝店', '唐吉訶德', '超市・超商', '伴手禮店', '百貨・商場', '機場', '其他'];

// Winter template for Nagoya / Hokuriku / Osaka in late January. each = one per member.
export const WINTER = [
  ['護照（效期超過回國日）', '證件・錢', 'each', 'personal'], ['Visit Japan Web QR Code 截圖', '證件・錢', 'each', 'personal'],
  ['信用卡', '證件・錢', 'shared', 'personal'], ['日圓現金', '證件・錢', 'shared', 'personal'], ['IC 卡（Suica／ICOCA）', '證件・錢', 'each', 'personal'], ['旅遊保險單', '證件・錢', 'shared', 'carry'],
  ['網卡／eSIM', '電子產品', 'shared', 'carry'], ['手機充電器', '電子產品', 'each', 'carry'], ['行動電源', '電子產品', 'each', 'carry'],
  ['發熱衣', '保暖', 'each', 'checked'], ['羽絨外套', '保暖', 'each', 'personal'], ['手套・圍巾・毛帽', '保暖', 'each', 'checked'], ['暖暖包', '保暖', 'shared', 'checked'], ['防滑防水的鞋（合掌村、北陸積雪）', '衣物', 'each', 'personal'],
  ['換洗衣物', '衣物', 'each', 'checked'], ['睡衣', '衣物', 'each', 'checked'], ['摺疊傘（金澤冬天常下雨雪）', '其他', 'shared', 'carry'],
  ['保濕乳液・護唇膏', '盥洗・保養', 'shared', 'checked'], ['牙刷・牙膏', '盥洗・保養', 'each', 'checked'],
  ['常備藥（感冒、腸胃、止痛）', '藥品', 'shared', 'carry'], ['個人用藥', '藥品', 'each', 'carry'],
  ['摺疊購物袋', '其他', 'shared', 'carry'], ['筆（填表用）', '其他', 'shared', 'personal'],
];

const POWER = /行動電源|充電寶|鋰電池|移動電源/; const LIQUID = /乳液|化妝水|洗髮|沐浴|噴霧|液|凝膠|精華|香水|飲料/;
/** Bag rules: power banks never in checked luggage; liquids in the cabin are limited. */
export function bagWarn(c) {
  if (POWER.test(c.text || '') && c.bag === 'checked') return { cls: 'bad', t: '行動電源不能托運，請放手提或隨身' };
  if (POWER.test(c.text || '')) return { cls: 'info', t: '行動電源只能手提，通常要 ≤100Wh' };
  if (LIQUID.test(c.text || '') && c.bag && c.bag !== 'checked') return { cls: 'info', t: '手提液體每瓶 ≤100ml，裝進 1 公升透明夾鏈袋' };
  return null;
}

const ownerName = (id) => (id ? member(id)?.name || '?' : '公用');
const packItems = () => arr('checks').filter((c) => c.list === 'pack');
const flag = () => (ui.packMode === 'back' ? 'back' : 'done');

function packPage(ro) {
  const all = packItems(); const f = flag(); const who = ui.packWho ?? 'all';
  const tabs = [['all', '全部'], ['', '公用'], ...members().map((m) => [m.id, m.name])].map(([v, n]) => { const xs = v === 'all' ? all : all.filter((c) => (c.owner || '') === v); const d = xs.filter((c) => c[f]).length; return `<button type="button" data-pw="${v}" class="${who === v ? 'on' : ''}">${esc(n)} <small>${d}/${xs.length}</small></button>`; }).join('');
  const it = who === 'all' ? all : all.filter((c) => (c.owner || '') === who); const dn = it.filter((c) => c[f]).length;
  const mode = `<div class="seg pmode"><button type="button" data-pmode="go" class="${f === 'done' ? 'on' : ''}">出發打包</button><button type="button" data-pmode="back" class="${f === 'back' ? 'on' : ''}">回程模式</button></div>`;
  const backNote = f === 'back' ? `<div class="win backnote"><p>回程模式：退房前一樣一樣確認收回行李箱了沒，打勾的意思是「已經收回」。</p>${ro ? '' : '<div class="row"><button class="btn sm" type="button" data-backreset>全部重新檢查</button></div>'}</div>` : '';
  const gs = [...new Set([...PACK_GROUPS, ...it.map((c) => c.group || '其他')])].filter((g) => it.some((c) => (c.group || '其他') === g));
  const row = (c) => { const w = bagWarn(c); return `<li class="${c[f] ? 'done' : ''}"><label><input type="checkbox" data-ck="${esc(c.id)}" data-fld="${f}" ${c[f] ? 'checked' : ''}><span>${esc(c.text)}${+c.qty > 1 ? ` <b class="qty">×${+c.qty}</b>` : ''}</span></label><span class="meta">${who === 'all' ? `<span class="chip own">${esc(ownerName(c.owner))}</span>` : ''}${c.bag ? `<span class="chip bag-${c.bag}">${BAGS[c.bag]}</span>` : ''}</span>${ro ? '' : `<button type="button" class="x ed" data-editck="${esc(c.id)}" aria-label="編輯 ${esc(c.text)}">✎</button>`}${w ? `<p class="bagw ${w.cls}">⚠ ${esc(w.t)}</p>` : ''}</li>`; };
  const groups = (it.length ? '' : '<p class="empty">這裡還沒有東西</p>') + gs.map((g) => { const gi = it.filter((c) => (c.group || '其他') === g); return `<h3>${esc(g)} <small>${gi.filter((c) => c[f]).length}/${gi.length}</small></h3><ul class="chk">${gi.map(row).join('')}</ul>`; }).join('');
  const qa = ro ? '' : `<form class="qa" id="qa"><input id="qaText" placeholder="新增${who === 'all' || who === '' ? '公用' : esc(ownerName(who)) + '的'}東西，例如：暖暖包" aria-label="新增項目"><select id="qaGroup" aria-label="分類">${PACK_GROUPS.map((g) => `<option>${g}</option>`).join('')}</select><button class="btn pri" type="submit">加入</button></form>`;
  const tpl = ro ? '' : `<div class="win tplbox"><p>一鍵加入冬季日本行李範本（每個人的護照、發熱衣、防滑鞋，加上全家共用的暖暖包、網卡…），已經有的不會重複。</p><div class="row"><button class="btn sm" type="button" data-tpl>套用冬季範本</button></div></div>`;
  return mode + `<div class="seg ptabs">${tabs}</div>` + backNote + `<div class="prog"><i style="width:${it.length ? (dn / it.length) * 100 : 0}%"></i></div><p class="note" style="margin:6px 0 0">${it.length ? `${f === 'back' ? '已收回' : '已打包'} ${dn} / ${it.length} 項${dn === it.length ? (f === 'back' ? '，沒有東西留在飯店！' : '，全部到手！') : ''}` : ''}</p>` + groups + qa + tpl
    + '<p class="note">行動電源、鋰電池只能放手提或隨身行李；手提液體每瓶 100ml 以下。</p>';
}

function buyPage(ro) {
  const it = arr('checks').filter((c) => c.list === 'buy');
  const shops = [...new Set([...SHOPS, ...it.map((c) => c.group || '其他')])].filter((g) => it.some((c) => (c.group || '其他') === g));
  const fam = new Set(members().map((m) => m.name)); const isProxy = (c) => c.forWhom && !fam.has(c.forWhom) && c.forWhom !== '自己家';
  const budget = it.reduce((s, c) => s + (+c.budget || 0) * (+c.qty || 1), 0); const spent = it.filter((c) => c.done).reduce((s, c) => s + (+c.price || 0), 0);
  const owed = it.filter((c) => isProxy(c) && c.done && !c.reimbursed).reduce((s, c) => s + (+c.price || 0), 0);
  const sum = `<div class="sum"><div><small>已買</small><b>${it.filter((c) => c.done).length}/${it.length}</b><small>項</small></div><div><small>預算</small><b>${budget ? `¥${fmt(budget)}` : '—'}</b><small>實付 ¥${fmt(spent)}</small></div><div class="${owed ? 'over' : ''}"><small>代購待收</small><b>¥${fmt(owed)}</b><small>${owed ? '記得跟親友收錢' : '都收齊了'}</small></div></div>`;
  const row = (c) => `<li class="${c.done ? 'done' : ''}"><label><input type="checkbox" data-ck="${esc(c.id)}" data-fld="done" ${c.done ? 'checked' : ''}><span>${esc(c.text)}${+c.qty > 1 ? ` <b class="qty">×${+c.qty}</b>` : ''}${c.nameJa ? `<small class="ja" lang="ja">${esc(c.nameJa)}</small>` : ''}</span></label><span class="meta">${c.photo ? '📷' : ''}${c.forWhom ? `<span class="chip own">${esc(c.forWhom)}</span>` : ''}${c.done && c.price ? `<span class="chip">¥${fmt(c.price)}</span>` : c.budget ? `<span class="chip">預算 ¥${fmt(c.budget)}</span>` : ''}</span>${ro ? '' : `<button type="button" class="x ed" data-editck="${esc(c.id)}" aria-label="編輯 ${esc(c.text)}">✎</button>`}
    <div class="row brow">${c.nameJa || c.photo ? `<button class="btn sm" type="button" data-clerk="${esc(c.id)}">給店員看</button>` : ''}${!ro && c.done && c.price && !c.expId ? `<button class="btn sm" type="button" data-buyexp="${esc(c.id)}">轉成花費</button>` : ''}${c.expId ? '<span class="note">已記帳</span>' : ''}${isProxy(c) && c.done ? `<label class="ck paid"><input type="checkbox" data-ck="${esc(c.id)}" data-fld="reimbursed" ${c.reimbursed ? 'checked' : ''} ${ro ? 'disabled' : ''}><span>代購已收款</span></label>` : ''}</div></li>`;
  const groups = (it.length ? '' : '<p class="empty">購物清單是空的</p>') + shops.map((g) => { const gi = it.filter((c) => (c.group || '其他') === g); return `<h3>${esc(g)} <small>${gi.filter((c) => c.done).length}/${gi.length}・進到這種店就看這裡</small></h3><ul class="chk buy">${gi.map(row).join('')}</ul>`; }).join('');
  const qa = ro ? '' : `<form class="qa" id="qa"><input id="qaText" placeholder="要買什麼，例如：合利他命" aria-label="新增項目"><select id="qaGroup" aria-label="店家">${SHOPS.map((g) => `<option>${g}</option>`).join('')}</select><button class="btn pri" type="submit">加入</button></form><p class="note">按 ✎ 可以填日文名稱、照片、幫誰買、預算；買到後填實際價格就能一鍵轉成花費。</p>`;
  return sum + groups + qa;
}

export function listPage() {
  const ro = readOnly();
  const seg = `<div class="seg">${[['pack', '行李清單'], ['buy', '購物清單']].map(([v, n]) => `<button type="button" data-ls="${v}" class="${ui.list === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  return seg + (ui.list === 'buy' ? buyPage(ro) : packPage(ro));
}

/** Items the winter template would add (skipping what is already on the list for that person). */
export function templateItems() {
  const have = new Set(packItems().map((c) => `${c.owner || ''}|${c.text}`)); const out = [];
  const plain = (t) => t.replace(/（.*?）/g, '');
  const haveLoose = new Set(packItems().map((c) => `${c.owner || ''}|${plain(c.text)}`));
  WINTER.forEach(([text, group, who, bag]) => {
    const owners = who === 'each' ? members().map((m) => m.id) : [''];
    owners.forEach((owner) => { const k = `${owner}|${text}`; if (!have.has(k) && !haveLoose.has(`${owner}|${plain(text)}`) && !(owner && haveLoose.has(`|${plain(text)}`) && who === 'shared')) out.push({ list: 'pack', text, group, owner, bag, qty: 1, done: false, back: false }); });
  });
  return out;
}
