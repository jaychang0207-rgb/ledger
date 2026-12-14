// 金幣袋: expenses in yen or NT$, who paid and who shares, budgets, settling up, the cash wallet.
// Every expense is turned into yen with its own rate (or the trip rate) for totals and splitting.
import { st, members, member, rate, days, readOnly, focusIndex, loc } from '../store.js';
import { esc, fmt, dayLabel, md, ymd, nowHM } from '../util.js';
import { ui } from '../state.js';

export const CATS = ['餐飲', '交通', '住宿', '門票', '購物', '伴手禮', '藥妝', '其他'];
export const METHODS = { cash: '現金', card: '信用卡', ic: 'IC 卡', mobile: '行動支付' };

export const xRate = (x) => +x.rate || rate() || 0;
export const jpyOf = (x) => (x.cur === 'TWD' ? (xRate(x) ? (+x.amt || 0) / xRate(x) : 0) : +x.amt || 0);
export const twdOf = (x) => (x.cur === 'TWD' ? +x.amt || 0 : (+x.amt || 0) * xRate(x));
export const money = (x) => (x.cur === 'TWD' ? `NT$${fmt(x.amt)}` : `¥${fmt(x.amt)}`);

/** Each member's share of one expense, in yen. Custom amounts first, the rest split evenly. */
export function shares(x) {
  const all = members().map((m) => m.id); const ids = (x.splitIds || []).filter((id) => all.includes(id));
  const who = ids.length ? ids : all; const total = jpyOf(x); const out = {};
  const toJpy = (v) => (x.cur === 'TWD' ? (xRate(x) ? +v / xRate(x) : 0) : +v);
  let fixed = 0; const custom = x.custom || {};
  who.forEach((id) => { if (custom[id] !== '' && custom[id] != null) { out[id] = toJpy(custom[id]); fixed += out[id]; } });
  const rest = who.filter((id) => !(id in out));
  if (rest.length) rest.forEach((id) => { out[id] = (total - fixed) / rest.length; });
  else if (Math.abs(total - fixed) > 0.5 && x.payerId) out[x.payerId] = (out[x.payerId] || 0) + total - fixed;
  return out;
}

const list = () => Object.values(st.expenses);
export function totals() {
  const ex = list(); const ms = members();
  const paid = Object.fromEntries(ms.map((m) => [m.id, 0])); const used = { ...paid };
  ex.forEach((x) => { if (x.payerId in paid) paid[x.payerId] += jpyOf(x); Object.entries(shares(x)).forEach(([id, v]) => { if (id in used) used[id] += v; }); });
  return { ex, paid, used, jpy: ex.reduce((s, x) => s + jpyOf(x), 0), twd: ex.reduce((s, x) => s + twdOf(x), 0) };
}
/** Fewest transfers so everyone has paid their own share. */
export function settle(paid, used) {
  const bal = members().map((m) => ({ m, v: (paid[m.id] || 0) - (used[m.id] || 0) }));
  const cr = bal.filter((b) => b.v > 0.5).sort((a, b) => b.v - a.v), dr = bal.filter((b) => b.v < -0.5).sort((a, b) => a.v - b.v); const tx = [];
  let i = 0, j = 0; while (i < cr.length && j < dr.length) { const x = Math.min(cr[i].v, -dr[j].v); tx.push({ from: dr[j].m, to: cr[i].m, jpy: x }); cr[i].v -= x; dr[j].v += x; if (cr[i].v < 0.5) i++; if (dr[j].v > -0.5) j++; }
  return tx;
}
/** Cash wallet: yen exchanged minus yen spent in cash, overall and per member. */
export function wallet() {
  const logs = Object.values(st.cash || {}); const ex = list().filter((x) => (x.method || 'cash') === 'cash');
  const inJ = logs.reduce((s, c) => s + (+c.jpy || 0), 0); const outJ = ex.reduce((s, x) => s + jpyOf(x), 0);
  const per = members().map((m) => ({ m, in: logs.filter((c) => c.memberId === m.id).reduce((s, c) => s + (+c.jpy || 0), 0), out: ex.filter((x) => x.payerId === m.id).reduce((s, x) => s + jpyOf(x), 0) })).filter((p) => p.in);
  return { logs, inJ, outJ, left: inJ - outJ, per, twdIn: logs.reduce((s, c) => s + (+c.twd || 0), 0) };
}

const meter = (v, max, over) => `<span class="mt"><i class="${over ? 'over' : ''}" style="width:${max ? Math.min(100, (v / max) * 100) : 0}%"></i></span>`;

