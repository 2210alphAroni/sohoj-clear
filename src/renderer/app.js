'use strict';

/* =====================================================================
   MintKeeper — renderer (Linux Mint/Ubuntu, Windows, macOS)
   Sandboxed UI only: all filesystem work happens in the main process
   through the window.sohaj bridge (see preload.js). The main process
   reports the platform and its honest capabilities via app:info;
   pages, labels and buttons adapt to it (no fake buttons).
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
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  layoutGrid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  server: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
  network: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
  messageCircle: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  gamepad2: '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
  wifi: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/><path d="M16.85 11.25a10 10 0 0 1 2.22 1.68"/><path d="M5 13a10 10 0 0 1 5.24-2.76"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
  gitBranch: '<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
  keyboard: '<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  folderLock: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><rect width="8" height="5" x="8" y="13" rx="1"/><path d="M10 13v-1a2 2 0 1 1 4 0v1"/>',
  arrowDownWideNarrow: '<path d="m3 16 4 4 4-4"/><path d="M7 20V4"/><path d="M11 4h10"/><path d="M11 8h7"/><path d="M11 12h4"/>',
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
const fmtRaw = window.MintKeeperFormat;
const { updateCheckFinalLines, updateInstallFinalLine, appActionFinalLine } =
  fmtRaw;
const i18n = window.MintKeeperI18n;
function fmtSize(bytes) { return fmtRaw.fmtSize(bytes, state.lang); }
function fmtCount(n) { return fmtRaw.fmtCount(n, state.lang); }
function fmtDate(iso) { return fmtRaw.fmtDate(iso, state.lang); }
function fmtDuration(sec) { return fmtRaw.fmtDuration(sec, state.lang); }
function fmtRange(lo, hi) { return fmtRaw.fmtRange(lo, hi, state.lang); }
function bnDigits(text) {
  return i18n.localizeDigits(String(text), state.lang);
}

const debounceTimers = {};
function debounce(key, fn, ms) {
  if (debounceTimers[key]) clearTimeout(debounceTimers[key]);
  debounceTimers[key] = setTimeout(fn, ms || 160);
}
/** Re-render without the page jumping back to the top. */
function keepScroll(fn) {
  const y = window.scrollY;
  fn();
  window.scrollTo(0, y);
}
/** Render only if the user is still on that page (never hijack). */
function renderIfCurrent(view, fn) {
  if (state.view === view) fn();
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
  updateRun: null,     // { startedAt, stage, percent, finishedSec }
  updateTimer: null,
  theme: 'light',
  lang: 'bn',
  langPack: null,
  hidden: null,
  hiddenBusy: false,
  hiddenRefreshing: false,
  hiddenMessage: '',
  personalRefreshing: false,
  partialBusy: false,
  restoreBusy: false,
  restoreMessage: '',
  // অ্যাপ পাতা
  appsTab: 'installed',
  installed: null,     // { items, guiCount, totalCount, totalSize, ... }
  installedSearch: '',
  installedShowAll: false,
  installedSort: 'size',
  catalog: null,       // { categories, entries }
  catalogSearch: '',
  catalogCategory: 'all',
  appsBusy: false,
  appsLog: [],
  appsMessage: '',
  // কমান্ড শেখা
  commands: null,      // { categories, commands }
  commandSearch: '',
  commandCategory: 'all',
  // Render limits keep long lists light; "আরও দেখাও" grows them.
  installedLimit: 100,
  catalogLimit: 48,
  commandLimit: 60,
  // real-time
  livePending: false,
  // Filled from app:info at startup; Linux defaults until then.
  platform: {
    platform: 'linux', osName: 'Linux', trashName: 'Trash',
    canRestoreInApp: true, canSystemUpdate: true,
    canInstallCatalog: true, canUninstallInApp: true,
    updateMode: 'mint', views: null,
  },
};

function isWin() { return state.platform.platform === 'win32'; }
function isMac() { return state.platform.platform === 'darwin'; }
function isLinux() { return state.platform.platform === 'linux'; }
function trashWord() { return state.platform.trashName || 'Trash'; }

const VIEWS = [
  { group: 'পরিষ্কার করা' },
  { id: 'personal', icon: 'database', label: 'সব ব্যক্তিগত ডেটা',
    title: 'সব ব্যক্তিগত ডেটা মোছা',
    subtitle: 'Linux Mint আর অ্যাপ থাকবে — শুধু তোমার ফাইল-ফোল্ডার মুছবে।' },
  { id: 'junk', icon: 'sparkles', label: 'হালকা পরিষ্কার',
    title: 'হালকা পরিষ্কার',
    subtitle: 'অপ্রয়োজনীয় অস্থায়ী ফাইল ও ক্যাশ পরিষ্কার করো। তোমার নিজের ফাইলে হাত পড়বে না।' },
  { id: 'partial', icon: 'folderOpen', label: 'আংশিক মুছে ফেলা',
    title: 'আংশিক মুছে ফেলা',
    subtitle: 'নিজে ফাইল বা ফোল্ডার বেছে মুছো। আগে তালিকা ও আকার দেখে নাও।' },
  { id: 'hidden', icon: 'eyeOff', label: 'লুকানো ফাইল',
    title: 'লুকানো ফাইল',
    subtitle: 'জমে থাকা লুকানো ফাইল কতটা জায়গা খাচ্ছে দেখো। নিরাপদ ক্যাশ পরিষ্কার করা যাবে; চাবি-পাসওয়ার্ডের জায়গায় তালা দেওয়া আছে।' },
  { id: 'restore', icon: 'undo', label: 'ফেরত আনা',
    title: 'মুছে ফেলা জিনিস ফেরত আনা',
    subtitle: 'Trash-এ ফেলা জিনিস এখান থেকে আগের জায়গায় ফেরত আনো, বা স্থায়ীভাবে মুছে জায়গা খালি করো।' },
  { group: 'অ্যাপ ও সিস্টেম' },
  { id: 'apps', icon: 'layoutGrid', label: 'অ্যাপ',
    title: 'অ্যাপ',
    subtitle: 'বসানো অ্যাপ দেখো, বড় অ্যাপ খুঁজে সরাও, আর নতুন অ্যাপ এক ক্লিকে বসাও — কোনো কমান্ড লাগবে না।' },
  { id: 'updates', icon: 'circleArrowUp', label: 'Mint আপডেট',
    title: 'Linux Mint আপডেট',
    subtitle: 'Mint-এর আপডেট এলে এই অ্যাপ থেকেই দেওয়া যাবে। পাসওয়ার্ড চাইলে সিস্টেমের নিজের জানালা আসবে — অ্যাপ পাসওয়ার্ড দেখে না।' },
  { group: 'শেখা ও হিসাব' },
  { id: 'commands', icon: 'terminal', label: 'কমান্ড শেখা',
    title: 'কমান্ড শেখা',
    subtitle: 'Linux Mint-এর সবচেয়ে দরকারি কমান্ড, সহজ বাংলায় — কোনটা কী কাজ করে, উদাহরণসহ।' },
  { id: 'log', icon: 'history', label: 'কাজের ইতিহাস',
    title: 'কাজের ইতিহাস',
    subtitle: 'কী মুছেছ, কী বসিয়েছ, কখন — শুধু এই কম্পিউটারেই থাকে এই তালিকা।' },
  { id: 'guide', icon: 'hardDrive', label: 'পুরো ডিস্ক নির্দেশনা',
    title: 'পুরো ডিস্ক খালি করার নির্দেশনা',
    subtitle: 'কখনো Mint-সহ পুরো ডিস্ক খালি করতে হলে কী করতে হয়, ধাপে ধাপে। এখন দরকার না হলে এই পাতা লাগবে না।' },
];

/**
 * Per-OS page labels. The Bangla source strings differ per platform
 * (Recycle Bin vs Trash, AppData vs Library, Mint vs generic system
 * updates); every variant is translated in all 12 languages.
 */
function applyPlatformViews() {
  const byId = (id) => VIEWS.find((v) => v.id === id);
  if (isWin() || isMac()) {
    byId('personal').subtitle = isWin()
      ? 'Windows আর অ্যাপ থাকবে — শুধু তোমার ফাইল-ফোল্ডার মুছবে।'
      : 'macOS আর অ্যাপ থাকবে — শুধু তোমার ফাইল-ফোল্ডার মুছবে।';
    const hidden = byId('hidden');
    hidden.label = isWin() ? 'অ্যাপ ডেটা (AppData)' : 'অ্যাপ ডেটা (Library)';
    hidden.title = hidden.label;
    hidden.subtitle = isWin()
      ? 'AppData-তে জমে থাকা অ্যাপের ডেটা কতটা জায়গা খাচ্ছে দেখো। নিরাপদ ক্যাশ পরিষ্কার করা যাবে; চাবি-পাসওয়ার্ডের জায়গায় তালা দেওয়া আছে।'
      : 'Library-তে জমে থাকা অ্যাপের ডেটা কতটা জায়গা খাচ্ছে দেখো। নিরাপদ ক্যাশ পরিষ্কার করা যাবে; চাবি-পাসওয়ার্ডের জায়গায় তালা দেওয়া আছে।';
    byId('restore').subtitle = isWin()
      ? 'Recycle Bin-এ ফেলা জিনিস সেখান থেকেই ফেরত আনতে হয় — এখানে তালিকাটা দেখতে পাবে।'
      : 'Trash-এ ফেলা জিনিস সেখান থেকেই ফেরত আনতে হয় — এখানে তালিকাটা দেখতে পাবে।';
    byId('apps').subtitle = isWin()
      ? 'বসানো অ্যাপ দেখো আর কোনটা কতটা জায়গা খাচ্ছে জানো। সরাতে হলে Windows-এর Settings থেকে সরাতে হবে।'
      : 'বসানো অ্যাপ দেখো আর কোনটা কতটা জায়গা খাচ্ছে জানো। সরাতে হলে Finder থেকে Trash-এ ফেলতে হবে।';
    const updates = byId('updates');
    updates.label = 'সিস্টেম আপডেট';
    updates.title = 'সিস্টেম আপডেট';
    updates.subtitle = isWin()
      ? 'Windows আপডেট Windows নিজেই সামলায় — কোথায় পাবে, এখানে জানানো আছে।'
      : 'macOS আপডেট macOS নিজেই সামলায় — কোথায় পাবে, এখানে জানানো আছে।';
    byId('commands').subtitle =
      'এগুলো Linux-এর কমান্ড — শেখার জন্য। এই কম্পিউটারে এগুলো চলবে না।';
  } else if (state.platform.updateMode === 'apt') {
    // Ubuntu/other Debian: no mintupdate-cli, so label generically.
    const updates = byId('updates');
    updates.label = 'সিস্টেম আপডেট';
    updates.title = 'সিস্টেম আপডেট';
    updates.subtitle =
      'সিস্টেমের আপডেট এলে এই অ্যাপ থেকেই দেওয়া যাবে। পাসওয়ার্ড চাইলে সিস্টেমের নিজের জানালা আসবে — অ্যাপ পাসওয়ার্ড দেখে না।';
  }
}

