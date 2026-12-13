// Small shared helpers: escaping, numbers, dates, files, toast.
export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n) => Math.round(+n || 0).toLocaleString('zh-TW');
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const safeUrl = (u) => (/^https:\/\//.test(u || '') ? u : '');

const WD = '日一二三四五六';
// Dates are kept as 'YYYY-MM-DD' strings and always read as local dates.
export const parseDate = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return ymd(d); };
export const diffDays = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 864e5);
export const md = (s) => { const d = parseDate(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
export const dayLabel = (s) => { const d = parseDate(s); return `${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）`; };
export const nowHM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

// Google Maps official URL formats (open the Maps app on phones).
export const mapSearch = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
export const mapDir = (q, mode = 'transit') => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}&travelmode=${mode}`;

export function toast(t) {
  const e = $('toast'); e.textContent = t; e.classList.add('on');
  clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('on'), 2000);
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('已複製：' + t); }
  catch { toast('無法複製，請長按文字'); }
}

export async function saveFile(name, text, mime) {
  const blob = new Blob([text], { type: mime }); const file = new File([blob], name, { type: mime });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return true; }
    catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const u = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = u; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 5000); return true;
}

// Two taps to confirm a destructive button.
export function armed(btn, label, confirmLabel, action) {
  btn.onclick = () => {
    if (!btn.dataset.arm) { btn.dataset.arm = 1; btn.textContent = confirmLabel; setTimeout(() => { delete btn.dataset.arm; btn.textContent = label; }, 4000); return; }
    delete btn.dataset.arm; btn.textContent = label; action();
  };
}
