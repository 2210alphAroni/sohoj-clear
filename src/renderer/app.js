'use strict';

/* =====================================================================
   সহজ ক্লিয়ার (Sohoj Clear) — renderer
   Sandboxed UI only: all filesystem work happens in the main process
   through the window.sohaj bridge (see preload.js).
   ===================================================================== */

/* ---------- icons (Lucide-style inline SVG, consistent 2px stroke) ---------- */
const ICONS = {
  eraser: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
  folderOpen: '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v1"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  hardDrive: '<line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  shieldCheck: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  scanSearch: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="11" cy="11" r="3"/><path d="m21 21-4.3-4.3"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  fileText: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
  package: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  gpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  circleCheck: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
  rotateCcw: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  circleArrowUp: '<circle cx="12" cy="12" r="10"/><path d="m16 12-4-4-4 4"/><path d="M12 16V8"/>',
  shieldAlert: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}

/* ---------- helpers ---------- */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function bnDigits(s) {
  const map = { 0: '০', 1: '১', 2: '২', 3: '৩', 4: '৪', 5: '৫', 6: '৬', 7: '৭', 8: '৮', 9: '৯' };
  return String(s).replace(/[0-9]/g, (d) => map[d]);
}
function fmtSize(bytes) {
  if (!bytes || bytes <= 0) return '০ বাইট';
  const units = ['বাইট', 'KB', 'MB', 'GB', 'TB'];
  let v = bytes; let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i += 1; }
  const num = i === 0 ? String(Math.round(v)) : v.toFixed(v >= 100 ? 0 : 1);
  return bnDigits(num) + ' ' + units[i];
}
function fmtCount(n) { return bnDigits(Number(n || 0).toLocaleString('en-IN')); }
function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString('bn-BD', {
      day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit',
    });
  } catch { return iso; }
}

/* ---------- state ---------- */
const state = {
  view: 'personal',
  storage: null,       // { total, used, free, usedPercent }
  junk: null,
  junkSelected: new Set(),
  picked: [],
  pickedSelected: new Set(),
  pickMode: 'trash',
  personal: null,
  personalSelected: new Set(),
  personalMode: 'trash',
  restoreItems: null,
  updateResult: null,  // last check result
  updateLog: [],       // streamed progress lines
  updateBusy: false,
  updateMessage: '',
};

const VIEWS = [
  { id: 'personal', icon: 'database', label: 'সব ব্যক্তিগত ডেটা',
    title: 'সব ব্যক্তিগত ডেটা মোছা',
    subtitle: 'Linux Mint আর অ্যাপ থাকবে — শুধু তোমার ফাইল-ফোল্ডার মুছবে।' },
  { id: 'junk', icon: 'sparkles', label: 'হালকা পরিষ্কার',
    title: 'হালকা পরিষ্কার',
    subtitle: 'অপ্রয়োজনীয় অস্থায়ী ফাইল ও ক্যাশ পরিষ্কার করো। তোমার নিজের ফাইলে হাত পড়বে না।' },
  { id: 'partial', icon: 'folderOpen', label: 'আংশিক মুছে ফেলা',
    title: 'আংশিক মুছে ফেলা',
    subtitle: 'নিজে ফাইল বা ফোল্ডার বেছে মুছো। আগে তালিকা ও আকার দেখে নাও।' },
  { id: 'restore', icon: 'undo', label: 'ফেরত আনা',
    title: 'মুছে ফেলা জিনিস ফেরত আনা',
    subtitle: 'Trash-এ ফেলা জিনিস এখান থেকে আগের জায়গায় ফেরত আনো, বা স্থায়ীভাবে মুছে জায়গা খালি করো।' },
  { id: 'updates', icon: 'circleArrowUp', label: 'Mint আপডেট',
    title: 'Linux Mint আপডেট',
    subtitle: 'Mint-এর আপডেট এলে এই অ্যাপ থেকেই দেওয়া যাবে। পাসওয়ার্ড চাইলে সিস্টেমের নিজের জানালা আসবে — অ্যাপ পাসওয়ার্ড দেখে না।' },
  { id: 'guide', icon: 'hardDrive', label: 'পুরো ডিস্ক নির্দেশনা',
    title: 'পুরো ডিস্ক খালি করার নির্দেশনা',
    subtitle: 'কখনো Mint-সহ পুরো ডিস্ক খালি করতে হলে কী করতে হয়, ধাপে ধাপে। এখন দরকার না হলে এই পাতা লাগবে না।' },
  { id: 'log', icon: 'history', label: 'কাজের ইতিহাস',
    title: 'কাজের ইতিহাস',
    subtitle: 'কী মুছেছ, কখন মুছেছ — শুধু এই কম্পিউটারেই থাকে এই তালিকা।' },
];

/* ---------- storage card (free space, always visible) ---------- */
async function refreshStorage() {
  try {
    state.storage = await window.sohaj.getStorage();
  } catch {
    state.storage = null;
  }
  renderStorage();
}

function renderStorage() {
  const el = $('#storageCard');
  const s = state.storage;
  if (!s) {
    el.innerHTML = '<div class="storage-card"><div class="storage-main">' +
      '<div class="storage-icon">' + icon('hardDrive') + '</div>' +
      '<div><div class="storage-label">ল্যাপটপের জায়গা</div>' +
      '<div class="storage-free">জায়গার হিসাব পাওয়া যাচ্ছে না</div></div></div></div>';
    return;
  }
  const pct = Math.min(100, Math.max(0, s.usedPercent));
  const barClass = pct >= 95 ? 'bar-danger' : pct >= 85 ? 'bar-warn' : '';
  el.innerHTML =
    '<div class="storage-card">' +
      '<div class="storage-top">' +
        '<div class="storage-main">' +
          '<div class="storage-icon">' + icon('hardDrive') + '</div>' +
          '<div><div class="storage-label">ল্যাপটপের জায়গা</div>' +
          '<div class="storage-free">' + fmtSize(s.free) + ' <span>খালি আছে</span></div></div>' +
        '</div>' +
        '<button class="storage-refresh" id="storageRefreshBtn" aria-label="জায়গার হিসাব আবার দেখো" title="আবার দেখো">' +
          icon('refresh') + '</button>' +
      '</div>' +
      '<div class="storage-bar" role="img" aria-label="শতকরা ' + bnDigits(String(Math.round(pct))) + ' ভাগ ভরা">' +
        '<div class="storage-bar-fill ' + barClass + '" style="width:' + pct + '%"></div>' +
      '</div>' +
      '<div class="storage-stats">' +
        '<span>মোট জায়গা <strong>' + fmtSize(s.total) + '</strong></span>' +
        '<span>ভরা আছে <strong>' + fmtSize(s.used) + '</strong> (শতকরা ' +
          bnDigits(String(Math.round(pct))) + ' ভাগ)</span>' +
        '<span>খালি আছে <strong>' + fmtSize(s.free) + '</strong></span>' +
      '</div>' +
    '</div>';
  $('#storageRefreshBtn').onclick = refreshStorage;
}

/**
 * Honest "how much space will this free" line for a ticked selection.
 * Trash frees nothing until it is emptied; permanent frees at once.
 */
function freedEstimateHtml(total, mode) {
  const freeNow = state.storage ? state.storage.free : null;
  if (mode === 'trash') {
    return '<div class="estimate">' + icon('info') + '<div>' +
      'Trash-এ যাবে <strong>' + fmtSize(total) + '</strong>। জায়গা <strong>এখনই খালি হবে না</strong> — ' +
      'Trash খালি করলে বা “ফেরত আনা” পাতা থেকে স্থায়ীভাবে মুছলে তখন এই ' + fmtSize(total) + ' খালি হবে' +
      (freeNow != null
        ? ' (এখন খালি আছে ' + fmtSize(freeNow) + ', তখন হবে ' + fmtSize(freeNow + total) + ')'
        : '') +
      '। ভুল হলে “ফেরত আনা” পাতা থেকে ফেরতও আনা যাবে।</div></div>';
  }
  return '<div class="estimate">' + icon('info') + '<div>' +
    'স্থায়ীভাবে মুছলে <strong>সঙ্গে সঙ্গে ' + fmtSize(total) + ' খালি হবে</strong>' +
    (freeNow != null
      ? ' (এখন খালি আছে ' + fmtSize(freeNow) + ', মোছার পর হবে ' + fmtSize(freeNow + total) + ')'
      : '') +
    '। কিন্তু ফেরত আনা যাবে না।</div></div>';
}