function visibleViews() {
  const allowed = state.platform.views;
  return VIEWS.filter((v) => v.group || !allowed || allowed.includes(v.id));
}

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
        (s.reserved > 512 * 1024 * 1024
          ? '<span class="storage-reserved">ভরার মধ্যে সিস্টেমের জন্য রাখা ' +
            fmtSize(s.reserved) + ' আছে, ওটা ব্যবহার করা যায় না</span>'
          : '') +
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
    const freeNote = freeNow != null
      ? ' (এখন খালি আছে ' + fmtSize(freeNow) + ', তখন হবে ' + fmtSize(freeNow + total) + ')'
      : '';
    if (isWin()) {
      return '<div class="estimate">' + icon('info') + '<div>' +
        'Recycle Bin-এ যাবে <strong>' + fmtSize(total) + '</strong>। জায়গা <strong>এখনই খালি হবে না</strong> — ' +
        'Recycle Bin খালি করলে তখন এই ' + fmtSize(total) + ' খালি হবে' + freeNote +
        '। ভুল হলে Recycle Bin থেকে ফেরত আনা যাবে।</div></div>';
    }
    if (isMac()) {
      return '<div class="estimate">' + icon('info') + '<div>' +
        'Trash-এ যাবে <strong>' + fmtSize(total) + '</strong>। জায়গা <strong>এখনই খালি হবে না</strong> — ' +
        'Trash খালি করলে তখন এই ' + fmtSize(total) + ' খালি হবে' + freeNote +
        '। ভুল হলে Trash থেকে ফেরত আনা যাবে।</div></div>';
    }
    return '<div class="estimate">' + icon('info') + '<div>' +
      'Trash-এ যাবে <strong>' + fmtSize(total) + '</strong>। জায়গা <strong>এখনই খালি হবে না</strong> — ' +
      'Trash খালি করলে বা “ফেরত আনা” পাতা থেকে স্থায়ীভাবে মুছলে তখন এই ' + fmtSize(total) + ' খালি হবে' +
      freeNote +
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

    let closed = false;
    function close(result) {
      if (closed) return;
      closed = true;
      backdrop.classList.add('hidden');
      $('#modalBody').innerHTML = '';
      $('#modalFoot').innerHTML = '';
      resolve(result);
      if (state.livePending) {
        state.livePending = false;
        setTimeout(() => applyLiveRefresh(['personal', 'junk', 'restore', 'hidden', 'apps', 'storage']), 300);
      }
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
    if (mode === 'trash' && isWin()) {
      html += '<p>মোট ' + fmtSize(report.movedSize) + ' Recycle Bin-এ গেছে। ' +
        'জায়গা খালি হবে Recycle Bin খালি করলে। ' +
        'ভুল হলে Recycle Bin থেকেই ফেরত আনা যাবে।</p>';
    } else if (mode === 'trash' && isMac()) {
      html += '<p>মোট ' + fmtSize(report.movedSize) + ' Trash-এ গেছে। ' +
        'জায়গা খালি হবে Trash খালি করলে। ' +
        'ভুল হলে Trash থেকেই ফেরত আনা যাবে।</p>';
    } else if (mode === 'trash') {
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
  const trashTitle = isWin() ? 'Recycle Bin-এ ফেলো' : 'Trash-এ ফেলো';
  const trashDesc = isWin()
    ? 'নিরাপদ। ভুল হলে Recycle Bin থেকে ফেরত আনা যাবে। জায়গা খালি হবে Recycle Bin খালি করলে।'
    : isMac()
      ? 'নিরাপদ। ভুল হলে Trash থেকে ফেরত আনা যাবে। জায়গা খালি হবে Trash খালি করলে।'
      : 'নিরাপদ। ভুল হলে “ফেরত আনা” পাতা থেকে ফেরত আনা যাবে। ' +
        'জায়গা খালি হবে Trash খালি করলে।';
  return '<div class="mode-picker">' +
    '<label class="mode-card' + (current === 'trash' ? ' selected' : '') + '">' +
      '<input type="radio" name="' + name + '" value="trash"' + (current === 'trash' ? ' checked' : '') + '>' +
      '<span class="mode-icon">' + icon('undo') + '</span>' +
      '<span><span class="mode-title">' + trashTitle + '</span>' +
      '<span class="mode-desc">' + trashDesc + '</span></span></label>' +
    '<label class="mode-card danger' + (current === 'permanent' ? ' selected' : '') + '">' +
      '<input type="radio" name="' + name + '" value="permanent"' + (current === 'permanent' ? ' checked' : '') + '>' +
      '<span class="mode-icon">' + icon('flame') + '</span>' +
      '<span><span class="mode-title">স্থায়ীভাবে মুছো</span>' +
      '<span class="mode-desc">সঙ্গে সঙ্গে জায়গা খালি হবে, কিন্তু ফেরত আনা যাবে না।</span></span></label>' +
    '</div>' +
    '<div class="notice notice-info">' + icon('info') +
    '<div>মনে রেখো: স্থায়ীভাবে মোছা মানে ফাইলের ওপরে লিখে একদম নষ্ট করে ফেলা নয়। ' +
    'SSD ডিস্কে পুরনো ডেটা কিছুদিন থেকে যেতে পারে। ' +
    (isLinux()
      ? 'ল্যাপটপ অন্য কাউকে দেওয়ার আগে “পুরো ডিস্ক নির্দেশনা” পাতাটা পড়ে নাও।'
      : 'ল্যাপটপ অন্য কাউকে দেওয়ার আগে ডিস্ক পুরোপুরি মুছে নতুন করে সিস্টেম বসিয়ে নাও।') +
    '</div></div>';
}

function iconTile(iconName, extraClass) {
  return '<span class="icon-tile ' + (extraClass || '') + '">' + icon(iconName) + '</span>';
}

/* ---------- view switching ---------- */
function setView(id) {
  state.view = id;
  const viewEl = $('#view');
  viewEl.classList.remove('page-in');
  void viewEl.offsetWidth;
  viewEl.classList.add('page-in');
  window.scrollTo(0, 0);
  const v = VIEWS.find((x) => x.id === id);
  $('#viewTitle').textContent = v.title;
  $('#viewSubtitle').textContent = v.subtitle;
  $$('#nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === id));
  refreshStorage();
  ({ junk: renderJunk, partial: renderPartial, personal: renderPersonal,
     restore: renderRestore, hidden: renderHidden, apps: renderApps, updates: renderUpdates,
     commands: renderCommands, guide: renderGuide,
     log: renderLog })[id]();
}

/* ---------- real-time refresh ----------
   The main process watches the personal folders and Trash. When
   something changes on disk — here or in the file manager — the
   page updates itself. Selections are preserved; if a modal is open
   or a package job is running, the refresh waits until it is safe. */
let liveTimer = null;
function modalOpen() {
  return !$('#modalBackdrop').classList.contains('hidden');
}
function onLiveChanged(payload) {
  const areas = (payload && payload.areas) || [];
  flashLivePill();
  if (liveTimer) clearTimeout(liveTimer);
  liveTimer = setTimeout(async () => {
    if (modalOpen() || state.appsBusy || state.updateBusy) {
      state.livePending = true;
      return;
    }
    await applyLiveRefresh(areas);
  }, 350);
}
async function applyLiveRefresh(areas) {
  state.livePending = false;
  const scrollY = window.scrollY;
  const activeId = document.activeElement && document.activeElement.id;
  const searchIds = ['installedSearch', 'catalogSearch', 'commandSearch'];
  const selection = searchIds.includes(activeId)
    ? document.activeElement.selectionStart : null;
  await refreshStorage();
  const view = state.view;
  if (view === 'personal' && areas.includes('personal')) {
    const selected = new Set(state.personalSelected);
    state.personal = await window.sohaj.scanPersonal();
    state.personalSelected = new Set(
      Array.from(selected).filter((id) =>
        state.personal.folders.some((f) => f.id === id && f.childCount > 0)));
    if (state.view === 'personal' && !modalOpen()) renderPersonal();
  } else if (view === 'junk' && areas.includes('junk') && state.junk) {
    state.junk = await window.sohaj.scanJunk();
    if (state.view === 'junk' && !modalOpen()) renderJunk();
  } else if (view === 'hidden' && areas.includes('hidden')) {
    if (!modalOpen() && !state.hiddenBusy) renderHidden();
  } else if (view === 'restore' && areas.includes('restore')) {
    if (!modalOpen()) renderRestore();
  } else if (view === 'apps' && areas.includes('apps')) {
    state.installed = null;
    state.catalog = null;
    if (!modalOpen()) renderApps();
  }
  window.scrollTo(0, scrollY);
  if (selection != null) {
    const again = document.getElementById(activeId);
    if (again) { again.focus(); again.setSelectionRange(selection, selection); }
  }
}
function flashLivePill() {
  const pill = $('#livePill');
  if (!pill) return;
  pill.classList.add('live-flash');
  setTimeout(() => pill.classList.remove('live-flash'), 900);
}

/* ----- হালকা পরিষ্কার ----- */
async function renderJunk() {
  const el = $('#view');
  el.innerHTML =
    '<div class="card"><h2>কী পরিষ্কার হবে?</h2>' +
    '<p>' + (isWin()
      ? 'অস্থায়ী ফাইল আর ক্যাশ। Recycle Bin এখানে পরিষ্কার করা হয় না — সেটা Recycle Bin থেকেই খালি করতে হয়। '
      : 'অস্থায়ী ফাইল, ক্যাশ আর Trash-এর ফেলে রাখা জিনিস। ') +
    'তোমার ছবি, নথি বা ডাউনলোডে হাত পড়বে না। ' +
    'প্রথমে খুঁজে দেখা হবে কতটা জায়গা খালি করা যায় — তুমি নিশ্চিত না করলে কিছুই মুছবে না।</p>' +
    '<div class="btn-row"><button class="btn btn-primary" id="junkScanBtn">' + icon('scanSearch') +
    (state.junk ? 'আবার খুঁজে দেখো' : 'খুঁজে দেখো কতটা খালি করা যায়') + '</button></div>' +
    '<div id="junkResult"></div></div>';

  $('#junkScanBtn').onclick = async () => {
    const btn = $('#junkScanBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> খোঁজা হচ্ছে…';
    try {
      state.junk = await window.sohaj.scanJunk();
      state.junkSelected = new Set(state.junk.filter((c) => c.size > 0).map((c) => c.id));
    } catch {
      btn.disabled = false;
      btn.innerHTML = icon('scanSearch') + 'আবার খুঁজে দেখো';
      const box = $('#junkResult');
      if (box) box.innerHTML = '<div class="notice notice-danger">' + icon('alert') +
        '<div>খুঁজে দেখা গেল না। আবার চেষ্টা করো।</div></div>';
      return;
    }
    renderIfCurrent('junk', renderJunk);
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
      keepScroll(renderJunk);
    };
  });
  const cleanBtn = $('#junkCleanBtn');
  if (cleanBtn) cleanBtn.onclick = async () => {
    const ok = await confirmModal({
      title: 'পরিষ্কার করবে তো?',
      bodyHtml: '<p>বাছা অস্থায়ী ফাইল ও ক্যাশ <strong>স্থায়ীভাবে</strong> মুছে যাবে। ' +
        'মোট খালি হবে প্রায় <strong>' + fmtSize(total) + '</strong>।</p>' +
        '<p style="margin-top:8px">তোমার নিজের ফাইল (ছবি, নথি, ডাউনলোড) মুছবে না। ' +
        (isWin() ? '' : 'Trash বাছা থাকলে সেখানকার জিনিস আর ফেরত আনা যাবে না। ') +
        'যে ফাইল এখন কোনো অ্যাপ ব্যবহার করছে, সেটা বাদ যাবে।</p>',
      confirmLabel: 'হ্যাঁ, পরিষ্কার করো',
    });
    if (!ok) return;
    cleanBtn.disabled = true;
    cleanBtn.innerHTML = '<span class="spinner"></span> পরিষ্কার হচ্ছে…';
    let report;
    try {
      report = await window.sohaj.cleanJunk(Array.from(state.junkSelected));
      state.junk = await window.sohaj.scanJunk();
      state.junkSelected = new Set(state.junk.filter((c) => c.size > 0).map((c) => c.id));
    } catch {
      report = { error: 'পরিষ্কার করা গেল না। আবার চেষ্টা করো।' };
    }
    await refreshStorage();
    if (state.view === 'junk') {
      renderJunk();
      $('#junkReport').innerHTML = reportHtml(report, 'permanent');
    }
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
    if (state.partialBusy) return;
    state.partialBusy = true;
    let items;
    try {
      items = await window.sohaj.pickItems(kind);
    } catch {
      state.partialBusy = false;
      const box = $('#pickReport');
      if (box) box.innerHTML = '<div class="notice notice-danger">' + icon('alert') +
        '<div>ফাইল বাছা গেল না। আবার চেষ্টা করো।</div></div>';
      return;
    }
    state.partialBusy = false;
    for (const item of items) {
      if (!state.picked.some((p) => p.path === item.path)) {
        state.picked.push(item);
        if (!item.protectedReason) state.pickedSelected.add(item.id);
      }
    }
    renderIfCurrent('partial', renderPartial);
  }
  $('#pickFilesBtn').onclick = () => doPick('files');
  $('#pickFoldersBtn').onclick = () => doPick('folders');
  $$('.pick-check', el).forEach((chk) => {
    chk.onchange = () => {
      if (chk.checked) state.pickedSelected.add(chk.dataset.id);
      else state.pickedSelected.delete(chk.dataset.id);
      keepScroll(renderPartial);
    };
  });
  $$('.pick-remove', el).forEach((btn) => {
    btn.onclick = () => {
      state.picked = state.picked.filter((p) => p.id !== btn.dataset.id);
      state.pickedSelected.delete(btn.dataset.id);
      keepScroll(renderPartial);
    };
  });
  $$('input[name="pickMode"]', el).forEach((radio) => {
    radio.onchange = () => { state.pickMode = radio.value; keepScroll(renderPartial); };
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
      title: permanent ? 'স্থায়ীভাবে মুছবে তো?'
        : isWin() ? 'Recycle Bin-এ ফেলবে তো?' : 'Trash-এ ফেলবে তো?',
      bodyHtml: '<p>মোট <strong>' + fmtCount(chosen.length) + 'টি</strong> জিনিস (' + fmtSize(total) + '):</p>' +
        '<ul class="plain">' + names + more + '</ul>' +
        (permanent
          ? '<div class="notice notice-danger">' + icon('alert') +
            '<div>স্থায়ীভাবে মুছলে <strong>ফেরত আনা যাবে না</strong>। দরকারি কিছু থাকলে আগে অন্য জায়গায় কপি করে রাখো।</div></div>'
          : isWin()
            ? '<p style="margin-top:10px">Recycle Bin থেকে পরে ফেরত আনা যাবে।</p>'
            : isMac()
              ? '<p style="margin-top:10px">Trash থেকে পরে ফেরত আনা যাবে।</p>'
              : '<p style="margin-top:10px">“ফেরত আনা” পাতা থেকে পরে ফেরত আনা যাবে।</p>'),
      confirmLabel: permanent ? 'হ্যাঁ, স্থায়ীভাবে মুছো'
        : isWin() ? 'হ্যাঁ, Recycle Bin-এ ফেলো' : 'হ্যাঁ, Trash-এ ফেলো',
      danger: permanent,
      requireWord: permanent,
    });
    if (!ok || state.partialBusy) return;
    state.partialBusy = true;
    delBtn.disabled = true;
    delBtn.innerHTML = '<span class="spinner"></span> মোছা হচ্ছে…';
    let report;
    try {
      report = await window.sohaj.deletePicked({
        ids, mode: state.pickMode, confirmWord: permanent ? 'মুছো' : '',
      });
    } catch {
      report = { error: 'মোছা গেল না। আবার চেষ্টা করো।' };
    }
    state.partialBusy = false;
    if (!report.error) {
      const gone = new Set(report.deleted.map((d) => d.path));
      state.picked = state.picked.filter((p) => !gone.has(p.path));
      state.pickedSelected = new Set(
        Array.from(state.pickedSelected).filter((id) => state.picked.some((p) => p.id === id)));
    }
    await refreshStorage();
    if (state.view === 'partial') {
      renderPartial();
      $('#pickReport').innerHTML = reportHtml(report, state.pickMode);
    }
  };
}