export function moneyPage() {
  const r = rate(); const ms = members(); const ro = readOnly(); const t = st.trip;
  const { ex, paid, used, jpy, twd } = totals(); const w = wallet();
  const fd = days()[focusIndex()]?.date; const dayJ = (d) => ex.filter((x) => x.date === d).reduce((s, x) => s + jpyOf(x), 0);
  const today = dayJ(fd); const daily = +t.budgetDaily || 0; const totalB = +t.budgetTotal || 0;
  const tile = (k, v, s, cls = '') => `<div class="${cls}"><small>${k}</small><b>${v}</b><small>${s}</small></div>`;
  const kpi = `<div class="sum">${tile('總花費', `¥${fmt(jpy)}`, `約 NT$${fmt(twd)}`)}${tile(`${fd ? md(fd) : ''} 花費`, `¥${fmt(today)}`, daily ? (today > daily ? `⚠ 超支 ¥${fmt(today - daily)}` : `預算剩 ¥${fmt(daily - today)}`) : `約 NT$${fmt(today * r)}`, daily && today > daily ? 'over' : '')}${tile('手上現金', `¥${fmt(w.left)}`, w.logs.length ? `已換 ¥${fmt(w.inJ)}` : '還沒記錄換匯', w.logs.length && w.left < 0 ? 'over' : '')}</div>`;
  const budget = totalB ? `<div class="win budget"><div class="bt"><span>總預算 NT$${fmt(totalB)}</span><b class="${twd > totalB ? 'warn-i' : ''}">${twd > totalB ? `⚠ 超支 NT$${fmt(twd - totalB)}` : `剩 NT$${fmt(totalB - twd)}`}</b></div>${meter(twd, totalB, twd > totalB)}<p class="note" style="margin:6px 0 0">已用 ${Math.round((twd / totalB) * 100)}%</p></div>`
    : (ro ? '' : '<p class="note">在「旅程設定」可以設定總預算和每日預算，超過時會變色提醒。</p>');
  const dmax = Math.max(daily, ...days().map((d) => dayJ(d.date)), 1);
  const perDay = `<h3>每日花費 <small>${daily ? `每日預算 ¥${fmt(daily)}` : '以花最多的一天為滿格'}</small></h3><ul class="win meters">${days().map((d) => { const v = dayJ(d.date); const over = daily && v > daily; return `<li class="${d.date === fd ? 'now' : ''}"><span class="mn">${md(d.date)}</span>${meter(v, daily || dmax, over)}<span class="mv">¥${fmt(v)}${over ? ' <b class="warn-i">超支</b>' : ''}</span></li>`; }).join('')}</ul>`;
  const by = CATS.map((c) => [c, ex.filter((x) => x.cat === c).reduce((s, x) => s + jpyOf(x), 0)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const cats = `<h3>花費類別</h3><ul class="win meters cat">${by.length ? by.map(([c, v]) => `<li><span class="mn">${c}</span>${meter(v, by[0][1])}<span class="mv">¥${fmt(v)} <small>${Math.round((v / jpy) * 100)}%</small></span></li>`).join('') : '<li class="empty">還沒有花費</li>'}</ul>`;
  const umax = Math.max(1, ...ms.map((m) => used[m.id] || 0));
  const people = `<h3>每人花費 <small>自己分到的部分</small></h3><ul class="win meters">${ms.map((m) => `<li><span class="mn">${esc(m.name)}</span>${meter(used[m.id] || 0, umax)}<span class="mv">¥${fmt(used[m.id])}<small>已付 ¥${fmt(paid[m.id])}</small></span></li>`).join('')}</ul>`;
  const tx = settle(paid, used);
  const settleH = `<h3>隊伍分帳 <small>誰要給誰多少（最少筆數）</small></h3><div class="settle">${tx.length ? tx.map((x) => `<div>${esc(x.from.name)} 要給 ${esc(x.to.name)} <b>¥${fmt(x.jpy)}</b>（約 NT$${fmt(x.jpy * r)}）</div>`).join('') : '<div>目前大家付得剛好，不用找錢</div>'}</div>`;
  const walletH = `<h3>現金錢包 <small>換了多少日圓、手上還剩多少</small></h3><div class="win">${w.per.length ? `<ul class="meters">${w.per.map((p) => `<li><span class="mn">${esc(p.m.name)}</span>${meter(Math.max(0, p.in - p.out), p.in, p.in - p.out < 0)}<span class="mv">剩 ¥${fmt(p.in - p.out)}</span></li>`).join('')}</ul>` : ''}${w.logs.length ? `<ul class="cashlog">${w.logs.sort((a, b) => String(b.date).localeCompare(String(a.date))).map((c) => `<li><button type="button" class="linkish" data-cashe="${esc(c.id)}" ${ro ? 'disabled' : ''}>${c.date ? md(c.date) : ''} ${esc(member(c.memberId)?.name || '全家')} 換了 ¥${fmt(c.jpy)}${c.twd ? `（NT$${fmt(c.twd)}，匯率 ${(+c.twd / +c.jpy).toFixed(4)}）` : ''}</button></li>`).join('')}</ul>` : '<p class="note" style="margin:0">記下在台灣或日本換了多少日圓，就能算出手上還有多少現金（付款方式選「現金」的花費會扣掉）。</p>'}${ro ? '' : '<div class="row"><button class="btn sm" type="button" data-newcash>＋ 記錄換匯</button></div>'}</div>`;
  const f = ui.expF; const seg = `<div class="seg">${[['all', '全部'], ...days().map((d) => [d.date, md(d.date)])].map(([v, n]) => `<button type="button" data-ef="${v}" class="${f === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const rows = ex.filter((x) => f === 'all' || x.date === f).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.time || '').localeCompare(String(a.time || '')) || String(b.id).localeCompare(String(a.id)));
  const split = (x) => { const ids = (x.splitIds || []).filter((id) => member(id)); return ids.length && ids.length < ms.length ? `・${ids.map((id) => member(id).name).join('、')}分` : ''; };
  const listH = `<h3>交易紀錄</h3>${seg}<ul class="rows">${rows.length ? rows.map((x) => `<li data-exp="${esc(x.id)}" ${ro ? 'aria-disabled="true"' : ''}><div><b>${esc(x.title)}</b>${x.photo ? ' <span title="有收據照片">📷</span>' : ''}${x.taxFree ? ' <span class="chip">免稅</span>' : ''}<br><small>${x.date ? dayLabel(x.date) : ''}${x.time ? ' ' + esc(x.time) : ''}・${esc(x.cat)}・${esc(member(x.payerId)?.name || x.payer || '')} 付${METHODS[x.method] ? `（${METHODS[x.method]}）` : ''}${esc(split(x))}</small></div><div class="amt">${money(x)}<small>${x.cur === 'TWD' ? `¥${fmt(jpyOf(x))}` : `NT$${fmt(twdOf(x))}`}</small></div></li>`).join('') : '<li class="empty">這天還沒有記帳</li>'}</ul>`;
  const exp = `<div class="row"><button class="btn sm" id="csv" type="button">匯出 CSV（Excel 可開）</button></div><p class="note">花費只存在這支手機。家人各自記帳的話，可以互傳「存檔」檔案再「讀檔」合併，同一筆不會重複。</p>`;
  return kpi + budget + perDay + cats + people + settleH + walletH + listH + exp;
}

/** Quick entry: amount, then one tap on a category saves it. */
export function quickSheet() {
  const cur = ui.qCur || 'JPY';
  return `<form id="qexp" class="qexp"><h3>記一筆帳</h3><div class="qamt"><button type="button" class="qcur" data-qcur>${cur === 'TWD' ? 'NT$' : '¥'}</button><input id="qAmt" type="number" inputmode="decimal" step="any" placeholder="金額" aria-label="金額" autocomplete="off"></div>
  <p class="note" style="margin:0">輸入金額，再點分類就記好了（${esc(member(loc.prefs.me)?.name || members()[0]?.name || '')} 付、現金、全家平分）</p>
  <div class="qcats">${CATS.map((c) => `<button type="button" class="btn" data-qcat="${c}">${c}</button>`).join('')}</div>
  <div class="acts"><button class="btn" type="button" data-qmore>更多欄位…</button><button class="btn" type="button" data-sheetclose>取消</button></div></form>`;
}
export const quickDefaults = () => {
  const ds = days(); const t = ymd(); const date = ds.some((d) => d.date === t) ? t : ds[focusIndex()]?.date;
  return { date, time: nowHM(), cur: ui.qCur || 'JPY', rate: rate(), method: 'cash', splitIds: [], payerId: st.members[loc.prefs.me] ? loc.prefs.me : members()[0]?.id || '' };
};

export function csvText() {
  const ms = members(); const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = list().sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.time || '').localeCompare(String(b.time || '')));
  return '﻿' + [['日期', '時間', '項目', '分類', '付款方式', '誰付的', '分攤', '幣別', '金額', '日圓', '台幣', '匯率', '免稅', '備註', ...ms.map((m) => `${m.name}分到（日圓）`)],
    ...rows.map((x) => { const sh = shares(x); return [x.date, x.time || '', x.title, x.cat, METHODS[x.method] || '', member(x.payerId)?.name || x.payer || '', (x.splitIds || []).length ? x.splitIds.map((id) => member(id)?.name || '').join('、') : '全部', x.cur || 'JPY', x.amt, Math.round(jpyOf(x)), Math.round(twdOf(x)), xRate(x), x.taxFree ? '是' : '', x.note || '', ...ms.map((m) => Math.round(sh[m.id] || 0))]; })].map((x) => x.map(q).join(',')).join('\n');
}
