// Shared UI: the edit dialog (RPG window), the full-screen "show it to them" card.
import { $, esc } from './util.js';

let onSave = null, onDel = null, fieldsNow = [];

function control(f, v) {
  const id = 'f_' + f.k;
  const lab = `${esc(f.l)}${f.req ? ' <b class="req">*</b>' : ''}`;
  if (f.opts) {
    const opts = f.opts.map((o) => { const a = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a[0])}" ${String(a[0]) === String(v ?? '') ? 'selected' : ''}>${esc(a[1])}</option>`; }).join('');
    return `<label>${lab}<select id="${id}">${opts}</select></label>`;
  }
  if (f.colors) return `<fieldset class="swatches"><legend>${lab}</legend>${f.colors.map((c) => `<label class="sw"><input type="radio" name="${id}" value="${c}" ${c === v ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</fieldset>`;
  if (f.multi) { const set = new Set(v || []); return `<fieldset class="multi"><legend>${lab}</legend>${f.multi.map(([val, name]) => `<label class="ck"><input type="checkbox" name="${id}" value="${esc(val)}" ${set.has(val) ? 'checked' : ''}><span>${esc(name)}</span></label>`).join('')}</fieldset>`; }
  if (f.check) return `<label class="ck"><input id="${id}" type="checkbox" ${v ? 'checked' : ''}><span>${lab}</span></label>`;
  if (f.area) return `<label>${lab}<textarea id="${id}" rows="${f.rows || 3}" placeholder="${esc(f.ph || '')}">${esc(v)}</textarea></label>`;
  const t = f.t || 'text';
  return `<label>${lab}<input id="${id}" type="${t}" ${t === 'number' ? 'inputmode="decimal" step="any"' : ''} value="${esc(v)}" placeholder="${esc(f.ph || '')}" ${f.req ? 'required' : ''}></label>`;
}
function read(f) {
  if (f.colors) { const c = document.querySelector(`input[name="f_${f.k}"]:checked`); return c ? c.value : ''; }
  if (f.multi) return [...document.querySelectorAll(`input[name="f_${f.k}"]:checked`)].map((x) => x.value);
  const el = $('f_' + f.k); if (f.check) return el.checked;
  let v = el.value; if (f.t === 'number' || f.num) v = v === '' ? '' : +v; return v;
}

/**
 * fields: array of field specs, or arrays of two specs for a side-by-side row.
 * spec: {k, l, t?, opts?, area?, check?, colors?, req?, ph?, num?, note?}
 */
export function openForm(title, fields, obj, save, remove, intro) {
  $('dlgTitle').textContent = title;
  fieldsNow = fields.flat();
  $('dlgBody').innerHTML = (intro ? `<p class="note">${esc(intro)}</p>` : '') + fields.map((row) => (Array.isArray(row) ? `<div class="two">${row.map((f) => control(f, obj[f.k])).join('')}</div>` : (row.head ? `<h4>${esc(row.head)}</h4>` : control(row, obj[row.k])))).join('');
  onSave = () => { const o = { ...obj }; fieldsNow.filter((f) => f.k).forEach((f) => { o[f.k] = read(f); }); save(o); };
  onDel = remove || null;
  $('dlgDel').hidden = !remove; $('dlgSave').hidden = false;
  $('dlg').showModal();
}

export function initDialog() {
  $('dlgForm').addEventListener('submit', (e) => { e.preventDefault(); const s = onSave; $('dlg').close(); s && s(); });
  $('dlgCancel').onclick = () => $('dlg').close();
  $('dlgDel').onclick = () => {
    const b = $('dlgDel');
    if (b.dataset.arm) { delete b.dataset.arm; b.textContent = '刪除'; const d = onDel; $('dlg').close(); d && d(); }
    else { b.dataset.arm = 1; b.textContent = '再按一次確認刪除'; }
  };
  $('dlg').addEventListener('close', () => { delete $('dlgDel').dataset.arm; $('dlgDel').textContent = '刪除'; });
  $('sheet').addEventListener('click', (e) => { if (e.target.closest('[data-sheetclose]') || e.target === $('sheet')) $('sheet').close(); });
  $('big').addEventListener('click', (e) => { if (e.target.closest('[data-bigclose]') || e.target === $('big')) $('big').close(); });
}

/** Full-screen card to show a driver, clerk or station staff. lines: [{t, cls}] */
export function showBig(lines, speakText) {
  $('bigBody').innerHTML = lines.map((l) => `<p class="${l.cls || ''}">${esc(l.t)}</p>`).join('');
  $('bigSpeak').hidden = !speakText || !('speechSynthesis' in window);
  $('bigSpeak').onclick = () => speak(speakText);
  $('big').showModal();
}

let jaVoice = null;
function pickVoice() { const vs = speechSynthesis.getVoices(); jaVoice = vs.find((v) => /^ja/i.test(v.lang)) || null; }
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
export const canSpeak = () => 'speechSynthesis' in window;
export function speak(text) {
  if (!canSpeak()) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/_{2,}/g, '')); u.lang = 'ja-JP'; u.rate = 0.9; if (jaVoice) u.voice = jaVoice;
  speechSynthesis.speak(u); return true;
}

/** Read-only detail sheet; html is built by the caller from escaped values. */
export function showSheet(html) { $('sheetBody').innerHTML = html; if (!$('sheet').open) $('sheet').showModal(); }
export function closeSheet() { if ($('sheet').open) $('sheet').close(); }