/* ----- সব ব্যক্তিগত ডেটা (প্রধান পাতা) ----- */
async function renderPersonal() {
  const el = $('#view');
  if (!state.personal) {
    el.innerHTML = '<div class="card"><p><span class="spinner"></span> ফোল্ডারগুলো খুঁজে দেখা হচ্ছে…</p></div>';
    try {
      state.personal = await window.sohaj.scanPersonal();
    } catch {
      if (state.view !== 'personal') return;
      el.innerHTML = '<div class="card"><div class="notice notice-danger">' + icon('alert') +
        '<div>ফোল্ডারগুলো দেখা গেল না। আবার চেষ্টা করো।</div></div>' +
        '<div class="btn-row"><button class="btn btn-ghost" id="personalRetry">' +
        icon('refresh') + 'আবার দেখো</button></div></div>';
      const retry = $('#personalRetry');
      if (retry) retry.onclick = () => renderPersonal();
      return;
    }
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

  const osStay = isWin()
    ? '<h2>Windows থাকবে, শুধু তোমার ডেটা মুছবে</h2>' +
      '<p>এই পাতা দিয়ে তোমার ব্যক্তিগত ডেটা পরিষ্কার হবে। <strong>Windows আর বসানো অ্যাপগুলো থেকে যাবে</strong>, ' +
      'কম্পিউটার আগের মতোই চালু হবে। '
    : isMac()
      ? '<h2>macOS থাকবে, শুধু তোমার ডেটা মুছবে</h2>' +
        '<p>এই পাতা দিয়ে তোমার ব্যক্তিগত ডেটা পরিষ্কার হবে। <strong>macOS আর বসানো অ্যাপগুলো থেকে যাবে</strong>, ' +
        'কম্পিউটার আগের মতোই চালু হবে। '
      : '<h2>Linux Mint থাকবে, শুধু তোমার ডেটা মুছবে</h2>' +
        '<p>এই পাতা দিয়ে তোমার ব্যক্তিগত ডেটা পরিষ্কার হবে। <strong>Linux Mint আর বসানো অ্যাপগুলো ' +
        'থেকে যাবে</strong>, ল্যাপটপ আগের মতোই চালু হবে। ';
  el.innerHTML =
    '<div class="card">' + osStay +
    'যে ফোল্ডার খালি করতে চাও, টিক দাও। ' +
    'টিক না দিলে সেটা মুছবে না। ব্রাউজারের ইতিহাস বা সংরক্ষিত পাসওয়ার্ড মোছা হবে না।</p>' +
    '<div class="btn-row"><button class="btn btn-ghost" id="personalRescanBtn">' + icon('refresh') +
    'আবার খুঁজে দেখো</button></div></div>' +

    '<div class="card"><h2>১. আমার ফাইল ও ফোল্ডার</h2>' +
    '<p class="muted">টিক দেওয়া ফোল্ডারের ভেতরের সবকিছু মুছবে, ফোল্ডার নিজে থেকে যাবে।</p>' +
    '<table><thead><tr><th></th><th>ফোল্ডার</th><th class="num">জিনিস</th><th class="num">আকার</th></tr></thead>' +
    '<tbody>' + folderRows + '</tbody></table></div>' +

    '<div class="card"><h2>২. কীভাবে মুছবে?</h2>' +
    '<p class="muted">' + (isWin()
      ? 'ক্যাশ পরিষ্কার করতে চাইলে আলাদা “হালকা পরিষ্কার” পাতা ব্যবহার করো। ব্রাউজারের ইতিহাস বা পাসওয়ার্ড এই অ্যাপ মোছে না।'
      : 'Trash ও ক্যাশ পরিষ্কার করতে চাইলে আলাদা “হালকা পরিষ্কার” পাতা ব্যবহার করো। ব্রাউজারের ইতিহাস বা পাসওয়ার্ড এই অ্যাপ মোছে না।') + '</p>' +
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
      keepScroll(renderPersonal);
    };
  });
  $$('input[name="personalMode"]', el).forEach((radio) => {
    radio.onchange = () => { state.personalMode = radio.value; keepScroll(renderPersonal); };
  });
  const rescanBtn = $('#personalRescanBtn');
  if (state.personalRefreshing) {
    rescanBtn.disabled = true;
    rescanBtn.innerHTML = '<span class="spinner"></span> হালনাগাদ হচ্ছে…';
  }
  rescanBtn.onclick = async () => {
    if (state.personalRefreshing) return;
    state.personalRefreshing = true;
    renderPersonal();
    try {
      state.personal = await window.sohaj.scanPersonal();
      state.personalSelected = new Set(Array.from(state.personalSelected)
        .filter((id) => state.personal.folders.some((f) => f.id === id && f.childCount > 0)));
    } catch { /* keep the last honest figures */ }
    state.personalRefreshing = false;
    renderIfCurrent('personal', () => keepScroll(renderPersonal));
  };
  const delBtn = $('#personalDeleteBtn');
  delBtn.onclick = async () => {
    const lines = chosenFolders.map((f) =>
      '<li>' + esc(f.label) + ' — ' + fmtCount(f.itemCount) + 'টি জিনিস, ' + fmtSize(f.size) + '</li>');
    const ok = await confirmModal({
      title: permanent ? 'স্থায়ীভাবে মুছবে তো?'
        : isWin() ? 'Recycle Bin-এ ফেলবে তো?' : 'Trash-এ ফেলবে তো?',
      bodyHtml: '<p>এই ফোল্ডারগুলোর ভেতরের সবকিছু মুছবে (মোট ' + fmtSize(total) + '):</p>' +
        '<ul class="plain">' + lines.join('') + '</ul>' +
        '<p style="margin-top:10px">' + (isWin()
          ? 'Windows আর বসানো অ্যাপ থেকে যাবে।'
          : isMac() ? 'macOS আর বসানো অ্যাপ থেকে যাবে।'
          : 'Linux Mint আর বসানো অ্যাপ থেকে যাবে।') + '</p>' +
        (permanent
          ? '<div class="notice notice-danger">' + icon('alert') +
            '<div>স্থায়ীভাবে মোছা অংশ <strong>কিছুতেই ফেরত আনা যাবে না</strong>। ' +
            'আগে দরকারি জিনিস অন্য জায়গায় কপি (ব্যাকআপ) করে রাখো।</div></div>'
          : isWin()
            ? '<p style="margin-top:10px">Recycle Bin থেকে পরে ফেরত আনা যাবে।</p>'
            : isMac()
              ? '<p style="margin-top:10px">Trash থেকে পরে ফেরত আনা যাবে।</p>'
              : '<p style="margin-top:10px">“ফেরত আনা” পাতা থেকে পরে ফেরত আনা যাবে।</p>'),
      confirmLabel: permanent ? 'হ্যাঁ, মুছো'
        : isWin() ? 'হ্যাঁ, Recycle Bin-এ ফেলো' : 'হ্যাঁ, Trash-এ ফেলো',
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
    let report;
    try {
      report = await window.sohaj.deletePersonal({
        folderIds: chosenFolders.map((f) => f.id),
        mode: state.personalMode,
        confirmWord: permanent ? 'মুছো' : '',
        backupConfirmed: permanent ? true : false,
      });
      state.personal = await window.sohaj.scanPersonal();
      state.personalSelected.clear();
    } catch {
      report = { error: 'মোছা গেল না। আবার চেষ্টা করো।' };
    }
    await refreshStorage();
    if (state.view === 'personal') {
      renderPersonal();
      $('#personalReport').innerHTML = reportHtml(report, state.personalMode);
    }
  };
}

/* ----- ফেরত আনা (restore from Trash) ----- */
async function renderRestore(messageHtml) {
  if (messageHtml !== undefined) state.restoreMessage = messageHtml;
  const el = $('#view');
  if (state.restoreItems) {
    // Paint the last known list instantly; refresh behind it.
    paintRestore();
  } else {
    el.innerHTML = '<div class="card"><p><span class="spinner"></span> Trash-এর তালিকা আনা হচ্ছে…</p></div>';
  }
  let fresh;
  try {
    fresh = await window.sohaj.listRestore();
  } catch {
    if (!state.restoreItems && state.view === 'restore') {
      el.innerHTML = '<div class="card"><div class="notice notice-danger">' + icon('alert') +
        '<div>Trash-এর তালিকা আনা গেল না। আবার চেষ্টা করো।</div></div>' +
        '<div class="btn-row"><button class="btn btn-ghost" id="restoreRetry">' +
        icon('refresh') + 'আবার দেখো</button></div></div>';
      const retry = $('#restoreRetry');
      if (retry) retry.onclick = () => renderRestore();
    }
    return;
  }
  state.restoreItems = fresh;
  if (state.view === 'restore' && !state.restoreBusy) {
    keepScroll(paintRestore);
  }
}


/**
 * Windows/macOS restore page: the app tracks what it sent to the
 * Recycle Bin/Trash, but restoring happens there — no fake buttons.
 * The only action here is removing a record from this list.
 */
function paintRestoreManaged() {
  const el = $('#view');
  const items = state.restoreItems || [];
  const totalSize = items.reduce((s, i) => s + (i.size || 0), 0);
  let html = '';
  if (state.restoreMessage) html += state.restoreMessage;

  html += '<div class="card"><h2>' + (isWin() ? 'Recycle Bin-এ যা পাঠানো হয়েছে' : 'Trash-এ যা পাঠানো হয়েছে') + '</h2>' +
    '<p>' + (isWin()
      ? 'এই অ্যাপ দিয়ে Recycle Bin-এ ফেলা জিনিসের তালিকা এখানে থাকে। <strong>ফেরত আনতে হলে Recycle Bin খুলে সেখান থেকে ফেরত আনতে হবে</strong> — এই অ্যাপ থেকে সরাসরি ফেরত আনা যায় না। Recycle Bin খালি করলে জায়গা খালি হবে, তখন আর ফেরত আনা যাবে না।'
      : 'এই অ্যাপ দিয়ে Trash-এ ফেলা জিনিসের তালিকা এখানে থাকে। <strong>ফেরত আনতে হলে Trash খুলে সেখান থেকে ফেরত আনতে হবে</strong> — এই অ্যাপ থেকে সরাসরি ফেরত আনা যায় না। Trash খালি করলে জায়গা খালি হবে, তখন আর ফেরত আনা যাবে না।') +
    '</p></div>';

  if (!items.length) {
    html += '<div class="card"><div class="empty">' + icon('undo') +
      '<div class="empty-title">ফেরত আনার মতো কিছু নেই</div>' +
      '<p>' + (isWin()
        ? 'এই অ্যাপ দিয়ে Recycle Bin-এ ফেলা জিনিস এখানে দেখাবে।'
        : 'এই অ্যাপ দিয়ে Trash-এ ফেলা জিনিস এখানে দেখাবে।') + '</p>' +
      '</div></div>';
    el.innerHTML = html;
    return;
  }

  const rows = items.map((item) =>
    '<tr><td><div class="row-with-icon">' + iconTile('file') +
    '<div><div class="row-name">' + esc(item.name) + '</div>' +
    '<div class="muted small">আগের জায়গা: <span class="mono-path">' + esc(item.originalPath) + '</span></div>' +
    '<div class="muted small">মোছা হয়েছে ' + esc(fmtDate(item.deletedAt)) +
    (item.action ? ' · ' + esc(item.action) : '') + '</div>' +
    '</div></div></td>' +
    '<td class="num"><strong>' + fmtSize(item.size) + '</strong></td>' +
    '<td class="num"><div class="row-actions">' +
    '<button class="btn btn-ghost btn-small forget-btn" data-id="' + item.id + '">' +
    icon('x') + 'তালিকা থেকে সরাও</button></div></td></tr>').join('');

  html += '<div class="card"><p class="muted small">' +
    '“তালিকা থেকে সরাও” চাপলে শুধু এই তালিকার হিসাবটা মুছবে — ' +
    (isWin() ? 'Recycle Bin-এর জিনিস থেকে যাবে।' : 'Trash-এর জিনিস থেকে যাবে।') +
    '</p><table><thead><tr><th>জিনিস</th><th class="num">আকার</th><th class="num">কাজ</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>' +
    '<div class="total-bar"><span>মোট আকার</span><strong>' +
    fmtSize(totalSize) + '</strong></div></div>';

  el.innerHTML = html;
  $$('.forget-btn', el).forEach((btn) => {
    btn.onclick = async () => {
      if (state.restoreBusy) return;
      state.restoreBusy = true;
      try { await window.sohaj.forgetTrashed(btn.dataset.id); } catch { /* list refresh will tell */ }
      state.restoreBusy = false;
      state.restoreItems = null;
      renderIfCurrent('restore', () => renderRestore());
    };
  });
}

function paintRestore() {
  if (!state.platform.canRestoreInApp) {
    paintRestoreManaged();
    return;
  }
  const el = $('#view');
  const items = state.restoreItems || [];
  const messageHtml = state.restoreMessage;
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
    state.restoreMessage = htmlMsg;
    if (state.view === 'restore') renderRestore();
  }
  function errorHtml(msg) {
    return '<div class="notice notice-danger">' + icon('alert') + '<div>' + esc(msg) + '</div></div>';
  }
  function okHtml(msg) {
    return '<div class="notice notice-ok">' + icon('circleCheck') + '<div>' + msg + '</div></div>';
  }

  $$('.restore-btn', el).forEach((btn) => {
    btn.onclick = async () => {
      if (state.restoreBusy) return;
      state.restoreBusy = true;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> ফেরত আনা হচ্ছে…';
      let res;
      try {
        res = await window.sohaj.restoreItem(btn.dataset.id);
      } catch {
        res = { error: 'ফেরত আনা গেল না। আবার চেষ্টা করো।' };
      }
      state.restoreBusy = false;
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
      if (!ok || state.restoreBusy) return;
      state.restoreBusy = true;
      let res;
      try {
        res = await window.sohaj.permanentDeleteTrashed(btn.dataset.id);
      } catch {
        res = { error: 'মোছা গেল না। আবার চেষ্টা করো।' };
      }
      state.restoreBusy = false;
      await refreshStorage();
      if (res.error) showMessage(errorHtml(res.error));
      else showMessage(okHtml('<strong>' + esc(res.name) + '</strong> স্থায়ীভাবে মোছা হয়েছে। ' +
        fmtSize(res.freedSize) + ' জায়গা খালি হয়েছে।'));
    };
  });

  $$('.forget-btn', el).forEach((btn) => {
    btn.onclick = async () => {
      if (state.restoreBusy) return;
      state.restoreBusy = true;
      try { await window.sohaj.forgetTrashed(btn.dataset.id); } catch { /* list refresh will tell */ }
      state.restoreBusy = false;
      renderIfCurrent('restore', () => renderRestore());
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
    if (!ok || state.restoreBusy) return;
    state.restoreBusy = true;
    restoreAllBtn.disabled = true;
    restoreAllBtn.innerHTML = '<span class="spinner"></span> ফেরত আনা হচ্ছে…';
    let res;
    try {
      res = await window.sohaj.restoreAll();
    } catch {
      res = { restored: [], failed: [{ name: 'সবগুলো' }] };
    }
    state.restoreBusy = false;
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
    if (!ok || state.restoreBusy) return;
    state.restoreBusy = true;
    let res;
    try {
      res = await window.sohaj.permanentDeleteAllTrashed({ confirmWord: 'মুছো' });
    } catch {
      res = { error: 'মোছা গেল না। আবার চেষ্টা করো।' };
    }
    state.restoreBusy = false;
    await refreshStorage();
    if (res.error) showMessage(errorHtml(res.error));
    else showMessage(okHtml('<strong>' + fmtCount(res.deletedCount) + 'টি</strong> জিনিস স্থায়ীভাবে মোছা হয়েছে। ' +
      fmtSize(res.freedSize) + ' জায়গা খালি হয়েছে।'));
  };

  const clearBtn = $('#clearUnavailableBtn');
  if (clearBtn) clearBtn.onclick = async () => {
    if (state.restoreBusy) return;
    state.restoreBusy = true;
    try { await window.sohaj.clearUnavailableTrashed(); } catch { /* list refresh will tell */ }
    state.restoreBusy = false;
    renderIfCurrent('restore', () => renderRestore());
  };
}

/* ----- লুকানো ফাইল (hidden files) ----- */
const HIDDEN_CATEGORY_UI = {
  safe: { title: 'নিরাপদ ক্যাশ — পরিষ্কার করা যায়', icon: 'sparkles',
    badge: '<span class="badge badge-ok">' + 'নিরাপদে পরিষ্কার করা যায়</span>',
    intro: 'এগুলো অস্থায়ী ক্যাশ। পরিষ্কার করলে অ্যাপগুলো দরকারমতো আবার বানিয়ে নেবে — সিস্টেমের কোনো ক্ষতি হবে না।' },
  caution: { title: 'অ্যাপের ডেটা — সাবধান', icon: 'alert',
    badge: '<span class="badge badge-amber">সেটিং/লগইন যেতে পারে</span>',
    intro: 'এগুলোতে অ্যাপের সেটিং, লগইন বা নিজের ডেটা থাকতে পারে। সত্যিই দরকার না হলে মুছো না। মুছলে Trash-এ পাঠানোই নিরাপদ।' },
  unknown: { title: 'অজানা — নিশ্চিত না হলে রেখে দাও', icon: 'info',
    badge: '<span class="badge badge-soft">অজানা</span>',
    intro: 'এগুলো কীসের, অ্যাপ নিশ্চিত নয়। চিনতে না পারলে রেখে দাও — জায়গা খেলেও ভুল করে মোছার চেয়ে রাখা ভালো।' },
  protected: { title: 'গুরুত্বপূর্ণ — সুরক্ষিত (তালা দেওয়া)', icon: 'lock',
    badge: '<span class="badge badge-danger">মোছা যাবে না</span>',
    intro: 'এখানে চাবি, পাসওয়ার্ড আর সিস্টেম চালুর জিনিস থাকে। এগুলো মুছলে অ্যাকাউন্টে ঢোকা বা ল্যাপটপ চালু হওয়াই বন্ধ হয়ে যেতে পারে — তাই এই অ্যাপ থেকে মোছার কোনো উপায় রাখা হয়নি।' },
};

async function refreshHiddenInBackground() {
  if (state.hiddenRefreshing) return;
  state.hiddenRefreshing = true;
  try {
    const data = await window.sohaj.scanHidden(true);
    if (data && data.entries) state.hidden = data;
  } catch { /* keep the last honest figures */ }
  state.hiddenRefreshing = false;
  if (state.view === 'hidden' && !state.hiddenBusy && state.hidden) {
    keepScroll(() => paintHidden(state.hidden, false));
  }
}

async function renderHidden() {
  const el = $('#view');
  if (state.hidden) {
    // Instant: paint the last known list, refresh behind it.
    paintHidden(state.hidden, true);
    refreshHiddenInBackground();
    return;
  }
  el.innerHTML = '<div class="card"><p><span class="spinner"></span> লুকানো ফাইল খোঁজা হচ্ছে…</p></div>';
  // A cached scan from a previous session paints instantly too.
  try {
    const cached = await window.sohaj.scanHidden(false);
    if (cached && cached.entries && cached.entries.length) {
      state.hidden = cached;
      if (state.view === 'hidden') {
        paintHidden(cached, true);
        refreshHiddenInBackground();
      }
      return;
    }
  } catch { /* fall through to a fresh scan */ }
  let data;
  try {
    data = await window.sohaj.scanHidden(true);
  } catch (e) {
    if (state.view !== 'hidden') return;
    el.innerHTML = '<div class="card"><div class="notice notice-danger">' + icon('alert') +
      '<div>লুকানো ফাইল দেখা গেল না। আবার চেষ্টা করো।</div></div>' +
      '<div class="btn-row"><button class="btn btn-ghost" id="hiddenRetry">' +
      icon('refresh') + 'আবার দেখো</button></div></div>';
    const retry = $('#hiddenRetry');
    if (retry) retry.onclick = () => { state.hidden = null; renderHidden(); };
    return;
  }
  state.hidden = data;
  if (state.view !== 'hidden') return;
  paintHidden(data, false);
}

function paintHidden(data, refreshing) {
  const el = $('#view');

  const maxSize = Math.max(1, ...data.entries.map((e) => e.size));
  const freeNow = state.storage ? state.storage.free : null;
  let html = '';
  if (state.hiddenMessage) html += state.hiddenMessage;

  const hiddenHeading = isWin()
    ? 'AppData কতটা জায়গা খাচ্ছে?'
    : isMac() ? 'Library কতটা জায়গা খাচ্ছে?'
    : 'লুকানো ফাইল কতটা জায়গা খাচ্ছে?';
  const hiddenTotalLabel = isWin()
    ? 'মোট অ্যাপ ডেটা'
    : isMac() ? 'মোট অ্যাপ ডেটা' : 'মোট লুকানো ফাইল';
  html += '<div class="card"><h2>' + icon('eyeOff') + ' ' + hiddenHeading + '</h2>' +
    '<p>' + hiddenTotalLabel + ' <strong>' + fmtSize(data.totalSize) + '</strong>। ' +
    'এর মধ্যে নিরাপদে পরিষ্কার করা যায় <strong>' + fmtSize(data.safeSize) + '</strong>' +
    (freeNow != null
      ? ' — পরিষ্কার করলে খালি জায়গা ' + fmtSize(freeNow) + ' থেকে বেড়ে প্রায় ' +
        fmtSize(freeNow + data.safeSize) + ' হবে'
      : '') +
    '। বড়গুলো উপরে আছে। কোনো অ্যাপ খোলা থাকলে তার ক্যাশ পরিষ্কারের আগে অ্যাপটা বন্ধ করে নাও।</p>' +
    '<div class="btn-row"><button class="btn btn-ghost" id="hiddenRefresh">' +
    icon('refresh') + 'আবার দেখো</button>' +
    (refreshing
      ? '<span class="refreshing-note muted small"><span class="spinner"></span>' +
        'হালনাগাদ হচ্ছে… আগের হিসাব দেখানো হচ্ছে</span>'
      : '') +
    '</div></div>';

  if (!data.entries.length) {
    html += '<div class="card empty">' + icon('circleCheck') +
      '<div class="empty-title">' + (isLinux()
        ? 'কোনো লুকানো ফাইল পাওয়া যায়নি'
        : 'কোনো অ্যাপ ডেটা পাওয়া যায়নি') + '</div>' +
      '<p>জমে থাকা লুকানো ফাইল নেই — ল্যাপটপ পরিষ্কার আছে।</p></div>';
  }

  for (const category of ['safe', 'caution', 'unknown', 'protected']) {
    const items = data.entries.filter((e) => e.category === category);
    if (!items.length) continue;
    const ui = HIDDEN_CATEGORY_UI[category];
    const sectionSize = items
      .reduce((s, e) => s + (e.countedSize != null ? e.countedSize : e.size), 0);
    html += '<div class="card"><h2>' + icon(ui.icon) + ' ' + esc(ui.title) + '</h2>' +
      '<p class="muted">' + esc(ui.intro) + '</p>' +
      '<p class="muted small" style="margin-top:6px">এই ভাগে মোট প্রায় <strong>' +
      fmtSize(sectionSize) + '</strong> (' + fmtCount(items.length) + 'টি জিনিস)।</p>' +
      '<div class="hidden-list">';
    for (const item of items) {
      const pct = Math.max(1, Math.round((item.size / maxSize) * 100));
      let actions = '';
      if (item.container) {
        // Containers are awareness-only on every OS; children are
        // judged and removed one by one.
        actions = '<span class="protected-note">' + icon('lock') + 'ভেতরের অংশ আলাদা করে দেখো</span>';
      } else if (category === 'safe') {
        actions = '<button class="btn btn-primary btn-small" data-hidden-clean="' +
          esc(item.id) + '"' + (state.hiddenBusy || refreshing || item.size === 0 ? ' disabled' : '') + '>' +
          icon('sparkles') + 'পরিষ্কার করো</button>';
      } else if (category === 'caution' || category === 'unknown') {
        actions = '<button class="btn btn-ghost btn-small" data-hidden-trash="' +
          esc(item.id) + '"' + (state.hiddenBusy || refreshing ? ' disabled' : '') + '>' +
          icon('trash') + (isWin() ? 'Recycle Bin-এ ফেলো' : 'Trash-এ ফেলো') + '</button>' +
          '<button class="btn btn-danger-ghost btn-small" data-hidden-permanent="' +
          esc(item.id) + '"' + (state.hiddenBusy || refreshing ? ' disabled' : '') + '>' +
          icon('flame') + 'স্থায়ীভাবে মুছো</button>';
      } else {
        actions = '<span class="protected-note">' + icon('lock') + 'তালা দেওয়া</span>';
      }
      html += '<div class="hidden-row">' +
        '<div class="hidden-row-main">' +
          iconTile(item.icon || 'folder', category === 'protected' ? 'tile-muted' : '') +
          '<div class="hidden-row-text">' +
            '<div class="row-name">' + esc(item.label) + ' ' + ui.badge + '</div>' +
            '<div class="mono-path">' + esc(isWin()
              ? item.rel.split('/').join('\\')
              : '~/' + item.rel) + '</div>' +
            '<p class="hidden-desc">' + esc(item.description) + '</p>' +
            '<div class="size-bar"><div class="size-bar-fill" style="width:' + pct + '%"></div></div>' +
          '</div>' +
        '</div>' +
        '<div class="hidden-row-side">' +
          '<div class="hidden-size">' + fmtSize(item.size) + '</div>' +
          '<div class="row-actions">' + actions + '</div>' +
        '</div>' +
      '</div>';
    }
    html += '</div></div>';
  }

  el.innerHTML = html;
  $('#hiddenRefresh').onclick = () => {
    state.hiddenMessage = '';
    if (state.hidden) paintHidden(state.hidden, true);
    refreshHiddenInBackground();
  };

  const byId = (id) => data.entries.find((e) => e.id === id);

  async function doDelete(item, mode) {
    if (state.hiddenBusy) return;
    state.hiddenBusy = true;
    paintHidden(data, false);
    let report;
    try {
      report = await window.sohaj.deleteHidden({
        id: item.id, mode,
        confirmWord: mode === 'permanent' && item.category !== 'safe' ? 'মুছো' : undefined,
      });
    } catch (e) {
      report = { error: 'কাজটা করা গেল না। আবার চেষ্টা করো।' };
    }
    state.hiddenBusy = false;
    if (report.error) {
      state.hiddenMessage = '<div class="notice notice-danger">' + icon('alert') +
        '<div>' + esc(report.error) + '</div></div>';
    } else if (report.alreadyEmpty) {
      state.hiddenMessage = '<div class="notice notice-ok">' + icon('circleCheck') +
        '<div><strong>' + esc(item.label) + '</strong> আগেই খালি ছিল — পরিষ্কার করার কিছু নেই।</div></div>';
    } else {
      state.hiddenMessage = reportHtml(report, mode);
    }
    await refreshStorage();
    try {
      const fresh = await window.sohaj.scanHidden(true);
      if (fresh && fresh.entries) state.hidden = fresh;
    } catch { /* keep last figures; message already explains */ }
    if (state.view === 'hidden' && state.hidden) {
      keepScroll(() => paintHidden(state.hidden, false));
    }
  }

  $$('[data-hidden-clean]').forEach((btn) => {
    btn.onclick = async () => {
      const item = byId(btn.dataset.hiddenClean);
      if (!item) return;
      const ok = await confirmModal({
        title: 'ক্যাশ পরিষ্কার করবে তো?',
        bodyHtml: '<p><strong>' + esc(item.label) + '</strong> (' + fmtSize(item.size) +
          ') পরিষ্কার হবে। ফোল্ডারটা থাকবে, ভেতরের অস্থায়ী ফাইল মুছবে। ' +
          'অ্যাপগুলো দরকারমতো আবার বানিয়ে নেবে।</p>' +
          '<p style="margin-top:8px">সংশ্লিষ্ট অ্যাপ খোলা থাকলে আগে বন্ধ করে নাও — ' +
          'ব্যবহার হচ্ছে এমন ফাইল মোছা যাবে না, সেগুলো তালিকায় জানিয়ে দেওয়া হবে।</p>',
        confirmLabel: 'হ্যাঁ, পরিষ্কার করো',
      });
      if (ok) doDelete(item, 'permanent');
    };
  });
  $$('[data-hidden-trash]').forEach((btn) => {
    btn.onclick = async () => {
      const item = byId(btn.dataset.hiddenTrash);
      if (!item) return;
      const ok = await confirmModal({
        title: isWin() ? 'Recycle Bin-এ ফেলবে তো?' : 'Trash-এ ফেলবে তো?',
        bodyHtml: '<p><strong>' + esc(item.label) + '</strong> (' + fmtSize(item.size) +
          (isWin() ? ') Recycle Bin-এ যাবে।</p>' : ') Trash-এ যাবে।</p>') +
          '<p style="margin-top:8px">মনে রেখো: এতে অ্যাপের <strong>সেটিং বা লগইন চলে যেতে পারে</strong>। ' +
          (isWin()
            ? 'ভুল হলে Recycle Bin থেকে ফেরত আনা যাবে, যতক্ষণ Recycle Bin খালি না করো।</p>'
            : isMac()
              ? 'ভুল হলে Trash থেকে ফেরত আনা যাবে, যতক্ষণ Trash খালি না করো।</p>'
              : 'ভুল হলে “ফেরত আনা” পাতা থেকে ফেরত আনা যাবে, যতক্ষণ Trash খালি না করো।</p>'),
        confirmLabel: isWin() ? 'হ্যাঁ, Recycle Bin-এ ফেলো' : 'হ্যাঁ, Trash-এ ফেলো',
        danger: true,
      });
      if (ok) doDelete(item, 'trash');
    };
  });
  $$('[data-hidden-permanent]').forEach((btn) => {
    btn.onclick = async () => {
      const item = byId(btn.dataset.hiddenPermanent);
      if (!item) return;
      const ok = await confirmModal({
        title: 'স্থায়ীভাবে মুছবে তো?',
        bodyHtml: '<p><strong>' + esc(item.label) + '</strong> (' + fmtSize(item.size) +
          ') স্থায়ীভাবে মুছবে। <strong>ফেরত আনা যাবে না</strong>, আর অ্যাপের সেটিং/লগইনও চলে যেতে পারে।</p>',
        confirmLabel: 'হ্যাঁ, স্থায়ীভাবে মুছো',
        danger: true,
        requireWord: true,
      });
      if (ok) doDelete(item, 'permanent');
    };
  });
}


function appendUpdateLog(line) {
  if (state.updateLog[state.updateLog.length - 1] !== line) {
    state.updateLog.push(line);
  }
}
function appendAppsLog(line) {
  if (state.appsLog[state.appsLog.length - 1] !== line) {
    state.appsLog.push(line);
  }
}

/* ----- Mint আপডেট: সময়ের তালিকা (time schedule) ----- */
const UPDATE_STAGE_ORDER = ['refresh', 'download', 'install', 'verify'];

function estimateScheduleHtml(estimate, run) {
  if (!estimate) return '';
  const currentIdx = run && run.stage ? UPDATE_STAGE_ORDER.indexOf(run.stage) : -1;
  const finished = run && run.finishedSec != null;
  const rows = estimate.stages.map((stage, i) => {
    let stateClass = 'stage-todo';
    let marker = bnDigits(String(i + 1));
    if (finished || (currentIdx > i)) { stateClass = 'stage-done'; marker = '✓'; }
    else if (currentIdx === i) { stateClass = 'stage-current'; marker = '●'; }
    return '<li class="stage-row ' + stateClass + '">' +
      '<span class="stage-marker">' + marker + '</span>' +
      '<span class="stage-label">' + esc(stage.label) + '</span>' +
      '<span class="stage-time">' + fmtRange(stage.lowSec, stage.highSec) + '</span></li>';
  }).join('');

  let liveHtml = '';
  if (run && !finished) {
    const elapsed = Math.max(0, Math.round((Date.now() - run.startedAt) / 1000));
    let remaining = null;
    if (run.percent != null && run.percent >= 5 && run.percent < 100) {
      remaining = Math.max(5, Math.round(elapsed * (100 - run.percent) / run.percent));
    } else if (run.percent != null && run.percent >= 100) {
      remaining = 0;
    } else {
      remaining = Math.max(10, estimate.totalHighSec - elapsed);
    }
    liveHtml = '<div class="schedule-live">' +
      '<div><span class="muted">হয়ে গেছে</span><strong id="updateElapsed">' +
        fmtDuration(elapsed) + '</strong></div>' +
      '<div><span class="muted">আর লাগতে পারে</span><strong id="updateRemaining">' +
        'প্রায় ' + fmtDuration(remaining) + '</strong></div>' +
      (run.percent != null
        ? '<div><span class="muted">অগ্রগতি</span><strong id="updatePercent">' +
          bnDigits(String(run.percent)) + '%</strong></div>'
        : '') +
      '</div>' +
      (run.percent != null
        ? '<div class="storage-bar schedule-bar"><div class="storage-bar-fill" id="updatePercentBar" style="width:' +
          run.percent + '%"></div></div>'
        : '');
  } else if (finished) {
    liveHtml = '<div class="schedule-live"><div><span class="muted">মোট সময় লেগেছে</span>' +
      '<strong>' + fmtDuration(run.finishedSec) + '</strong></div></div>';
  }

  return '<div class="card schedule-card"><h2>' + icon('clock') + ' সময় কত লাগবে?</h2>' +
    '<p>মোট <strong>' + fmtRange(estimate.totalLowSec, estimate.totalHighSec) + '</strong> লাগতে পারে' +
    (estimate.downloadSize
      ? ' · ডাউনলোড হবে প্রায় <strong>' + fmtSize(estimate.downloadSize) + '</strong>'
      : ' · ডাউনলোডের আকার মাপা যায়নি, প্যাকেজের সংখ্যা থেকে হিসাব করা') +
    ' · ' + fmtCount(estimate.count) + 'টি প্যাকেজ।</p>' +
    '<ol class="stage-list">' + rows + '</ol>' +
    liveHtml +
    '<p class="muted small" style="margin-top:10px">' + esc(estimate.assumptions) + '</p></div>';
}

function stopUpdateTimer() {
  if (state.updateTimer) {
    clearInterval(state.updateTimer);
    state.updateTimer = null;
  }
}
function startUpdateTimer() {
  stopUpdateTimer();
  state.updateTimer = setInterval(() => {
    const run = state.updateRun;
    if (!run || run.finishedSec != null) { stopUpdateTimer(); return; }
    const elapsedEl = document.querySelector('#updateElapsed');
    if (!elapsedEl) return;
    const elapsed = Math.max(0, Math.round((Date.now() - run.startedAt) / 1000));
    elapsedEl.textContent = fmtDuration(elapsed);
    const remainingEl = document.querySelector('#updateRemaining');
    if (remainingEl && state.updateResult && state.updateResult.estimate) {
      const est = state.updateResult.estimate;
      let remaining;
      if (run.percent != null && run.percent >= 5 && run.percent < 100) {
        remaining = Math.max(5, Math.round(elapsed * (100 - run.percent) / run.percent));
      } else if (run.percent != null && run.percent >= 100) {
        remaining = 0;
      } else {
        remaining = Math.max(10, est.totalHighSec - elapsed);
      }
      remainingEl.textContent = 'প্রায় ' + fmtDuration(remaining);
    }
  }, 1000);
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
  if (!state.platform.canSystemUpdate) {
    // Windows/macOS manage system updates themselves. Honest note
    // with the real place to go — no fake update buttons.
    el.innerHTML = '<div class="card"><h2>' + icon('circleArrowUp') + ' ' +
      (isWin() ? 'Windows আপডেট Windows নিজেই সামলায়' : 'macOS আপডেট macOS নিজেই সামলায়') +
      '</h2><p>' + (isWin()
        ? 'MintKeeper Windows-এর সিস্টেম আপডেটে হাত দেয় না। আপডেট দেখতে <strong>Settings → Windows Update</strong>-এ যাও, সেখান থেকে “Check for updates” চাপো।'
        : 'MintKeeper macOS-এর সিস্টেম আপডেটে হাত দেয় না। আপডেট দেখতে <strong>System Settings → General → Software Update</strong>-এ যাও।') +
      '</p><p style="margin-top:8px">' +
      'এই অ্যাপের বাকি সব কাজ — পরিষ্কার করা, অ্যাপ ডেটা দেখা, জায়গার হিসাব — এখানেই করা যাবে।' +
      '</p></div>';
    return;
  }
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
            (state.platform.updateMode === 'apt'
              ? ')। এগুলো জোর করে বসানো হবে না — সিস্টেম নিজে ঠিক সময়ে দেবে।</div></div>'
              : ')। এগুলো জোর করে বসানো হবে না — Mint নিজে ঠিক সময়ে দেবে।</div></div>')
          : '') +
        '<div class="btn-row"><button class="btn btn-primary" id="installUpdatesBtn"' +
        (state.updateBusy ? ' disabled' : '') + '>' + icon('circleArrowUp') +
        'সব আপডেট দাও</button></div></div>';
    }
    resultHtml += rebootNoticeHtml(r.reboot);
  }

  const scheduleHtml = r && r.ok && r.count > 0
    ? estimateScheduleHtml(r.estimate, state.updateRun)
    : (state.updateRun && state.updateRun.finishedSec != null && r && r.estimate
      ? estimateScheduleHtml(r.estimate, state.updateRun) : '');
  const logCardHtml = state.updateLog.length
    ? '<div class="card"><h2>কাজের লগ</h2><pre class="update-log" id="updateLog">' +
      esc(state.updateLog.join('\n')) + '</pre></div>'
    : '';
  const logHtml = scheduleHtml && logCardHtml
    ? '<div class="update-work-grid">' + scheduleHtml + logCardHtml + '</div>'
    : scheduleHtml + logCardHtml;

  const aptMode = state.platform.updateMode === 'apt';
  el.innerHTML =
    '<div class="card"><h2>' + (aptMode
      ? 'সিস্টেমের আপডেট এই অ্যাপ থেকেই দাও'
      : 'Mint-এর আপডেট এই অ্যাপ থেকেই দাও') + '</h2>' +
    '<p>আপডেট আছে কিনা দেখতে নিচের বোতাম চাপো। আপডেট দিতে <strong>ইন্টারনেট লাগবে</strong>, ' +
    'আর সিস্টেমের নিজের পাসওয়ার্ডের জানালা আসবে — <strong>অ্যাপ তোমার পাসওয়ার্ড দেখে না, রাখেও না</strong>। ' +
    (aptMode
      ? 'সিস্টেমের নিজের নিয়ম মেনেই আপডেট হবে; যেগুলো আটকে রাখা হয়েছে সেগুলো জোর করে বসানো হবে না।</p>'
      : 'Mint-এর নিজের নিয়ম মেনেই আপডেট হবে; যেগুলো Mint আটকে রেখেছে সেগুলো জোর করে বসানো হবে না।</p>') +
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
    if (state.updateBusy) return;
    state.updateBusy = true;
    state.updateMessage = '';
    state.updateRun = null;
    state.updateLog = [refresh ? 'নতুন তালিকা আনা হচ্ছে…' : 'আপডেট খোঁজা হচ্ছে…'];
    renderUpdates();
    try {
      state.updateResult = await window.sohaj.checkUpdates({ refresh });
      // The log must agree with the status card: always end with a
      // clear final line, never a leftover "খোঁজা হচ্ছে…".
      updateCheckFinalLines(state.updateResult).forEach(appendUpdateLog);
    } catch (e) {
      state.updateMessage = '<div class="notice notice-danger">' + icon('alert') +
        '<div>আপডেট দেখা গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো।</div></div>';
      appendUpdateLog('খোঁজা শেষ হয়নি — আবার চেষ্টা করো।');
    } finally {
      state.updateBusy = false;
    }
    renderIfCurrent('updates', renderUpdates);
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
    if (!ok || state.updateBusy) return;
    state.updateBusy = true;
    state.updateMessage = '';
    state.updateLog = ['আপডেট শুরু হচ্ছে…'];
    state.updateRun = { startedAt: Date.now(), stage: 'refresh', percent: null, finishedSec: null };
    renderUpdates();
    startUpdateTimer();
    let result;
    try {
      result = await window.sohaj.installUpdates();
    } catch (e) {
      result = { ok: false, error: { message: 'আপডেট দেওয়া গেল না। নিচের লগ দেখো।' } };
    }
    state.updateBusy = false;
    stopUpdateTimer();
    if (state.updateRun) {
      state.updateRun.finishedSec = result.durationSec != null
        ? result.durationSec
        : Math.round((Date.now() - state.updateRun.startedAt) / 1000);
      state.updateRun.stage = 'verify';
      if (result.ok) state.updateRun.percent = 100;
    }
    if (result.ok) {
      state.updateMessage = '<div class="notice notice-ok">' + icon('circleCheck') +
        '<div><strong>আপডেট হয়ে গেছে।</strong> মোট সময় লেগেছে ' +
        fmtDuration(state.updateRun ? state.updateRun.finishedSec : 0) + '।' +
        (result.heldBack && result.heldBack.length
          ? ' ' + fmtCount(result.heldBack.length) + (state.platform.updateMode === 'apt'
            ? 'টি জিনিস আটকে রাখা হয়েছে, সেগুলো পরে আসবে।'
            : 'টি জিনিস Mint আটকে রেখেছে, সেগুলো পরে আসবে।')
          : '') +
        '</div></div>';
      // Refresh the list so the page shows the new state.
      const prevEstimate = state.updateResult ? state.updateResult.estimate : null;
      try {
        state.updateResult = await window.sohaj.checkUpdates({ refresh: false });
        if (prevEstimate && !state.updateResult.estimate) {
          state.updateResult.estimate = prevEstimate;
        }
      } catch { /* keep the success message */ }
    } else {
      state.updateMessage = '<div class="notice notice-danger">' + icon('alert') +
        '<div>' + esc(result.error ? result.error.message : 'আপডেট দেওয়া গেল না।') + '</div></div>';
      if (result.reboot && state.updateResult) state.updateResult.reboot = result.reboot;
    }
    appendUpdateLog(updateInstallFinalLine(result));
    await refreshStorage();
    renderIfCurrent('updates', renderUpdates);
  };
}