/* ---------- modal ---------- */
/**
 * confirmModal({ title, bodyHtml, confirmLabel, danger, requireWord, checklist })
 * checklist: array of strings, all must be ticked.
 * Resolves true/false.
 */
function confirmModal(opts) {
  return new Promise((resolve) => {
    const backdrop = $('#modalBackdrop');
    $('#modalTitle').textContent = opts.title;
    let body = opts.bodyHtml || '';
    if (opts.checklist && opts.checklist.length) {
      body += '<h3 class="modal-sub">আগে এই তিনটি দেখে নাও</h3>';
      opts.checklist.forEach((item, i) => {
        body += '<label class="check-line"><input type="checkbox" class="modal-check" data-i="' + i + '">' +
          '<span>' + esc(item) + '</span></label>';
      });
    }
    if (opts.requireWord) {
      body += '<p class="modal-word-label">নিশ্চিত হতে নিচে <strong>মুছো</strong> লিখো:</p>' +
        '<input class="confirm-input" id="modalWord" type="text" autocomplete="off" placeholder="মুছো">';
    }
    $('#modalBody').innerHTML = body;
    $('#modalFoot').innerHTML =
      '<button class="btn btn-ghost" id="modalCancel">না, থাক</button>' +
      '<button class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" id="modalOk">' +
      icon(opts.danger ? 'trash' : 'check') + esc(opts.confirmLabel || 'হ্যাঁ, করো') + '</button>';
    backdrop.classList.remove('hidden');

    const okBtn = $('#modalOk');
    const wordInput = $('#modalWord');
    const checks = $$('.modal-check');
    function refresh() {
      let enabled = true;
      if (opts.requireWord && (!wordInput || wordInput.value.trim() !== 'মুছো')) enabled = false;
      if (checks.some((c) => !c.checked)) enabled = false;
      okBtn.disabled = !enabled;
    }
    if (wordInput) { wordInput.addEventListener('input', refresh); setTimeout(() => wordInput.focus(), 50); }
    checks.forEach((c) => c.addEventListener('change', refresh));
    refresh();

    function close(result) {
      backdrop.classList.add('hidden');
      $('#modalBody').innerHTML = '';
      $('#modalFoot').innerHTML = '';
      resolve(result);
    }
    okBtn.onclick = () => close(true);
    $('#modalCancel').onclick = () => close(false);
    $('#modalClose').onclick = () => close(false);
    backdrop.onclick = (e) => { if (e.target === backdrop) close(false); };
  });
}

/* ---------- shared pieces ---------- */
function reportHtml(report, mode) {
  if (!report) return '';
  if (report.error) {
    return '<div class="notice notice-danger">' + icon('alert') + '<div>' + esc(report.error) + '</div></div>';
  }
  const deletedCount = report.deleted.length;
  let html = '<div class="card result-card"><h2>' + icon('circleCheck') + ' কাজ শেষ</h2>';
  if (deletedCount > 0) {
    html += '<p class="result-ok">' + fmtCount(deletedCount) + 'টি জিনিস মোছা হয়েছে।</p>';
    if (mode === 'trash') {
      html += '<p>মোট ' + fmtSize(report.movedSize) + ' Trash-এ গেছে। ' +
        'জায়গা খালি হবে Trash খালি করলে বা “ফেরত আনা” পাতা থেকে স্থায়ীভাবে মুছলে। ' +
        'ভুল হলে ওই পাতা থেকেই ফেরত আনা যাবে।</p>';
    } else {
      html += '<p>মোট ' + fmtSize(report.freedSize) + ' জায়গা খালি হয়েছে।</p>';
    }
  } else {
    html += '<p>কিছুই মোছা হয়নি।</p>';
  }
  if (report.failed && report.failed.length) {
    html += '<p class="result-bad" style="margin-top:10px">' + fmtCount(report.failed.length) +
      'টি জিনিস মোছা যায়নি:</p><ul class="fail-list">';
    report.failed.slice(0, 30).forEach((f) => {
      html += '<li><span class="mono-path">' + esc(f.path) + '</span><br>' + esc(f.reason) + '</li>';
    });
    if (report.failed.length > 30) {
      html += '<li>আরও ' + fmtCount(report.failed.length - 30) + 'টি…</li>';
    }
    html += '</ul>';
  }
  html += '</div>';
  return html;
}

function modePickerHtml(name, current) {
  return '<div class="mode-picker">' +
    '<label class="mode-card' + (current === 'trash' ? ' selected' : '') + '">' +
      '<input type="radio" name="' + name + '" value="trash"' + (current === 'trash' ? ' checked' : '') + '>' +
      '<span class="mode-icon">' + icon('undo') + '</span>' +
      '<span><span class="mode-title">Trash-এ ফেলো</span>' +
      '<span class="mode-desc">নিরাপদ। ভুল হলে “ফেরত আনা” পাতা থেকে ফেরত আনা যাবে। ' +
      'জায়গা খালি হবে Trash খালি করলে।</span></span></label>' +
    '<label class="mode-card danger' + (current === 'permanent' ? ' selected' : '') + '">' +
      '<input type="radio" name="' + name + '" value="permanent"' + (current === 'permanent' ? ' checked' : '') + '>' +
      '<span class="mode-icon">' + icon('flame') + '</span>' +
      '<span><span class="mode-title">স্থায়ীভাবে মুছো</span>' +
      '<span class="mode-desc">সঙ্গে সঙ্গে জায়গা খালি হবে, কিন্তু ফেরত আনা যাবে না।</span></span></label>' +
    '</div>' +
    '<div class="notice notice-info">' + icon('info') +
    '<div>মনে রেখো: স্থায়ীভাবে মোছা মানে ফাইলের ওপরে লিখে একদম নষ্ট করে ফেলা নয়। ' +
    'SSD ডিস্কে পুরনো ডেটা কিছুদিন থেকে যেতে পারে। ল্যাপটপ অন্য কাউকে দেওয়ার আগে ' +
    '“পুরো ডিস্ক নির্দেশনা” পাতাটা পড়ে নাও।</div></div>';
}

function iconTile(iconName, extraClass) {
  return '<span class="icon-tile ' + (extraClass || '') + '">' + icon(iconName) + '</span>';
}