/* ----- অ্যাপ (installed apps + install catalog) ----- */
function sourceBadge(source) {
  if (source === 'flatpak') return '<span class="badge badge-flatpak">Flatpak</span>';
  if (source === 'snap') return '<span class="badge badge-snap">Snap</span>';
  if (source === 'windows') return '<span class="badge badge-soft">Windows</span>';
  if (source === 'mac') return '<span class="badge badge-soft">macOS</span>';
  return '<span class="badge badge-soft">সিস্টেম (APT)</span>';
}

function appsLogHtml() {
  if (!state.appsLog.length) return '';
  return '<div class="card"><h2>কাজের লগ</h2><pre class="update-log" id="appsLog">' +
    esc(state.appsLog.join('\n')) + '</pre></div>';
}
function scrollAppsLog() {
  const logEl = document.querySelector('#appsLog');
  if (logEl) logEl.scrollTop = logEl.scrollHeight;
}

function renderApps() {
  const el = $('#view');
  if (!state.platform.canInstallCatalog) state.appsTab = 'installed';
  const tab = state.appsTab;
  el.innerHTML =
    '<div class="tabs" role="tablist">' +
    '<button class="tab' + (tab === 'installed' ? ' active' : '') + '" data-apps-tab="installed">' +
      icon('layoutGrid') + 'বসানো অ্যাপ</button>' +
    (state.platform.canInstallCatalog
      ? '<button class="tab' + (tab === 'catalog' ? ' active' : '') + '" data-apps-tab="catalog">' +
        icon('plus') + 'নতুন অ্যাপ বসাও</button>'
      : '') +
    '</div>' +
    (state.appsMessage || '') +
    '<div id="appsBody"></div>' + appsLogHtml();
  $$('[data-apps-tab]', el).forEach((btn) => {
    btn.onclick = () => {
      state.appsTab = btn.dataset.appsTab;
      state.appsMessage = '';
      renderApps();
    };
  });
  scrollAppsLog();
  if (tab === 'installed') renderInstalledApps();
  else renderCatalog();
}

async function renderInstalledApps() {
  const body = $('#appsBody');
  if (!body) return;
  if (!state.installed) {
    body.innerHTML = '<div class="card"><p><span class="spinner"></span> বসানো অ্যাপের তালিকা আনা হচ্ছে…</p></div>';
    try {
      state.installed = await window.sohaj.listApps();
    } catch {
      if (state.view !== 'apps') return;
      body.innerHTML = '<div class="notice notice-danger">' + icon('alert') +
        '<div>অ্যাপের তালিকা আনা গেল না। আবার চেষ্টা করো।</div></div>' +
        '<div class="btn-row"><button class="btn btn-ghost" id="installedRetry">' +
        icon('refresh') + 'আবার দেখো</button></div>';
      const retry = $('#installedRetry');
      if (retry) retry.onclick = () => renderApps();
      return;
    }
    if (state.view !== 'apps' || state.appsTab !== 'installed') return;
    renderApps();
    return;
  }

  const data = state.installed;
  const query = state.installedSearch.trim().toLowerCase();
  let items = data.items.filter((i) => state.installedShowAll || i.isGui);
  if (query) {
    items = items.filter((i) =>
      i.name.toLowerCase().includes(query) ||
      i.packageName.toLowerCase().includes(query));
  }
  if (state.installedSort === 'name') {
    items = [...items].sort((a, b) => a.name.localeCompare(b.name));
  }
  const maxSize = Math.max(1, ...data.items.map((i) => i.sizeBytes || 0));
  const shown = items.slice(0, state.installedLimit);

  const rows = shown.map((item) => {
    const sizePct = item.sizeBytes ? Math.max(2, Math.round((item.sizeBytes / maxSize) * 100)) : 0;
    const bigBadge = item.sizeBytes >= 1024 ** 3
      ? ' <span class="badge badge-amber">বড় অ্যাপ</span>' : '';
    const action = item.protected
      ? '<span class="protected-note">' + icon('lock') + 'সিস্টেমের জরুরি অংশ</span>'
      : !state.platform.canUninstallInApp
        ? '<span class="muted small">' + (isWin()
          ? 'Settings থেকে সরাতে হবে'
          : 'Finder থেকে Trash-এ ফেলতে হবে') + '</span>'
        : '<button class="btn btn-danger-ghost btn-small uninstall-btn" data-key="' + esc(item.key) + '"' +
          (state.appsBusy ? ' disabled' : '') + '>' + icon('trash') + 'সরাও</button>';
    return '<tr><td><div class="row-with-icon">' + iconTile(item.isGui ? 'layoutGrid' : 'package') +
      '<div><div class="row-name">' + esc(item.name) + bigBadge + '</div>' +
      '<div class="muted small"><span class="mono-path">' + esc(item.packageName) + '</span>' +
      (item.version ? ' · সংস্করণ ' + esc(item.version) : '') + '</div>' +
      (item.sizeBytes
        ? '<div class="size-bar"><div class="size-bar-fill" style="width:' + sizePct + '%"></div></div>'
        : '') +
      '</div></div></td>' +
      '<td>' + sourceBadge(item.source) + '</td>' +
      '<td class="num"><strong>' + (item.sizeBytes == null ? 'জানা নেই' : fmtSize(item.sizeBytes)) + '</strong></td>' +
      '<td class="num">' + action + '</td></tr>';
  }).join('');

  const installedIntro = state.platform.canUninstallInApp
    ? '<p>মোট <strong>' + fmtCount(data.guiCount) + 'টি</strong> অ্যাপ চেনা যায় এমন, ' +
      'সব মিলিয়ে <strong>' + fmtCount(data.totalCount) + 'টি</strong> প্যাকেজ, ' +
      'মোট আকার প্রায় <strong>' + fmtSize(data.totalSize) + '</strong>। ' +
      'বড় অ্যাপগুলো ওপরে আছে। সরানোর আগে অ্যাপ দেখাবে আর কী কী যাবে আর কতটা জায়গা খালি হবে। ' +
      'সিস্টেমের জরুরি অংশ সরানো যাবে না — সেগুলোতে তালা দেওয়া আছে।</p>'
    : '<p>মোট <strong>' + fmtCount(data.totalCount) + 'টি</strong> অ্যাপ, ' +
      'মোট আকার প্রায় <strong>' + fmtSize(data.totalSize) + '</strong>। ' +
      'বড় অ্যাপগুলো ওপরে আছে। ' + (isWin()
        ? 'অ্যাপ সরাতে হলে <strong>Settings → Apps → Installed apps</strong> থেকে সরাতে হবে — এই অ্যাপ শুধু তালিকা আর আকার দেখায়।</p>'
        : 'অ্যাপ সরাতে হলে <strong>Finder-এ Applications ফোল্ডার থেকে অ্যাপটা Trash-এ ফেলতে হবে</strong> — এই অ্যাপ শুধু তালিকা আর আকার দেখায়।</p>');
  body.innerHTML =
    '<div class="card"><h2>বসানো অ্যাপ</h2>' + installedIntro +
    '<div class="toolbar">' +
      '<label class="search-box">' + icon('search') +
        '<input type="text" id="installedSearch" placeholder="অ্যাপ খুঁজো…" value="' +
        esc(state.installedSearch) + '"></label>' +
      (state.platform.canUninstallInApp
        ? '<div class="segmented">' +
          '<button class="' + (!state.installedShowAll ? 'active' : '') + '" id="showGuiBtn">চেনা অ্যাপ</button>' +
          '<button class="' + (state.installedShowAll ? 'active' : '') + '" id="showAllBtn">সব প্যাকেজ</button>' +
          '</div>'
        : '') +
      '<div class="segmented">' +
        '<button class="' + (state.installedSort === 'size' ? 'active' : '') + '" id="sortSizeBtn">বড় আগে</button>' +
        '<button class="' + (state.installedSort === 'name' ? 'active' : '') + '" id="sortNameBtn">নাম অনুযায়ী</button>' +
      '</div>' +
      '<button class="btn btn-ghost btn-small" id="appsRefreshBtn">' + icon('refresh') + 'আবার দেখো</button>' +
    '</div>' +
    (items.length
      ? '<table><thead><tr><th>অ্যাপ</th><th>কোথা থেকে</th><th class="num">আকার</th><th class="num">কাজ</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table>' +
        (items.length > shown.length
          ? '<div class="btn-row"><button class="btn btn-ghost btn-small" id="installedMoreBtn">' +
            'আরও দেখাও (' + fmtCount(items.length - shown.length) + 'টি বাকি)</button></div>'
          : '')
      : '<div class="empty">' + icon('search') +
        '<div class="empty-title">কিছু পাওয়া যায়নি</div>' +
        '<p>অন্য নামে খুঁজে দেখো, বা “সব প্যাকেজ” বেছে নাও।</p></div>') +
    '</div>';

  const searchInput = $('#installedSearch');
  searchInput.oninput = () => {
    state.installedSearch = searchInput.value;
    state.installedLimit = 100;
    debounce('installedSearch', () => {
      const pos = searchInput.selectionStart;
      keepScroll(renderInstalledApps);
      const again = $('#installedSearch');
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    });
  };
  const installedMore = $('#installedMoreBtn');
  if (installedMore) installedMore.onclick = () => {
    state.installedLimit += 100;
    keepScroll(renderInstalledApps);
  };
  const showGuiBtn = $('#showGuiBtn');
  if (showGuiBtn) showGuiBtn.onclick = () => { state.installedShowAll = false; keepScroll(renderInstalledApps); };
  const showAllBtn = $('#showAllBtn');
  if (showAllBtn) showAllBtn.onclick = () => { state.installedShowAll = true; keepScroll(renderInstalledApps); };
  $('#sortSizeBtn').onclick = () => { state.installedSort = 'size'; keepScroll(renderInstalledApps); };
  $('#sortNameBtn').onclick = () => { state.installedSort = 'name'; keepScroll(renderInstalledApps); };
  $('#appsRefreshBtn').onclick = () => {
    state.installed = null;
    state.catalog = null;
    renderApps();
  };

  $$('.uninstall-btn', body).forEach((btn) => {
    btn.onclick = () => uninstallFlow(btn.dataset.key);
  });
}