/* ---------- view switching ---------- */
function setView(id) {
  state.view = id;
  const v = VIEWS.find((x) => x.id === id);
  $('#viewTitle').textContent = v.title;
  $('#viewSubtitle').textContent = v.subtitle;
  $$('#nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === id));
  refreshStorage();
  ({ junk: renderJunk, partial: renderPartial, personal: renderPersonal,
     restore: renderRestore, updates: renderUpdates, guide: renderGuide,
     log: renderLog })[id]();
}

/* ----- হালকা পরিষ্কার ----- */
async function renderJunk() {
  const el = $('#view');
  el.innerHTML =
    '<div class="card"><h2>কী পরিষ্কার হবে?</h2>' +
    '<p>অস্থায়ী ফাইল, ক্যাশ আর Trash-এর ফেলে রাখা জিনিস। তোমার ছবি, নথি বা ডাউনলোডে হাত পড়বে না। ' +
    'প্রথমে খুঁজে দেখা হবে কতটা জায়গা খালি করা যায় — তুমি নিশ্চিত না করলে কিছুই মুছবে না।</p>' +
    '<div class="btn-row"><button class="btn btn-primary" id="junkScanBtn">' + icon('scanSearch') +
    (state.junk ? 'আবার খুঁজে দেখো' : 'খুঁজে দেখো কতটা খালি করা যায়') + '</button></div>' +
    '<div id="junkResult"></div></div>';

  $('#junkScanBtn').onclick = async () => {
    const btn = $('#junkScanBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> খোঁজা হচ্ছে…';
    state.junk = await window.sohaj.scanJunk();
    state.junkSelected = new Set(state.junk.filter((c) => c.size > 0).map((c) => c.id));
    renderJunk();
  };

  if (!state.junk) return;
  const box = $('#junkResult');
  const rows = state.junk.map((c) => {
    const checked = state.junkSelected.has(c.id) ? ' checked' : '';
    const disabled = c.size <= 0 ? ' disabled' : '';
    return '<tr><td><input type="checkbox" class="junk-check" data-id="' + c.id + '"' + checked + disabled + '></td>' +
      '<td><div class="row-with-icon">' + iconTile(c.icon || 'sparkles') +
      '<div><div class="row-name">' + esc(c.label) + '</div>' +
      '<div class="muted small">' + esc(c.description) + '</div>' +
      '<div class="mono-path">' + esc(c.dir) + '</div></div></div></td>' +
      '<td class="num">' + fmtCount(c.itemCount) + 'টি</td>' +
      '<td class="num"><strong>' + fmtSize(c.size) + '</strong></td></tr>';
  }).join('');
  const total = state.junk.filter((c) => state.junkSelected.has(c.id))
    .reduce((s, c) => s + c.size, 0);
  box.innerHTML =
    '<table><thead><tr><th></th><th>কী পরিষ্কার হবে</th><th class="num">জিনিস</th><th class="num">আকার</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>' +
    '<div class="total-bar"><span>বাছা জিনিস পরিষ্কার করলে খালি হবে</span><strong>' + fmtSize(total) + '</strong></div>' +
    freedEstimateHtml(total, 'permanent') +
    '<div class="btn-row"><button class="btn btn-primary" id="junkCleanBtn"' + (total > 0 ? '' : ' disabled') + '>' +
    icon('eraser') + 'বাছা জিনিস পরিষ্কার করো</button></div>' +
    '<div id="junkReport"></div>';

  $$('.junk-check', box).forEach((chk) => {
    chk.onchange = () => {
      if (chk.checked) state.junkSelected.add(chk.dataset.id);
      else state.junkSelected.delete(chk.dataset.id);
      renderJunk();
    };
  });
  const cleanBtn = $('#junkCleanBtn');
  if (cleanBtn) cleanBtn.onclick = async () => {
    const ok = await confirmModal({
      title: 'পরিষ্কার করবে তো?',
      bodyHtml: '<p>বাছা অস্থায়ী ফাইল ও ক্যাশ <strong>স্থায়ীভাবে</strong> মুছে যাবে। ' +
        'মোট খালি হবে প্রায় <strong>' + fmtSize(total) + '</strong>।</p>' +
        '<p style="margin-top:8px">তোমার নিজের ফাইল (ছবি, নথি, ডাউনলোড) মুছবে না। ' +
        'Trash বাছা থাকলে সেখানকার জিনিস আর ফেরত আনা যাবে না। ' +
        'যে ফাইল এখন কোনো অ্যাপ ব্যবহার করছে, সেটা বাদ যাবে।</p>',
      confirmLabel: 'হ্যাঁ, পরিষ্কার করো',
    });
    if (!ok) return;
    cleanBtn.disabled = true;
    cleanBtn.innerHTML = '<span class="spinner"></span> পরিষ্কার হচ্ছে…';
    const report = await window.sohaj.cleanJunk(Array.from(state.junkSelected));
    state.junk = await window.sohaj.scanJunk();
    state.junkSelected = new Set(state.junk.filter((c) => c.size > 0).map((c) => c.id));
    await refreshStorage();
    renderJunk();
    $('#junkReport').innerHTML = reportHtml(report, 'permanent');
  };
}

/* ----- আংশিক মুছে ফেলা ----- */
function renderPartial() {
  const el = $('#view');
  let listHtml;
  if (!state.picked.length) {
    listHtml = '<div class="empty">' + icon('folderOpen') +
      '<div class="empty-title">এখনো কিছু বাছা হয়নি</div>' +
      '<p>ওপরের বোতাম দিয়ে ফাইল বা ফোল্ডার বাছো। বাছলেই এখানে নাম, জিনিসের সংখ্যা আর আকার দেখাবে।</p></div>';
  } else {
    const rows = state.picked.map((p) => {
      const blocked = !!p.protectedReason;
      const checked = state.pickedSelected.has(p.id) && !blocked ? ' checked' : '';
      return '<tr><td><input type="checkbox" class="pick-check" data-id="' + p.id + '"' + checked +
        (blocked ? ' disabled' : '') + '></td>' +
        '<td><div class="row-with-icon">' + iconTile(p.isDirectory ? 'folder' : 'file') +
        '<div><div class="row-name">' + esc(p.name) + (p.isDirectory ? ' (ফোল্ডার)' : '') + '</div>' +
        '<div class="mono-path">' + esc(p.path) + '</div>' +
        (blocked ? '<div class="result-bad small">' + esc(p.protectedReason) + '</div>' : '') +
        '</div></div></td>' +
        '<td class="num">' + fmtCount(p.itemCount) + 'টি</td>' +
        '<td class="num"><strong>' + fmtSize(p.size) + '</strong></td>' +
        '<td><button class="icon-btn pick-remove" data-id="' + p.id + '" aria-label="তালিকা থেকে বাদ দাও">' +
        icon('x') + '</button></td></tr>';
    }).join('');
    const total = state.picked.filter((p) => state.pickedSelected.has(p.id) && !p.protectedReason)
      .reduce((s, p) => s + p.size, 0);
    listHtml =
      '<table><thead><tr><th></th><th>বাছা জিনিস</th><th class="num">জিনিস</th><th class="num">আকার</th><th></th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>' +
      '<h3>কীভাবে মুছবে?</h3>' + modePickerHtml('pickMode', state.pickMode) +
      '<div class="total-bar"><span>বাছা জিনিসের মোট আকার</span><strong>' + fmtSize(total) + '</strong></div>' +
      freedEstimateHtml(total, state.pickMode) +
      '<div class="btn-row"><button class="btn ' + (state.pickMode === 'permanent' ? 'btn-danger' : 'btn-primary') +
      '" id="pickDeleteBtn"' + (state.pickedSelected.size ? '' : ' disabled') + '>' +
      icon('trash') + 'বাছা জিনিস মুছো</button></div>';
  }
  el.innerHTML =
    '<div class="card"><h2>ফাইল বা ফোল্ডার বাছো</h2>' +
    '<p>যা বাছবে, শুধু সেটাই মুছবে। সিস্টেমের ফোল্ডার বাছলে অ্যাপ নিজে আটকে দেবে।</p>' +
    '<div class="btn-row">' +
    '<button class="btn btn-primary" id="pickFilesBtn">' + icon('file') + 'ফাইল বাছো</button>' +
    '<button class="btn btn-ghost" id="pickFoldersBtn">' + icon('folder') + 'ফোল্ডার বাছো</button>' +
    '</div>' + listHtml + '<div id="pickReport"></div></div>';

  async function doPick(kind) {
    const items = await window.sohaj.pickItems(kind);
    for (const item of items) {
      if (!state.picked.some((p) => p.path === item.path)) {
        state.picked.push(item);
        if (!item.protectedReason) state.pickedSelected.add(item.id);
      }
    }
    renderPartial();
  }
  $('#pickFilesBtn').onclick = () => doPick('files');
  $('#pickFoldersBtn').onclick = () => doPick('folders');
  $$('.pick-check', el).forEach((chk) => {
    chk.onchange = () => {
      if (chk.checked) state.pickedSelected.add(chk.dataset.id);
      else state.pickedSelected.delete(chk.dataset.id);
      renderPartial();
    };
  });
  $$('.pick-remove', el).forEach((btn) => {
    btn.onclick = () => {
      state.picked = state.picked.filter((p) => p.id !== btn.dataset.id);
      state.pickedSelected.delete(btn.dataset.id);
      renderPartial();
    };
  });
  $$('input[name="pickMode"]', el).forEach((radio) => {
    radio.onchange = () => { state.pickMode = radio.value; renderPartial(); };
  });
  const delBtn = $('#pickDeleteBtn');
  if (delBtn) delBtn.onclick = async () => {
    const ids = Array.from(state.pickedSelected);
    const chosen = state.picked.filter((p) => ids.includes(p.id));
    const total = chosen.reduce((s, p) => s + p.size, 0);
    const names = chosen.slice(0, 8).map((p) => '<li>' + esc(p.name) + ' — ' + fmtSize(p.size) + '</li>').join('');
    const more = chosen.length > 8 ? '<li>আরও ' + fmtCount(chosen.length - 8) + 'টি…</li>' : '';
    const permanent = state.pickMode === 'permanent';
    const ok = await confirmModal({
      title: permanent ? 'স্থায়ীভাবে মুছবে তো?' : 'Trash-এ ফেলবে তো?',
      bodyHtml: '<p>মোট <strong>' + fmtCount(chosen.length) + 'টি</strong> জিনিস (' + fmtSize(total) + '):</p>' +
        '<ul class="plain">' + names + more + '</ul>' +
        (permanent
          ? '<div class="notice notice-danger">' + icon('alert') +
            '<div>স্থায়ীভাবে মুছলে <strong>ফেরত আনা যাবে না</strong>। দরকারি কিছু থাকলে আগে অন্য জায়গায় কপি করে রাখো।</div></div>'
          : '<p style="margin-top:10px">“ফেরত আনা” পাতা থেকে পরে ফেরত আনা যাবে।</p>'),
      confirmLabel: permanent ? 'হ্যাঁ, স্থায়ীভাবে মুছো' : 'হ্যাঁ, Trash-এ ফেলো',
      danger: permanent,
      requireWord: permanent,
    });
    if (!ok) return;
    delBtn.disabled = true;
    delBtn.innerHTML = '<span class="spinner"></span> মোছা হচ্ছে…';
    const report = await window.sohaj.deletePicked({
      ids, mode: state.pickMode, confirmWord: permanent ? 'মুছো' : '',
    });
    if (!report.error) {
      const gone = new Set(report.deleted.map((d) => d.path));
      state.picked = state.picked.filter((p) => !gone.has(p.path));
      state.pickedSelected = new Set(
        Array.from(state.pickedSelected).filter((id) => state.picked.some((p) => p.id === id)));
    }
    await refreshStorage();
    renderPartial();
    $('#pickReport').innerHTML = reportHtml(report, state.pickMode);
  };
}

/* ----- সব ব্যক্তিগত ডেটা (প্রধান পাতা) ----- */
async function renderPersonal() {
  const el = $('#view');
  if (!state.personal) {
    el.innerHTML = '<div class="card"><p><span class="spinner"></span> ফোল্ডারগুলো খুঁজে দেখা হচ্ছে…</p></div>';
    state.personal = await window.sohaj.scanPersonal();
    if (state.view !== 'personal') return;
  }
  const data = state.personal;
  const permanent = state.personalMode === 'permanent';

  const folderRows = data.folders.map((f) => {
    const checked = state.personalSelected.has(f.id) ? ' checked' : '';
    const disabled = f.childCount <= 0 ? ' disabled' : '';
    const emptyNote = f.childCount <= 0 ? ' <span class="badge badge-soft">খালি</span>' : '';
    return '<tr><td><input type="checkbox" class="personal-check" data-id="' + f.id + '"' + checked + disabled + '></td>' +
      '<td><div class="row-with-icon">' + iconTile(f.icon || 'folder') +
      '<div><div class="row-name">' + esc(f.label) + emptyNote + '</div>' +
      '<div class="mono-path">' + esc(f.dir) + '</div></div></div></td>' +
      '<td class="num">' + fmtCount(f.itemCount) + 'টি</td>' +
      '<td class="num"><strong>' + fmtSize(f.size) + '</strong></td></tr>';
  }).join('');

  const chosenFolders = data.folders.filter((f) => state.personalSelected.has(f.id));
  const total = chosenFolders.reduce((s, f) => s + f.size, 0);
  const anythingChosen = chosenFolders.length > 0;

  el.innerHTML =
    '<div class="card"><h2>Linux Mint থাকবে, শুধু তোমার ডেটা মুছবে</h2>' +
    '<p>এই পাতা দিয়ে তোমার ব্যক্তিগত ডেটা পরিষ্কার হবে। <strong>Linux Mint আর বসানো অ্যাপগুলো ' +
    'থেকে যাবে</strong>, ল্যাপটপ আগের মতোই চালু হবে। যে ফোল্ডার খালি করতে চাও, টিক দাও। ' +
    'টিক না দিলে সেটা মুছবে না। ব্রাউজারের ইতিহাস বা সংরক্ষিত পাসওয়ার্ড মোছা হবে না।</p>' +
    '<div class="btn-row"><button class="btn btn-ghost" id="personalRescanBtn">' + icon('refresh') +
    'আবার খুঁজে দেখো</button></div></div>' +

    '<div class="card"><h2>১. আমার ফাইল ও ফোল্ডার</h2>' +
    '<p class="muted">টিক দেওয়া ফোল্ডারের ভেতরের সবকিছু মুছবে, ফোল্ডার নিজে থেকে যাবে।</p>' +
    '<table><thead><tr><th></th><th>ফোল্ডার</th><th class="num">জিনিস</th><th class="num">আকার</th></tr></thead>' +
    '<tbody>' + folderRows + '</tbody></table></div>' +

    '<div class="card"><h2>২. কীভাবে মুছবে?</h2>' +
    '<p class="muted">Trash ও ক্যাশ পরিষ্কার করতে চাইলে আলাদা “হালকা পরিষ্কার” পাতা ব্যবহার করো। ব্রাউজারের ইতিহাস বা পাসওয়ার্ড এই অ্যাপ মোছে না।</p>' +
    modePickerHtml('personalMode', state.personalMode) +
    '<div class="total-bar"><span>টিক দেওয়া ফোল্ডারের মোট আকার</span><strong>' + fmtSize(total) + '</strong></div>' +
    freedEstimateHtml(total, state.personalMode) +
    '<div class="btn-row"><button class="btn ' + (permanent ? 'btn-danger' : 'btn-primary') +
    '" id="personalDeleteBtn"' + (anythingChosen ? '' : ' disabled') + '>' + icon('trash') +
    'টিক দেওয়া ডেটা মুছো</button></div>' +
    '<div id="personalReport"></div></div>';

  $$('.personal-check', el).forEach((chk) => {
    chk.onchange = () => {
      if (chk.checked) state.personalSelected.add(chk.dataset.id);
      else state.personalSelected.delete(chk.dataset.id);
      renderPersonal();
    };
  });
  $$('input[name="personalMode"]', el).forEach((radio) => {
    radio.onchange = () => { state.personalMode = radio.value; renderPersonal(); };
  });
  $('#personalRescanBtn').onclick = async () => {
    state.personal = null;
    state.personalSelected.clear();
    renderPersonal();
  };
  const delBtn = $('#personalDeleteBtn');
  delBtn.onclick = async () => {
    const lines = chosenFolders.map((f) =>
      '<li>' + esc(f.label) + ' — ' + fmtCount(f.itemCount) + 'টি জিনিস, ' + fmtSize(f.size) + '</li>');
    const ok = await confirmModal({
      title: permanent ? 'স্থায়ীভাবে মুছবে তো?' : 'Trash-এ ফেলবে তো?',
      bodyHtml: '<p>এই ফোল্ডারগুলোর ভেতরের সবকিছু মুছবে (মোট ' + fmtSize(total) + '):</p>' +
        '<ul class="plain">' + lines.join('') + '</ul>' +
        '<p style="margin-top:10px">Linux Mint আর বসানো অ্যাপ থেকে যাবে।</p>' +
        (permanent
          ? '<div class="notice notice-danger">' + icon('alert') +
            '<div>স্থায়ীভাবে মোছা অংশ <strong>কিছুতেই ফেরত আনা যাবে না</strong>। ' +
            'আগে দরকারি জিনিস অন্য জায়গায় কপি (ব্যাকআপ) করে রাখো।</div></div>'
          : '<p style="margin-top:10px">“ফেরত আনা” পাতা থেকে পরে ফেরত আনা যাবে।</p>'),
      confirmLabel: permanent ? 'হ্যাঁ, মুছো' : 'হ্যাঁ, Trash-এ ফেলো',
      danger: permanent,
      requireWord: permanent,
      checklist: permanent ? [
        'দরকারি ছবি ও নথি অন্য জায়গায় (পেনড্রাইভ, অন্য ডিস্ক বা ক্লাউডে) কপি করা হয়েছে — অথবা দরকার নেই।',
        'ব্রাউজারের পাসওয়ার্ড ও বুকমার্ক দরকার হলে সংরক্ষণ করা হয়েছে — অথবা দরকার নেই।',
        'গুরুত্বপূর্ণ ফাইল (কাজের ফাইল, সার্টিফিকেট, দরকারি কাগজের ছবি) আলাদা করে রাখা হয়েছে — অথবা দরকার নেই।',
      ] : null,
    });
    if (!ok) return;
    delBtn.disabled = true;
    delBtn.innerHTML = '<span class="spinner"></span> মোছা হচ্ছে…';
    const report = await window.sohaj.deletePersonal({
      folderIds: chosenFolders.map((f) => f.id),
      mode: state.personalMode,
      confirmWord: permanent ? 'মুছো' : '',
      backupConfirmed: permanent ? true : false,
    });
    state.personal = await window.sohaj.scanPersonal();
    state.personalSelected.clear();
    await refreshStorage();
    renderPersonal();
    $('#personalReport').innerHTML = reportHtml(report, state.personalMode);
  };
}

/* ----- ফেরত আনা (restore from Trash) ----- */
async function renderRestore(messageHtml) {
  const el = $('#view');
  if (!state.restoreItems) {
    el.innerHTML = '<div class="card"><p><span class="spinner"></span> Trash-এর তালিকা আনা হচ্ছে…</p></div>';
  }
  state.restoreItems = await window.sohaj.listRestore();
  if (state.view !== 'restore') return;

  const items = state.restoreItems;
  const available = items.filter((i) => i.available);
  const unavailable = items.filter((i) => !i.available);
  const totalSize = available.reduce((s, i) => s + (i.size || 0), 0);

  let html = '';
  if (messageHtml) html += messageHtml;

  if (!items.length) {
    html += '<div class="card"><div class="empty">' + icon('undo') +
      '<div class="empty-title">ফেরত আনার মতো কিছু নেই</div>' +
      '<p>এই অ্যাপ দিয়ে Trash-এ ফেলা জিনিস এখানে দেখাবে। ভুল করে কিছু মুছে ফেললে এখান থেকে আগের জায়গায় ফেরত আনতে পারবে।</p>' +
      '</div></div>';
    el.innerHTML = html;
    return;
  }

  html += '<div class="card"><h2>Trash-এ যা আছে</h2>' +
    '<p>এই অ্যাপ দিয়ে Trash-এ ফেলা <strong>' + fmtCount(available.length) + 'টি</strong> জিনিস এখনো Trash-এ আছে, ' +
    'মোট <strong>' + fmtSize(totalSize) + '</strong>। ফেরত আনলে আগের জায়গায় চলে যাবে। ' +
    'স্থায়ীভাবে মুছলে ওই জায়গাটা খালি হবে, কিন্তু আর ফেরত আনা যাবে না।</p>' +
    '<div class="btn-row">' +
    '<button class="btn btn-primary" id="restoreAllBtn"' + (available.length ? '' : ' disabled') + '>' +
      icon('rotateCcw') + 'সব ফেরত আনো</button>' +
    '<button class="btn btn-danger" id="permanentAllBtn"' + (available.length ? '' : ' disabled') + '>' +
      icon('flame') + 'সব স্থায়ীভাবে মুছো</button>' +
    (unavailable.length
      ? '<button class="btn btn-ghost" id="clearUnavailableBtn">' + icon('x') +
        'যেগুলো আর নেই, তালিকা থেকে সরাও</button>'
      : '') +
    '</div><div id="restoreReport"></div></div>';

  const rows = items.map((item) => {
    const badge = item.available
      ? ''
      : ' <span class="badge badge-danger">আর ফেরত আনা যাবে না</span>';
    const actions = item.available
      ? '<div class="row-actions">' +
        '<button class="btn btn-primary btn-small restore-btn" data-id="' + item.id + '">' +
          icon('undo') + 'ফেরত আনো</button>' +
        '<button class="btn btn-danger-ghost btn-small permanent-btn" data-id="' + item.id + '">' +
          icon('flame') + 'স্থায়ীভাবে মুছো</button></div>'
      : '<div class="row-actions">' +
        '<button class="btn btn-ghost btn-small forget-btn" data-id="' + item.id + '">' +
          icon('x') + 'তালিকা থেকে সরাও</button></div>';
    return '<tr><td><div class="row-with-icon">' +
      iconTile(item.isDirectory ? 'folder' : 'file', item.available ? '' : 'tile-muted') +
      '<div><div class="row-name">' + esc(item.name) + badge + '</div>' +
      '<div class="muted small">আগের জায়গা: <span class="mono-path">' + esc(item.originalPath) + '</span></div>' +
      '<div class="muted small">মোছা হয়েছে ' + esc(fmtDate(item.deletedAt)) +
      (item.action ? ' · ' + esc(item.action) : '') + '</div>' +
      (item.available ? '' : '<div class="muted small">Trash থেকে আগেই খালি করা হয়েছে, তাই এটি আর ফেরত আনা যাবে না।</div>') +
      '</div></div></td>' +
      '<td class="num"><strong>' + fmtSize(item.size) + '</strong></td>' +
      '<td class="num">' + actions + '</td></tr>';
  }).join('');

  html += '<div class="card"><table><thead><tr><th>জিনিস</th><th class="num">আকার</th><th class="num">কাজ</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>' +
    '<div class="total-bar"><span>ফেরত আনা যায় এমন জিনিসের মোট আকার</span><strong>' +
    fmtSize(totalSize) + '</strong></div></div>';

  el.innerHTML = html;

  function showMessage(htmlMsg) {
    renderRestore(htmlMsg);
  }
  function errorHtml(msg) {
    return '<div class="notice notice-danger">' + icon('alert') + '<div>' + esc(msg) + '</div></div>';
  }
  function okHtml(msg) {
    return '<div class="notice notice-ok">' + icon('circleCheck') + '<div>' + msg + '</div></div>';
  }

  $$('.restore-btn', el).forEach((btn) => {
    btn.onclick = async () => {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> ফেরত আনা হচ্ছে…';
      const res = await window.sohaj.restoreItem(btn.dataset.id);
      await refreshStorage();
      if (res.error) {
        showMessage(errorHtml(res.error));
      } else {
        showMessage(okHtml('<strong>' + esc(res.name) + '</strong> ফেরত আনা হয়েছে: ' +
          '<span class="mono-path">' + esc(res.restoredPath) + '</span>' +
          (res.renamed
            ? '<br>আগের জায়গায় একই নামের জিনিস ছিল, তাই নামের পাশে “(ফেরত আনা)” যোগ করে রাখা হয়েছে। কিছুই ওপরে লেখা হয়নি।'
            : '')));
      }
    };
  });

  $$('.permanent-btn', el).forEach((btn) => {
    btn.onclick = async () => {
      const item = items.find((i) => i.id === btn.dataset.id);
      const ok = await confirmModal({
        title: 'স্থায়ীভাবে মুছবে তো?',
        bodyHtml: '<p><strong>' + esc(item.name) + '</strong> (' + fmtSize(item.size) +
          ') Trash থেকে স্থায়ীভাবে মুছে যাবে।</p>' +
          '<div class="notice notice-danger">' + icon('alert') +
          '<div>এরপর এটি <strong>কিছুতেই ফেরত আনা যাবে না</strong>। ' +
          fmtSize(item.size) + ' জায়গা খালি হবে।</div></div>',
        confirmLabel: 'হ্যাঁ, স্থায়ীভাবে মুছো',
        danger: true,
      });
      if (!ok) return;
      const res = await window.sohaj.permanentDeleteTrashed(btn.dataset.id);
      await refreshStorage();
      if (res.error) showMessage(errorHtml(res.error));
      else showMessage(okHtml('<strong>' + esc(res.name) + '</strong> স্থায়ীভাবে মোছা হয়েছে। ' +
        fmtSize(res.freedSize) + ' জায়গা খালি হয়েছে।'));
    };
  });

  $$('.forget-btn', el).forEach((btn) => {
    btn.onclick = async () => {
      await window.sohaj.forgetTrashed(btn.dataset.id);
      renderRestore();
    };
  });

  const restoreAllBtn = $('#restoreAllBtn');
  if (restoreAllBtn) restoreAllBtn.onclick = async () => {
    const ok = await confirmModal({
      title: 'সব ফেরত আনবে তো?',
      bodyHtml: '<p>Trash-এর <strong>' + fmtCount(available.length) + 'টি</strong> জিনিস (' +
        fmtSize(totalSize) + ') আগের জায়গায় ফেরত যাবে।</p>' +
        '<p style="margin-top:8px">কোথাও একই নামের জিনিস থাকলে নামের পাশে “(ফেরত আনা)” যোগ হবে — কিছুই ওপরে লেখা হবে না।</p>',
      confirmLabel: 'হ্যাঁ, সব ফেরত আনো',
    });
    if (!ok) return;
    restoreAllBtn.disabled = true;
    restoreAllBtn.innerHTML = '<span class="spinner"></span> ফেরত আনা হচ্ছে…';
    const res = await window.sohaj.restoreAll();
    await refreshStorage();
    let msg = okHtml('<strong>' + fmtCount(res.restored.length) + 'টি</strong> জিনিস ফেরত আনা হয়েছে।');
    if (res.failed.length) {
      msg += errorHtml(fmtCount(res.failed.length) + 'টি ফেরত আনা যায়নি: ' +
        res.failed.map((f) => f.name).join(', '));
    }
    showMessage(msg);
  };

  const permanentAllBtn = $('#permanentAllBtn');
  if (permanentAllBtn) permanentAllBtn.onclick = async () => {
    const ok = await confirmModal({
      title: 'Trash-এর সব স্থায়ীভাবে মুছবে তো?',
      bodyHtml: '<p>Trash-এর <strong>' + fmtCount(available.length) + 'টি</strong> জিনিস (' +
        fmtSize(totalSize) + ') স্থায়ীভাবে মুছে যাবে।</p>' +
        '<div class="notice notice-danger">' + icon('alert') +
        '<div>এরপর এগুলো <strong>কিছুতেই ফেরত আনা যাবে না</strong>। ' +
        fmtSize(totalSize) + ' জায়গা খালি হবে।</div></div>',
      confirmLabel: 'হ্যাঁ, সব স্থায়ীভাবে মুছো',
      danger: true,
      requireWord: true,
    });
    if (!ok) return;
    const res = await window.sohaj.permanentDeleteAllTrashed({ confirmWord: 'মুছো' });
    await refreshStorage();
    if (res.error) showMessage(errorHtml(res.error));
    else showMessage(okHtml('<strong>' + fmtCount(res.deletedCount) + 'টি</strong> জিনিস স্থায়ীভাবে মোছা হয়েছে। ' +
      fmtSize(res.freedSize) + ' জায়গা খালি হয়েছে।'));
  };

  const clearBtn = $('#clearUnavailableBtn');
  if (clearBtn) clearBtn.onclick = async () => {
    await window.sohaj.clearUnavailableTrashed();
    renderRestore();
  };
}

/* ----- Mint আপডেট (system updates) ----- */
function updateTypeBadge(type) {
  if (type === 'security') return '<span class="badge badge-danger">নিরাপত্তা</span>';
  if (type === 'kernel') return '<span class="badge badge-amber">কার্নেল</span>';
  return '<span class="badge badge-soft">সফটওয়্যার</span>';
}

function rebootNoticeHtml(reboot) {
  if (!reboot || !reboot.required) return '';
  return '<div class="notice notice-amber">' + icon('alert') +
    '<div><strong>ল্যাপটপ রিস্টার্ট করা দরকার।</strong> আপডেটের পর কিছু জিনিস রিস্টার্ট না করলে চালু হবে না। ' +
    'কাজের ফাইল সেভ করে তারপর রিস্টার্ট করো।' +
    '<div class="btn-row"><button class="btn btn-primary btn-small" id="restartBtn">' +
    icon('refresh') + 'এখনই রিস্টার্ট করো</button></div></div></div>';
}

function wireRestartButton() {
  const btn = $('#restartBtn');
  if (!btn) return;
  btn.onclick = async () => {
    const ok = await confirmModal({
      title: 'ল্যাপটপ রিস্টার্ট করবে তো?',
      bodyHtml: '<p>খোলা কাজ সেভ করা আছে তো? রিস্টার্ট হলে সব অ্যাপ বন্ধ হয়ে ল্যাপটপ আবার চালু হবে।</p>',
      confirmLabel: 'হ্যাঁ, রিস্টার্ট করো',
    });
    if (!ok) return;
    const res = await window.sohaj.restartLaptop();
    if (!res.ok) {
      state.updateMessage = '<div class="notice notice-danger">' + icon('alert') +
        '<div>এখান থেকে রিস্টার্ট করা গেল না। মেনু থেকে নিজে রিস্টার্ট করে নাও।</div></div>';
      renderUpdates();
    }
  };
}

function renderUpdates() {
  const el = $('#view');
  const r = state.updateResult;
  let resultHtml = '';

  if (state.updateMessage) resultHtml += state.updateMessage;

  if (r) {
    if (r.refreshError) {
      resultHtml += '<div class="notice notice-amber">' + icon('alert') +
        '<div>নতুন তালিকা আনা যায়নি: ' + esc(r.refreshError.message) +
        '<br>নিচের তালিকাটা আগের জানা তালিকা থেকে দেখানো হচ্ছে।</div></div>';
    }
    if (!r.ok && r.error) {
      resultHtml += '<div class="notice notice-danger">' + icon('alert') +
        '<div>' + esc(r.error.message) + '</div></div>';
    } else if (r.count === 0) {
      resultHtml += '<div class="card result-card"><h2>' + icon('circleCheck') +
        ' সব আপডেট হয়ে আছে</h2>' +
        '<p>এখন কোনো নতুন আপডেট নেই। শেষ দেখা হয়েছে ' + esc(fmtDate(r.checkedAt)) + '।</p></div>';
    } else {
      const rows = r.updates.map((u) =>
        '<tr><td><div class="row-name">' + esc(u.name) + '</div></td>' +
        '<td>' + updateTypeBadge(u.type) + '</td>' +
        '<td class="num">' + (u.currentVersion
          ? esc(u.currentVersion) + ' → <strong>' + esc(u.newVersion) + '</strong>'
          : '<strong>' + esc(u.newVersion) + '</strong>') + '</td></tr>').join('');
      resultHtml += '<div class="card"><h2>' + fmtCount(r.count) + 'টি আপডেট আছে</h2>' +
        '<p class="muted">শেষ দেখা হয়েছে ' + esc(fmtDate(r.checkedAt)) +
        (r.downloadSize ? ' · ডাউনলোড হবে প্রায় <strong>' + fmtSize(r.downloadSize) + '</strong>' : '') +
        '।</p>' +
        '<div class="update-list"><table><thead><tr><th>সফটওয়্যার</th><th>ধরন</th>' +
        '<th class="num">সংস্করণ</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        (r.heldBack && r.heldBack.length
          ? '<div class="notice notice-info">' + icon('info') +
            '<div>' + fmtCount(r.heldBack.length) + 'টি জিনিস এখন আটকে রাখা হয়েছে (' +
            esc(r.heldBack.slice(0, 8).join(', ')) + (r.heldBack.length > 8 ? '…' : '') +
            ')। এগুলো জোর করে বসানো হবে না — Mint নিজে ঠিক সময়ে দেবে।</div></div>'
          : '') +
        '<div class="btn-row"><button class="btn btn-primary" id="installUpdatesBtn"' +
        (state.updateBusy ? ' disabled' : '') + '>' + icon('circleArrowUp') +
        'সব আপডেট দাও</button></div></div>';
    }
    resultHtml += rebootNoticeHtml(r.reboot);
  }

  const logHtml = state.updateLog.length
    ? '<div class="card"><h2>কাজের লগ</h2><pre class="update-log" id="updateLog">' +
      esc(state.updateLog.join('\n')) + '</pre></div>'
    : '';

  el.innerHTML =
    '<div class="card"><h2>Mint-এর আপডেট এই অ্যাপ থেকেই দাও</h2>' +
    '<p>আপডেট আছে কিনা দেখতে নিচের বোতাম চাপো। আপডেট দিতে <strong>ইন্টারনেট লাগবে</strong>, ' +
    'আর সিস্টেমের নিজের পাসওয়ার্ডের জানালা আসবে — <strong>অ্যাপ তোমার পাসওয়ার্ড দেখে না, রাখেও না</strong>। ' +
    'Mint-এর নিজের নিয়ম মেনেই আপডেট হবে; যেগুলো Mint আটকে রেখেছে সেগুলো জোর করে বসানো হবে না।</p>' +
    '<div class="btn-row">' +
    '<button class="btn btn-primary" id="checkUpdatesBtn"' + (state.updateBusy ? ' disabled' : '') + '>' +
      icon('scanSearch') + 'আপডেট আছে কিনা দেখো</button>' +
    '<button class="btn btn-ghost" id="refreshCheckBtn"' + (state.updateBusy ? ' disabled' : '') + '>' +
      icon('refresh') + 'নতুন তালিকা এনে দেখো</button>' +
    '</div>' +
    '<p class="muted small" style="margin-top:10px">“নতুন তালিকা এনে দেখো” চাপলে পাসওয়ার্ডের জানালা আসতে পারে, ' +
    'কারণ তালিকা হালনাগাদ করতে সিস্টেমের অনুমতি লাগে।</p></div>' +
    resultHtml + logHtml;

  const logEl = $('#updateLog');
  if (logEl) logEl.scrollTop = logEl.scrollHeight;
  wireRestartButton();

  async function doCheck(refresh) {
    state.updateBusy = true;
    state.updateMessage = '';
    state.updateLog = [refresh ? 'নতুন তালিকা আনা হচ্ছে…' : 'আপডেট খোঁজা হচ্ছে…'];
    renderUpdates();
    try {
      state.updateResult = await window.sohaj.checkUpdates({ refresh });
    } catch (e) {
      state.updateMessage = '<div class="notice notice-danger">' + icon('alert') +
        '<div>আপডেট দেখা গেল না। আবার চেষ্টা করো।</div></div>';
    }
    state.updateBusy = false;
    renderUpdates();
  }
  $('#checkUpdatesBtn').onclick = () => doCheck(false);
  $('#refreshCheckBtn').onclick = () => doCheck(true);

  const installBtn = $('#installUpdatesBtn');
  if (installBtn) installBtn.onclick = async () => {
    const ok = await confirmModal({
      title: 'সব আপডেট দেবে তো?',
      bodyHtml: '<p><strong>' + fmtCount(r.count) + 'টি</strong> আপডেট বসবে' +
        (r.downloadSize ? ', ডাউনলোড হবে প্রায় <strong>' + fmtSize(r.downloadSize) + '</strong>' : '') +
        '। সিস্টেমের পাসওয়ার্ডের জানালা আসবে — পাসওয়ার্ডটা সেখানেই দেবে, অ্যাপ দেখবে না।</p>' +
        '<p style="margin-top:8px">ভালো হয় আগে Timeshift দিয়ে সিস্টেমের একটা স্ন্যাপশট নিয়ে রাখলে — ' +
        'কিছু উল্টাপাল্টা হলে আগের অবস্থায় ফেরত যাওয়া যায়।</p>',
      confirmLabel: 'হ্যাঁ, আপডেট দাও',
      checklist: [
        'ইন্টারনেট চালু আছে।',
        'চার্জার লাগানো আছে।',
        'আপডেট শেষ না হওয়া পর্যন্ত এই অ্যাপ আর ল্যাপটপ বন্ধ করব না।',
      ],
    });
    if (!ok) return;
    state.updateBusy = true;
    state.updateMessage = '';
    state.updateLog = ['আপডেট শুরু হচ্ছে…'];
    renderUpdates();
    let result;
    try {
      result = await window.sohaj.installUpdates();
    } catch (e) {
      result = { ok: false, error: { message: 'আপডেট দেওয়া গেল না। নিচের লগ দেখো।' } };
    }
    state.updateBusy = false;
    if (result.ok) {
      state.updateMessage = '<div class="notice notice-ok">' + icon('circleCheck') +
        '<div><strong>আপডেট হয়ে গেছে।</strong>' +
        (result.heldBack && result.heldBack.length
          ? ' ' + fmtCount(result.heldBack.length) + 'টি জিনিস Mint আটকে রেখেছে, সেগুলো পরে আসবে।'
          : '') +
        '</div></div>';
      // Refresh the list so the page shows the new state.
      try {
        state.updateResult = await window.sohaj.checkUpdates({ refresh: false });
      } catch { /* keep the success message */ }
    } else {
      state.updateMessage = '<div class="notice notice-danger">' + icon('alert') +
        '<div>' + esc(result.error ? result.error.message : 'আপডেট দেওয়া গেল না।') + '</div></div>';
      if (result.reboot && state.updateResult) state.updateResult.reboot = result.reboot;
    }
    await refreshStorage();
    renderUpdates();
  };
}

/* ----- পুরো ডিস্ক নির্দেশনা ----- */
function renderGuide() {
  $('#view').innerHTML =
    '<div class="card">' +
    '<h2>আগে সত্যি কথাটা জেনে নাও</h2>' +
    '<p>Linux Mint <strong>চলা অবস্থায়</strong> কোনো অ্যাপ সেই ডিস্কটাকেই পুরোপুরি খালি করতে পারে না — ' +
    'কারণ অ্যাপটা নিজেই ওই ডিস্ক থেকে চলছে। তাই সহজ ক্লিয়ারে পুরো ডিস্ক মোছার কোনো বোতাম নেই, থাকলেও সেটা ভুয়া হতো।</p>' +
    '<p>পুরো ডিস্ক খালি করার আসল নিয়ম হলো: <strong>বুটেবল USB (পেনড্রাইভ) দিয়ে ল্যাপটপ চালু করে</strong>, ' +
    'সেখান থেকে ভেতরের ডিস্ক খালি করা। নিচে পুরো নিয়মটা ধাপে ধাপে দেওয়া হলো।</p>' +
    '<div class="notice notice-amber">' + icon('alert') +
    '<div><strong>সবচেয়ে সহজ পথ:</strong> ল্যাপটপটা যদি নিজের কাছেই থাকে আর আবার Linux Mint বসাতে চাও, ' +
    'তাহলে আলাদা করে ডিস্ক মোছার দরকার নেই। Mint বসানোর সময় “Erase disk and install Linux Mint” ' +
    '(ডিস্ক মুছে Mint বসাও) বেছে নিলেই পুরনো সবকিছু মুছে নতুন Mint বসে যাবে। এটাই সবচেয়ে সহজ ও নিরাপদ।</div></div>' +
    '</div>' +

    '<div class="card"><h2>ধাপ ১ — মোছার আগে যা যা করতে হবে</h2>' +
    '<ol class="steps">' +
    '<li><strong>ব্যাকআপ করো।</strong> দরকারি ছবি, নথি, কাজের ফাইল পেনড্রাইভ, অন্য ডিস্ক বা ক্লাউডে কপি করে রাখো। ' +
    'ব্রাউজারের পাসওয়ার্ড ও বুকমার্ক দরকার হলে সংরক্ষণ করে নাও। ডিস্ক খালি করার পর কিছুই ফেরত পাওয়া যাবে না।</li>' +
    '<li><strong>বুটেবল Linux Mint USB আগে বানিয়ে রাখো।</strong> এই USB দিয়েই ডিস্ক খালি করবে, ' +
    'আর পরে আবার Mint বসাতেও এই USB-ই লাগবে। USB তৈরি ও পরীক্ষা না করে কখনো ডিস্ক খালি করতে যেয়ো না — ' +
    'নাহলে ল্যাপটপ চালু করার কোনো উপায় থাকবে না।</li>' +
    '<li>USB-টা একবার চালিয়ে পরীক্ষা করে নাও: ল্যাপটপ বন্ধ করে USB লাগিয়ে চালু করলে Mint-এর লাইভ স্ক্রিন আসে কিনা দেখো।</li>' +
    '<li>কাজের সময় <strong>চার্জার লাগিয়ে রাখো</strong>, যাতে মাঝপথে ব্যাটারি শেষ না হয়।</li>' +
    '</ol></div>' +

    '<div class="card"><h2>ধাপ ২ — USB দিয়ে ল্যাপটপ চালু করো</h2>' +
    '<ol class="steps">' +
    '<li>ল্যাপটপ পুরোপুরি বন্ধ করো, বুটেবল USB লাগাও।</li>' +
    '<li>চালু করার সময় বুট মেনুর বোতাম চাপতে থাকো (সাধারণত F12, F9, Esc বা F2 — ল্যাপটপভেদে আলাদা)। ' +
    'তালিকা থেকে USB ড্রাইভটা বেছে নাও।</li>' +
    '<li>Mint-এর লাইভ ডেস্কটপ আসবে। এটা USB থেকে চলছে, ভেতরের ডিস্ক থেকে নয় — তাই এখন ভেতরের ডিস্ক খালি করা যাবে।</li>' +
    '<li>মেনু থেকে <strong>Disks</strong> অ্যাপটা খোলো।</li>' +
    '</ol></div>' +

    '<div class="card"><h2>ধাপ ৩ — কোনটা ভেতরের ডিস্ক, ঠিকমতো চেনো</h2>' +
    '<p>Disks-এ বাঁ দিকে সব ডিস্কের তালিকা দেখাবে — ভেতরের ডিস্ক আর USB দুটোই। ' +
    '<strong>ভুল করে USB-টা মুছে ফেললে</strong> বুট করার উপায়টাই নষ্ট হয়ে যাবে, তাই এই ধাপটা সবচেয়ে জরুরি।</p>' +
    '<ul class="plain">' +
    '<li><strong>আকার দেখো:</strong> ভেতরের ডিস্ক সাধারণত বড় (যেমন ২৫৬ GB, ৫১২ GB বা ১ TB)। ' +
    'USB সাধারণত ছোট (৮, ১৬ বা ৩২ GB)।</li>' +
    '<li><strong>নাম/মডেল দেখো:</strong> ভেতরের ডিস্কে SSD/HDD-এর মডেলের নাম থাকবে; USB-তে পেনড্রাইভের নাম থাকবে।</li>' +
    '<li>একটুও সন্দেহ থাকলে থামো। <strong>স্ক্রিনের ছবি (স্ক্রিনশট) তুলে পাঠিয়ে নিশ্চিত হয়ে নাও</strong>, তারপর এগোও।</li>' +
    '</ul></div>' +

    '<div class="card"><h2>ধাপ ৪ — ডিস্ক খালি করো (HDD আর SSD-তে নিয়ম আলাদা)</h2>' +
    '<p>Disks-এ ভেতরের ডিস্কটা বেছে ওপরের মেনু (তিন দাগ) থেকে <strong>Format Disk</strong> দাও। ' +
    'তখন দুই রকম মোছার সুযোগ আসবে:</p>' +
    '<h3>দ্রুত মোছা (Quick / Do not overwrite)</h3>' +
    '<p>শুধু তালিকাটা মুছে যায়, আসল ডেটা ডিস্কে থেকে যায়। নতুন সিস্টেম বসালে ওপর দিয়ে লেখা হয়ে যাবে, ' +
    'কিন্তু তার আগে বিশেষ সফটওয়্যার দিয়ে পুরনো ফাইল ফেরত আনা সম্ভব। নিজের ল্যাপটপে নিজে আবার বসালে এতেই চলে।</p>' +
    '<h3>ওপরে লিখে মোছা (Slow / Overwrite with zeros)</h3>' +
    '<p>পুরো ডিস্কে শূন্য লিখে ডেটা নষ্ট করে দেয়। <strong>HDD</strong>-তে এতে পুরনো ফাইল ফেরত আনা প্রায় অসম্ভব হয়, ' +
    'তবে সময় লাগে অনেক (বড় ডিস্কে কয়েক ঘণ্টা)। <strong>SSD/NVMe</strong>-তে ওপরে লেখা পুরোপুরি নিশ্চিত নয়, ' +
    'কারণ SSD নিজে ভেতরে জায়গা বদলে লেখে — কিছু পুরনো ডেটা লুকিয়ে থেকে যেতে পারে।</p>' +
    '<h3>SSD/NVMe-র জন্য Secure Erase</h3>' +
    '<p>SSD-র নিজের “Secure Erase” বা “Sanitize” নির্দেশ ডিস্কের ভেতরের সব সেল একসঙ্গে খালি করে দেয় — ' +
    'SSD-র জন্য এটাই সবচেয়ে নির্ভরযোগ্য। এটা Disks অ্যাপে সবসময় থাকে না; টার্মিনাল থেকে <strong>nvme</strong> ' +
    'বা <strong>hdparm</strong> দিয়ে করতে হয়, আর ভুল ডিস্কে চালালে সর্বনাশ। ' +
    'ল্যাপটপ বিক্রি বা কাউকে দিয়ে দিলে এই পথটা নেওয়া ভালো, তবে একা না করে ছবি পাঠিয়ে ধাপে ধাপে নিশ্চিত হয়ে করো।</p>' +
    '<div class="notice notice-info">' + icon('info') +
    '<div>সহজ করে বললে: <strong>নিজের কাছে রাখলে</strong> Mint বসানোর সময় “Erase disk” বেছে নিলেই যথেষ্ট। ' +
    '<strong>বিক্রি বা দিয়ে দিলে</strong> Secure Erase (SSD) বা ওপরে লিখে মোছা (HDD) করা উচিত, ' +
    'যাতে তোমার পুরনো ফাইল অন্য কেউ ফেরত আনতে না পারে।</div></div>' +
    '</div>' +

    '<div class="card"><h2>ধাপ ৫ — খালি করার পর</h2>' +
    '<p>ডিস্ক খালি করার পর ল্যাপটপ চালু করলে <strong>কিছুই আসবে না</strong> — কারণ চালু হওয়ার মতো সিস্টেমই নেই। ' +
    'এটা স্বাভাবিক, ল্যাপটপ নষ্ট হয়নি। আবার ব্যবহার করতে হলে USB থেকে নতুন Mint বসাতে হবে:</p>' +
    '<ol class="steps">' +
    '<li>USB লাগানো অবস্থায় লাইভ Mint ডেস্কটপে “Install Linux Mint” আইকনে ক্লিক করো।</li>' +
    '<li>ভাষা, কিবোর্ড, সময়ের জায়গা বেছে এগিয়ে যাও।</li>' +
    '<li>“Installation type”-এ <strong>“Erase disk and install Linux Mint”</strong> বেছে নাও।</li>' +
    '<li>নাম, ব্যবহারকারীর নাম আর পাসওয়ার্ড দিয়ে বসানো শেষ করো।</li>' +
    '<li>শেষ হলে USB খুলে ল্যাপটপ আবার চালু করো — নতুন Mint আসবে।</li>' +
    '</ol>' +
    '<p style="margin-top:10px">ডিস্কে এনক্রিপশন (LUKS) চালু থাকলে ডিস্ক খালি করার পর সেই ডেটা আর কিছুতেই পড়া যাবে না — ' +
    'তাই ব্যাকআপ ছাড়া এগিয়ো না।</p>' +
    '</div>';
}

/* ----- কাজের ইতিহাস ----- */
async function renderLog() {
  const el = $('#view');
  el.innerHTML = '<div class="card"><p><span class="spinner"></span> তালিকা আনা হচ্ছে…</p></div>';
  const log = await window.sohaj.listLog();
  if (state.view !== 'log') return;
  if (!log.length) {
    el.innerHTML = '<div class="card"><div class="empty">' + icon('history') +
      '<div class="empty-title">এখনো কোনো কাজ হয়নি</div>' +
      '<p>কিছু পরিষ্কার, মোছা বা ফেরত আনা হলে তার হিসাব এখানে থাকবে।</p></div></div>';
    return;
  }
  const modeLabels = {
    trash: 'Trash-এ ফেলা',
    permanent: 'স্থায়ীভাবে মোছা',
    restore: 'ফেরত আনা',
    update: 'সিস্টেম আপডেট',
  };
  const items = log.map((entry) => {
    const modeLabel = modeLabels[entry.mode] || entry.mode;
    let sizeLabel;
    if (entry.mode === 'trash') sizeLabel = fmtSize(entry.movedSize) + ' Trash-এ গেছে';
    else if (entry.mode === 'restore') sizeLabel = fmtCount(entry.deletedCount) + 'টি ফেরত এসেছে';
    else if (entry.mode === 'update') sizeLabel = entry.failedCount ? 'আপডেট শেষ হয়নি' : 'আপডেট হয়ে গেছে';
    else sizeLabel = fmtSize(entry.freedSize) + ' খালি হয়েছে';
    const paths = (entry.items || []).map((p) => '<div>' + esc(p) + '</div>').join('');
    return '<div class="log-item"><div class="log-head">' +
      '<span class="log-title">' + esc(entry.action) + ' — ' + modeLabel + '</span>' +
      '<span class="log-meta">' + esc(fmtDate(entry.time)) + '</span></div>' +
      '<div class="log-meta">' + sizeLabel +
      (entry.failedCount ? ' · ' + fmtCount(entry.failedCount) + 'টি হয়নি' : '') + '</div>' +
      (paths ? '<div class="log-paths">' + paths + '</div>' : '') + '</div>';
  }).join('');
  el.innerHTML = '<div class="card"><h2>আগের কাজগুলো</h2>' + items +
    '<div class="btn-row"><button class="btn btn-ghost" id="logClearBtn">' + icon('trash') +
    'ইতিহাস মুছে ফেলো</button></div></div>';
  $('#logClearBtn').onclick = async () => {
    const ok = await confirmModal({
      title: 'ইতিহাস মুছবে তো?',
      bodyHtml: '<p>শুধু এই তালিকাটা মুছবে। আগের মোছা ফাইল ফেরত আসবে না, Trash-এর জিনিসও থেকে যাবে।</p>',
      confirmLabel: 'হ্যাঁ, মুছো',
      danger: true,
    });
    if (!ok) return;
    await window.sohaj.clearLog();
    renderLog();
  };
}

/* ---------- init ---------- */
function init() {
  $('#brandIcon').innerHTML = icon('eraser');
  $('#shieldLine').innerHTML = icon('shieldCheck') + '<span>নিরাপদ নিয়ম</span>';
  $('#modalClose').innerHTML = icon('x');
  $('#nav').innerHTML = VIEWS.map((v) =>
    '<button data-view="' + v.id + '">' + icon(v.icon) + esc(v.label) + '</button>').join('');
  $$('#nav button').forEach((b) => { b.onclick = () => setView(b.dataset.view); });
  if (window.sohaj.onUpdateLog) {
    window.sohaj.onUpdateLog((line) => {
      state.updateLog.push(line);
      if (state.updateLog.length > 500) state.updateLog = state.updateLog.slice(-500);
      const logEl = document.querySelector('#updateLog');
      if (logEl) {
        logEl.textContent = state.updateLog.join('\n');
        logEl.scrollTop = logEl.scrollHeight;
      }
    });
  }
  setView('personal');
}

document.addEventListener('DOMContentLoaded', init);