async function uninstallFlow(key) {
  if (state.appsBusy) return;
  const item = state.installed.items.find((i) => i.key === key);
  if (!item) return;
  state.appsBusy = true;
  state.appsMessage = '';
  renderIfCurrent('apps', renderApps);
  let sim;
  try {
    sim = await window.sohaj.simulateUninstall(key);
  } catch {
    sim = { ok: false, error: { message: 'সরানোর হিসাব দেখা গেল না। আবার চেষ্টা করো।' } };
  }
  if (!sim.ok) {
    state.appsBusy = false;
    state.appsMessage = '<div class="notice notice-danger">' + icon('alert') +
      '<div>' + esc(sim.error.message) + '</div></div>';
    appendAppsLog(item.name + ' সরানো শুরুই হয়নি — ওপরের বার্তা দেখো।');
    renderIfCurrent('apps', renderApps);
    return;
  }
  const alsoRemoved = (sim.removed || []).filter((n) => n !== item.packageName);
  const freed = sim.freedBytes != null ? sim.freedBytes : item.sizeBytes;
  const ok = await confirmModal({
    title: item.name + ' সরাবে তো?',
    bodyHtml: '<p><strong>' + esc(item.name) + '</strong> (' +
      (item.sizeBytes == null ? 'আকার জানা নেই' : fmtSize(item.sizeBytes)) + ') সরানো হবে।</p>' +
      (alsoRemoved.length
        ? '<p style="margin-top:8px">সাথে এই ' + fmtCount(alsoRemoved.length) +
          'টিও যাবে, কারণ এগুলো শুধু এই অ্যাপের জন্যই ছিল:</p>' +
          '<ul class="plain">' + alsoRemoved.slice(0, 12).map((n) => '<li>' + esc(n) + '</li>').join('') +
          (alsoRemoved.length > 12 ? '<li>আরও ' + fmtCount(alsoRemoved.length - 12) + 'টি…</li>' : '') + '</ul>'
        : '<p style="margin-top:8px">আর কিছু সরানো হবে না।</p>') +
      (freed != null
        ? '<p style="margin-top:8px">জায়গা খালি হবে প্রায় <strong>' + fmtSize(freed) + '</strong>।</p>'
        : '') +
      '<p style="margin-top:8px">তোমার নিজের ফাইল মুছবে না। সিস্টেমের পাসওয়ার্ডের জানালা আসতে পারে — ' +
      'অ্যাপ পাসওয়ার্ড দেখে না। পরে চাইলে “নতুন অ্যাপ বসাও” থেকে আবার বসানো যাবে।</p>',
    confirmLabel: 'হ্যাঁ, সরাও',
    danger: true,
  });
  if (!ok) {
    state.appsBusy = false;
    renderIfCurrent('apps', renderApps);
    return;
  }
  state.appsLog = [item.name + ' সরানো হচ্ছে…'];
  renderIfCurrent('apps', renderApps);
  let result;
  try {
    result = await window.sohaj.uninstallApp(key);
  } catch {
    result = { ok: false, error: { message: 'সরানো গেল না। নিচের লগ দেখো।' } };
  }
  state.appsBusy = false;
  state.installed = null;
  state.catalog = null;
  appendAppsLog(appActionFinalLine('uninstall', item.name, result));
  state.appsMessage = result.ok
    ? '<div class="notice notice-ok">' + icon('circleCheck') +
      '<div><strong>' + esc(item.name) + '</strong> সরানো হয়ে গেছে।</div></div>'
    : '<div class="notice notice-danger">' + icon('alert') +
      '<div>' + esc(result.error ? result.error.message : 'সরানো গেল না।') + '</div></div>';
  await refreshStorage();
  renderIfCurrent('apps', renderApps);
}

async function renderCatalog() {
  const body = $('#appsBody');
  if (!body) return;
  if (!state.catalog) {
    body.innerHTML = '<div class="card"><p><span class="spinner"></span> অ্যাপের তালিকা আনা হচ্ছে…</p></div>';
    try {
      state.catalog = await window.sohaj.listCatalog(state.lang);
    } catch {
      if (state.view !== 'apps') return;
      body.innerHTML = '<div class="notice notice-danger">' + icon('alert') +
        '<div>তালিকা আনা গেল না। আবার চেষ্টা করো।</div></div>' +
        '<div class="btn-row"><button class="btn btn-ghost" id="catalogRetry">' +
        icon('refresh') + 'আবার দেখো</button></div>';
      const retry = $('#catalogRetry');
      if (retry) retry.onclick = () => renderApps();
      return;
    }
    if (state.view !== 'apps' || state.appsTab !== 'catalog') return;
    renderApps();
    return;
  }

  const { categories, entries } = state.catalog;
  const query = state.catalogSearch.trim().toLowerCase();
  const filtered = entries.filter((entry) => {
    if (state.catalogCategory !== 'all' && entry.category !== state.catalogCategory) return false;
    if (!query) return true;
    const haystack = [entry.name, entry.package, entry.description,
      ...(entry.keywords || [])].join(' ').toLowerCase();
    return haystack.includes(query);
  });

  const chips = [{ id: 'all', label: 'সব', icon: 'layoutGrid' }, ...categories]
    .map((cat) => '<button class="chip' + (state.catalogCategory === cat.id ? ' active' : '') +
      '" data-cat="' + cat.id + '">' + icon(cat.icon || 'package') + esc(cat.label) + '</button>')
    .join('');

  const cards = filtered.slice(0, state.catalogLimit).map((entry) => {
    const cat = categories.find((c) => c.id === entry.category);
    const action = entry.installed
      ? '<span class="badge badge-ok">' + icon('check') + 'বসানো আছে</span>' +
        '<button class="btn btn-danger-ghost btn-small catalog-uninstall-btn" data-key="' +
        esc(entry.source + ':' + entry.package) + '"' +
        (state.appsBusy ? ' disabled' : '') + '>' + icon('trash') + 'সরাও</button>'
      : '<button class="btn btn-primary btn-small install-btn" data-id="' + entry.id + '"' +
        (state.appsBusy ? ' disabled' : '') + '>' + icon('download') + 'বসাও</button>';
    return '<div class="app-card">' +
      '<div class="app-card-head">' + iconTile(cat ? cat.icon : 'package') +
      '<div><div class="row-name">' + esc(entry.name) + '</div>' +
      '<div class="muted small">' + esc(cat ? cat.label : '') + '</div></div></div>' +
      '<p class="app-desc">' + esc(entry.description) + '</p>' +
      (entry.note ? '<p class="app-note">' + icon('info') + esc(entry.note) + '</p>' : '') +
      '<div class="app-card-foot">' + sourceBadge(entry.source) + action + '</div></div>';
  }).join('');

  body.innerHTML =
    '<div class="card"><h2>নতুন অ্যাপ বসাও — এক ক্লিকে</h2>' +
    '<p>পছন্দের অ্যাপে <strong>বসাও</strong> চাপলেই হবে, কোনো কমান্ড লিখতে হবে না। ' +
    'বসাতে ইন্টারনেট লাগবে, আর সিস্টেমের পাসওয়ার্ডের জানালা আসতে পারে — অ্যাপ পাসওয়ার্ড দেখে না। ' +
    'এটা বেছে বেছে সাজানো তালিকা: সফটওয়্যার ইঞ্জিনিয়ারদের দরকারি অ্যাপসহ ' +
    fmtCount(entries.length) + 'টি অ্যাপ আছে।</p>' +
    '<div class="toolbar">' +
      '<label class="search-box">' + icon('search') +
        '<input type="text" id="catalogSearch" placeholder="অ্যাপ খুঁজো — যেমন VS Code, Docker, গান…" value="' +
        esc(state.catalogSearch) + '"></label>' +
    '</div>' +
    '<div class="chips">' + chips + '</div>' +
    (filtered.length
      ? '<div class="app-grid">' + cards + '</div>' +
        (filtered.length > state.catalogLimit
          ? '<div class="btn-row"><button class="btn btn-ghost btn-small" id="catalogMoreBtn">' +
            'আরও দেখাও (' + fmtCount(filtered.length - state.catalogLimit) + 'টি বাকি)</button></div>'
          : '')
      : '<div class="empty">' + icon('search') +
        '<div class="empty-title">কিছু পাওয়া যায়নি</div>' +
        '<p>অন্য নামে খুঁজে দেখো।</p></div>') +
    '</div>';

  const searchInput = $('#catalogSearch');
  searchInput.oninput = () => {
    state.catalogSearch = searchInput.value;
    state.catalogLimit = 48;
    debounce('catalogSearch', () => {
      const pos = searchInput.selectionStart;
      keepScroll(renderCatalog);
      const again = $('#catalogSearch');
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    });
  };
  const catalogMore = $('#catalogMoreBtn');
  if (catalogMore) catalogMore.onclick = () => {
    state.catalogLimit += 48;
    keepScroll(renderCatalog);
  };
  $$('.chip', body).forEach((chip) => {
    chip.onclick = () => {
      state.catalogCategory = chip.dataset.cat;
      state.catalogLimit = 48;
      keepScroll(renderCatalog);
    };
  });
  $$('.install-btn', body).forEach((btn) => {
    btn.onclick = () => installFlow(btn.dataset.id);
  });
  $$('.catalog-uninstall-btn', body).forEach((btn) => {
    btn.onclick = async () => {
      // Uninstall needs the installed list (names, protection flags).
      if (!state.installed) {
        try { state.installed = await window.sohaj.listApps(); } catch { return; }
      }
      uninstallFlow(btn.dataset.key);
    };
  });
}

async function installFlow(id) {
  if (state.appsBusy) return;
  const entry = state.catalog.entries.find((e) => e.id === id);
  if (!entry) return;
  state.appsBusy = true;
  state.appsMessage = '';
  renderIfCurrent('apps', renderApps);
  let sim;
  try {
    sim = await window.sohaj.simulateInstall(id);
  } catch {
    sim = null;
  }
  const sizeLines = [];
  if (sim && sim.ok && sim.downloadBytes) {
    sizeLines.push('ডাউনলোড হবে প্রায় <strong>' + fmtSize(sim.downloadBytes) + '</strong>');
  }
  if (sim && sim.ok && sim.additionalBytes) {
    sizeLines.push('বসানোর পর জায়গা নেবে প্রায় <strong>' + fmtSize(sim.additionalBytes) + '</strong>');
  }
  const ok = await confirmModal({
    title: entry.name + ' বসাবে তো?',
    bodyHtml: '<p>' + esc(entry.description) + '</p>' +
      (sizeLines.length ? '<p style="margin-top:8px">' + sizeLines.join(' · ') + '।</p>' : '') +
      (entry.note ? '<p style="margin-top:8px">' + esc(entry.note) + '</p>' : '') +
      '<p style="margin-top:8px">ইন্টারনেট চালু রাখো। সিস্টেমের পাসওয়ার্ডের জানালা আসতে পারে — ' +
      'পাসওয়ার্ডটা সেখানেই দেবে, অ্যাপ দেখবে না। বসানো শেষ না হওয়া পর্যন্ত অ্যাপ বন্ধ কোরো না।</p>',
    confirmLabel: 'হ্যাঁ, বসাও',
  });
  if (!ok) {
    state.appsBusy = false;
    renderIfCurrent('apps', renderApps);
    return;
  }
  state.appsLog = [entry.name + ' বসানো হচ্ছে…'];
  renderIfCurrent('apps', renderApps);
  let result;
  try {
    result = await window.sohaj.installCatalogApp(id);
  } catch {
    result = { ok: false, error: { message: 'বসানো গেল না। নিচের লগ দেখো।' } };
  }
  state.appsBusy = false;
  state.installed = null;
  state.catalog = null;
  appendAppsLog(appActionFinalLine('install', entry.name, result));
  state.appsMessage = result.ok
    ? '<div class="notice notice-ok">' + icon('circleCheck') +
      '<div><strong>' + esc(entry.name) + '</strong> বসানো হয়ে গেছে। মেনুতে খুঁজলেই পাবে।' +
      (result.note ? '<br>' + esc(result.note) : '') + '</div></div>'
    : '<div class="notice notice-danger">' + icon('alert') +
      '<div>' + esc(result.error ? result.error.message : 'বসানো গেল না।') + '</div></div>';
  await refreshStorage();
  renderIfCurrent('apps', renderApps);
}

/* ----- কমান্ড শেখা (command reference) ----- */
async function renderCommands() {
  const el = $('#view');
  if (!state.commands) {
    el.innerHTML = '<div class="card"><p><span class="spinner"></span> কমান্ডের তালিকা আনা হচ্ছে…</p></div>';
    try {
      state.commands = await window.sohaj.listCommands(state.lang);
    } catch {
      if (state.view !== 'commands') return;
      el.innerHTML = '<div class="notice notice-danger">' + icon('alert') +
        '<div>তালিকা আনা গেল না। আবার চেষ্টা করো।</div></div>' +
        '<div class="btn-row"><button class="btn btn-ghost" id="commandsRetry">' +
        icon('refresh') + 'আবার দেখো</button></div>';
      const retry = $('#commandsRetry');
      if (retry) retry.onclick = () => renderCommands();
      return;
    }
    if (state.view !== 'commands') return;
  }

  const { categories, commands } = state.commands;
  const query = state.commandSearch.trim().toLowerCase();
  const filtered = commands.filter((cmd) => {
    if (state.commandCategory !== 'all' && cmd.category !== state.commandCategory) return false;
    if (!query) return true;
    const haystack = [cmd.command, cmd.meaning, cmd.example,
      ...(cmd.keywords || [])].join(' ').toLowerCase();
    return haystack.includes(query);
  });
  const shown = filtered.slice(0, state.commandLimit);

  const chips = [{ id: 'all', label: 'সব', icon: 'terminal' }, ...categories]
    .map((cat) => '<button class="chip' + (state.commandCategory === cat.id ? ' active' : '') +
      '" data-cmd-cat="' + cat.id + '">' + icon(cat.icon || 'terminal') + esc(cat.label) + '</button>')
    .join('');

  const rows = shown.map((cmd) => {
    const danger = cmd.danger === 'high'
      ? ' <span class="badge badge-danger">বিপজ্জনক</span>'
      : cmd.danger === 'medium'
        ? ' <span class="badge badge-amber">সাবধান</span>' : '';
    return '<div class="cmd-row">' +
      '<div class="cmd-main">' +
        '<div class="cmd-head"><code class="cmd-name">' + esc(cmd.command) + '</code>' + danger +
        '<button class="icon-btn copy-btn" data-copy="' + esc(cmd.example) +
          '" aria-label="উদাহরণ কপি করো" title="উদাহরণ কপি করো">' + icon('copy') + '</button></div>' +
        '<p class="cmd-meaning">' + esc(cmd.meaning) + '</p>' +
        '<code class="cmd-example">' + esc(cmd.example) + '</code>' +
        (cmd.warning
          ? '<p class="cmd-warning">' + icon('alert') + esc(cmd.warning) + '</p>'
          : '') +
      '</div></div>';
  }).join('');

  el.innerHTML =
    (isLinux() ? '' :
      '<div class="notice notice-info">' + icon('info') +
      '<div>এগুলো <strong>Linux-এর কমান্ড</strong> — শেখার জন্য রাখা হয়েছে। ' +
      'এই কম্পিউটারে এগুলো চলবে না।</div></div>') +
    '<div class="card"><h2>সবচেয়ে দরকারি ' + fmtCount(commands.length) + 'টি কমান্ড</h2>' +
    '<p>প্রতিটা কমান্ড কী কাজ করে, সহজ বাংলায়, উদাহরণসহ। এটা শেখার জায়গা — ' +
    'এখান থেকে কমান্ড চালানো যায় না, কপি করে টার্মিনালে বসাতে পারো। ' +
    'লাল “বিপজ্জনক” লেখা কমান্ডগুলো না বুঝে কখনো চালিয়ো না।</p>' +
    '<div class="toolbar">' +
      '<label class="search-box">' + icon('search') +
        '<input type="text" id="commandSearch" placeholder="কমান্ড বা কাজ খুঁজো — যেমন delete, মোছা, git…" value="' +
        esc(state.commandSearch) + '"></label>' +
    '</div>' +
    '<div class="chips">' + chips + '</div>' +
    (filtered.length
      ? '<div class="cmd-list">' + rows + '</div>' +
        (filtered.length > shown.length
          ? '<div class="btn-row"><button class="btn btn-ghost btn-small" id="commandMoreBtn">' +
            'আরও দেখাও (' + fmtCount(filtered.length - shown.length) + 'টি বাকি)</button></div>'
          : '')
      : '<div class="empty">' + icon('search') +
        '<div class="empty-title">কিছু পাওয়া যায়নি</div>' +
        '<p>অন্য শব্দে খুঁজে দেখো।</p></div>') +
    '</div>';

  const searchInput = $('#commandSearch');
  searchInput.oninput = () => {
    state.commandSearch = searchInput.value;
    state.commandLimit = 60;
    debounce('commandSearch', () => {
      const pos = searchInput.selectionStart;
      keepScroll(renderCommands);
      const again = $('#commandSearch');
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    });
  };
  const commandMore = $('#commandMoreBtn');
  if (commandMore) commandMore.onclick = () => {
    state.commandLimit += 60;
    keepScroll(renderCommands);
  };
  $$('.chip', el).forEach((chip) => {
    chip.onclick = () => {
      state.commandCategory = chip.dataset.cmdCat;
      state.commandLimit = 60;
      keepScroll(renderCommands);
    };
  });
  $$('.copy-btn', el).forEach((btn) => {
    btn.onclick = async () => {
      await window.sohaj.copyText(btn.dataset.copy);
      btn.innerHTML = icon('check');
      btn.classList.add('copied');
      setTimeout(() => {
        btn.innerHTML = icon('copy');
        btn.classList.remove('copied');
      }, 1400);
    };
  });
}

/* ----- পুরো ডিস্ক নির্দেশনা ----- */
function renderGuide() {
  $('#view').innerHTML =
    '<div class="card">' +
    '<h2>আগে সত্যি কথাটা জেনে নাও</h2>' +
    '<p>Linux Mint <strong>চলা অবস্থায়</strong> কোনো অ্যাপ সেই ডিস্কটাকেই পুরোপুরি খালি করতে পারে না — ' +
    'কারণ অ্যাপটা নিজেই ওই ডিস্ক থেকে চলছে। তাই MintKeeperে পুরো ডিস্ক মোছার কোনো বোতাম নেই, থাকলেও সেটা ভুয়া হতো।</p>' +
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
  let log;
  try {
    log = await window.sohaj.listLog();
  } catch {
    if (state.view !== 'log') return;
    el.innerHTML = '<div class="card"><div class="notice notice-danger">' + icon('alert') +
      '<div>ইতিহাস আনা গেল না। আবার চেষ্টা করো।</div></div>' +
      '<div class="btn-row"><button class="btn btn-ghost" id="logRetry">' +
      icon('refresh') + 'আবার দেখো</button></div></div>';
    const retry = $('#logRetry');
    if (retry) retry.onclick = () => renderLog();
    return;
  }
  if (state.view !== 'log') return;
  if (!log.length) {
    el.innerHTML = '<div class="card"><div class="empty">' + icon('history') +
      '<div class="empty-title">এখনো কোনো কাজ হয়নি</div>' +
      '<p>কিছু পরিষ্কার, মোছা বা ফেরত আনা হলে তার হিসাব এখানে থাকবে।</p></div></div>';
    return;
  }
  const modeLabels = {
    trash: isWin() ? 'Recycle Bin-এ ফেলা' : 'Trash-এ ফেলা',
    permanent: 'স্থায়ীভাবে মোছা',
    restore: 'ফেরত আনা',
    update: 'সিস্টেম আপডেট',
    install: 'অ্যাপ বসানো',
    uninstall: 'অ্যাপ সরানো',
  };
  const items = log.map((entry) => {
    const modeLabel = modeLabels[entry.mode] || entry.mode;
    let sizeLabel;
    if (entry.mode === 'trash') {
      sizeLabel = fmtSize(entry.movedSize) + (isWin() ? ' Recycle Bin-এ গেছে' : ' Trash-এ গেছে');
    }
    else if (entry.mode === 'restore') sizeLabel = fmtCount(entry.deletedCount) + 'টি ফেরত এসেছে';
    else if (entry.mode === 'update') sizeLabel = entry.failedCount ? 'আপডেট শেষ হয়নি' : 'আপডেট হয়ে গেছে';
    else if (entry.mode === 'install') sizeLabel = entry.failedCount ? 'বসানো হয়নি' : 'বসানো হয়ে গেছে';
    else if (entry.mode === 'uninstall') sizeLabel = entry.failedCount ? 'সরানো হয়নি' : 'সরানো হয়ে গেছে';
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
    try { await window.sohaj.clearLog(); } catch { /* refresh shows the truth */ }
    renderIfCurrent('log', renderLog);
  };
}

/* ---------- language (12 languages, lazy packs) ---------- */
function translateDom(root) {
  i18n.applyTo(root || document.body, state.langPack, state.lang);
}
let i18nObserver = null;
function startI18nObserver() {
  if (i18nObserver || typeof MutationObserver === 'undefined') return;
  i18nObserver = new MutationObserver((mutations) => {
    if (i18n.isApplying()) return;
    // Any fresh Bangla the app just rendered gets translated in place;
    // page state, scroll and focus are untouched.
    translateDom(document.body);
  });
  i18nObserver.observe(document.body, {
    childList: true, subtree: true, characterData: true,
  });
}
async function applyLang(code, rerender) {
  const next = i18n.isLang(code) ? code : 'bn';
  state.langPack = await i18n.loadPack(next);
  state.lang = next;
  const info = i18n.langInfo(next);
  document.documentElement.lang = info.locale;
  document.documentElement.dir = info.dir;
  const select = $('#langSelect');
  if (select) select.value = next;
  if (rerender) {
    // Catalog/command data is localized in the main process; refetch it
    // in the new language. Everything else re-renders from Bangla
    // source and the DOM translator paints the chosen language.
    state.catalog = null;
    state.commands = null;
    const v = VIEWS.find((x) => x.id === state.view);
    if (v) {
      $('#viewTitle').textContent = v.title;
      $('#viewSubtitle').textContent = v.subtitle;
    }
    renderStorage();
    ({ junk: renderJunk, partial: renderPartial, personal: renderPersonal,
       restore: renderRestore, hidden: renderHidden, apps: renderApps,
       updates: renderUpdates, commands: renderCommands,
       guide: renderGuide, log: renderLog })[state.view]();
  }
  translateDom(document.body);
}
function buildLangSelect() {
  const select = $('#langSelect');
  if (!select) return;
  select.innerHTML = i18n.LANGS.map((l) =>
    '<option value="' + l.code + '">' + esc(l.native) + '</option>').join('');
  select.value = state.lang;
  select.onchange = async () => {
    const code = select.value;
    try { localStorage.setItem('mintkeeper-lang', code); } catch { /* ignore */ }
    await applyLang(code, true);
    try { await window.sohaj.setLang(code); } catch { /* still applied */ }
  };
}

/* ---------- init ---------- */
function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = state.theme;
  const btn = $('#themeToggle');
  if (btn) {
    btn.innerHTML = icon(state.theme === 'dark' ? 'sun' : 'moon') +
      '<span>' + (state.theme === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড') + '</span>';
    btn.title = state.theme === 'dark' ? 'লাইট মোডে যাও' : 'ডার্ক মোডে যাও';
  }
}

async function init() {
  $('#brandIcon').innerHTML = icon('eraser');
  $('#shieldLine').innerHTML = icon('shieldCheck') + '<span>নিরাপদ নিয়ম</span>';
  $('#modalClose').innerHTML = icon('x');
  // Platform + honest capabilities from the main process, before
  // the nav is built so pages/labels match this OS.
  try {
    const info = await window.sohaj.info();
    if (info && info.platform) {
      state.platform = { ...state.platform, ...info };
    }
  } catch { /* Linux defaults keep the app usable */ }
  applyPlatformViews();
  $('#nav').innerHTML = visibleViews().map((v) => (v.group
    ? '<div class="nav-group">' + esc(v.group) + '</div>'
    : '<button data-view="' + v.id + '">' + icon(v.icon) + esc(v.label) + '</button>')).join('');
  $$('#nav button').forEach((b) => { b.onclick = () => setView(b.dataset.view); });
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const themeBtn = $('#themeToggle');
  if (themeBtn) {
    themeBtn.onclick = async () => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { await window.sohaj.setTheme(next); } catch { /* theme still applied */ }
    };
  }
  if (window.sohaj.getSettings) {
    try {
      const settings = await window.sohaj.getSettings();
      // Screenshot hook may force dark; a saved choice wins otherwise.
      if (document.documentElement.dataset.theme !== 'dark' || settings.theme === 'dark') {
        applyTheme(settings.theme);
      }
    } catch { /* default light */ }
  }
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
  if (window.sohaj.onUpdateProgress) {
    window.sohaj.onUpdateProgress((progress) => {
      if (!state.updateRun || state.updateRun.finishedSec != null) return;
      if (progress.stage) state.updateRun.stage = progress.stage;
      if (progress.percent != null) {
        state.updateRun.percent = Math.max(state.updateRun.percent || 0, progress.percent);
      }
      if (state.view === 'updates' && !modalOpen()) renderUpdates();
    });
  }
  if (window.sohaj.onAppsLog) {
    window.sohaj.onAppsLog((line) => {
      state.appsLog.push(line);
      if (state.appsLog.length > 500) state.appsLog = state.appsLog.slice(-500);
      const logEl = document.querySelector('#appsLog');
      if (logEl) {
        logEl.textContent = state.appsLog.join('\n');
        logEl.scrollTop = logEl.scrollHeight;
      }
    });
  }
  // Real-time: files changed on disk (here or in the file manager).
  if (window.sohaj.onLiveChanged) {
    window.sohaj.onLiveChanged(onLiveChanged);
  }
  buildLangSelect();
  startI18nObserver();
  // Saved language (settings file); localStorage only mirrors it for
  // the screenshot hook. Default stays Bangla for existing users.
  let savedLang = 'bn';
  try {
    const settings = await window.sohaj.getSettings();
    if (settings && i18n.isLang(settings.lang)) savedLang = settings.lang;
  } catch { /* default Bangla */ }
  try {
    const mirror = localStorage.getItem('mintkeeper-lang');
    if (mirror && i18n.isLang(mirror)) savedLang = mirror;
  } catch { /* ignore */ }
  if (savedLang !== 'bn') await applyLang(savedLang, false);
  setView('personal');
  translateDom(document.body);
}

document.addEventListener('DOMContentLoaded', init);
