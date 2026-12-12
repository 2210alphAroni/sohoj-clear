'use strict';
/**
 * Hidden files/folders in the home directory: what they are, how
 * much space they eat, and what may safely be removed.
 *
 * Four categories, decided here in the main process — never by the
 * renderer:
 * - 'safe'      rebuildable cache. Contents may be cleared.
 * - 'caution'   app data/config. May hold settings or logins;
 *               removable only with explicit warnings.
 * - 'protected' keys, passwords, shell startup files and the
 *               container folders themselves. Locked: this app will
 *               never delete them, whatever the renderer asks.
 * - 'unknown'   anything else hidden. Treated at most like caution,
 *               never suggested for deletion.
 *
 * The point is that cleaning hidden files can never break the
 * operating system or lock the user out of their own accounts.
 */
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const safety = require('./safety');

const CATEGORIES = {
  safe: { label: 'নিরাপদ ক্যাশ', badge: 'নিরাপদে পরিষ্কার করা যায়' },
  caution: { label: 'অ্যাপের ডেটা — সাবধান', badge: 'সেটিং/লগইন যেতে পারে' },
  protected: { label: 'গুরুত্বপূর্ণ — সুরক্ষিত', badge: 'তালা দেওয়া, মোছা যাবে না' },
  unknown: { label: 'অজানা', badge: 'নিশ্চিত না হলে রেখে দাও' },
};

/** Relative paths that are always protected (exact, or under them). */
const PROTECTED_REL = [
  '.ssh', '.gnupg', '.pki', '.password-store',
  '.local/share/keyrings', '.local/share/gvfs-metadata',
  '.electrum', '.bitcoin', '.ethereum',
];
/** Container folders: protected themselves, children judged singly. */
const CONTAINER_REL = ['.config', '.local', '.local/share', '.var', '.var/app'];
/** Shell startup files: deleting them can break the user's shell. */
const PROTECTED_FILES = [
  '.bashrc', '.bash_profile', '.bash_login', '.bash_logout',
  '.profile', '.zshrc', '.zprofile', '.xprofile', '.xsessionrc',
  '.pam_environment', '.dmrc', '.ICEauthority', '.Xauthority',
];

/**
 * Curated known areas. clearContents=true means the folder stays and
 * only what is inside is removed (caches). Everything else is removed
 * as a whole entry (caution/unknown), to Trash by default.
 */
const KNOWN = [
  // --- safe caches ---
  { rel: '.cache', category: 'safe', clearContents: true, icon: 'sparkles',
    label: 'সব অ্যাপের ক্যাশ (.cache)',
    description: 'নানা অ্যাপের অস্থায়ী ক্যাশ। মুছলে অ্যাপগুলো দরকারমতো আবার বানিয়ে নেবে। কোনো অ্যাপ খোলা থাকলে আগে বন্ধ করে নাও।' },
  { rel: '.local/share/Trash', category: 'safe', clearContents: true, icon: 'trash',
    label: 'Trash (মুছে ফেলা ফাইল)',
    description: 'Trash-এ ফেলে রাখা ফাইল। এখান থেকে পরিষ্কার করলে আর ফেরত আনা যাবে না।' },
  { rel: '.npm/_cacache', category: 'safe', clearContents: true, icon: 'package',
    label: 'npm ডাউনলোড ক্যাশ',
    description: 'Node.js প্যাকেজের ডাউনলোড ক্যাশ। মুছলে দরকারে আবার ডাউনলোড হবে।' },
  { rel: '.yarn/cache', category: 'safe', clearContents: true, icon: 'package',
    label: 'Yarn ডাউনলোড ক্যাশ',
    description: 'Yarn প্যাকেজের ক্যাশ। মুছলে দরকারে আবার ডাউনলোড হবে।' },
  { rel: '.gradle/caches', category: 'safe', clearContents: true, icon: 'package',
    label: 'Gradle ক্যাশ',
    description: 'Android/Java বিল্ডের ক্যাশ। পরের বিল্ডে আবার তৈরি হবে, প্রথমবার একটু সময় বেশি লাগতে পারে।' },
  { rel: '.m2/repository', category: 'safe', clearContents: true, icon: 'package',
    label: 'Maven ডাউনলোড ক্যাশ',
    description: 'Java লাইব্রেরির ডাউনলোড ক্যাশ। মুছলে দরকারে আবার ডাউনলোড হবে।' },
  // --- caution: app data / profiles ---
  { rel: '.mozilla', category: 'caution', icon: 'globe',
    label: 'Firefox-এর প্রোফাইল (.mozilla)',
    description: 'Firefox-এর বুকমার্ক, ইতিহাস, সেটিং আর সংরক্ষিত লগইন এখানে থাকে। মুছলে Firefox একদম নতুনের মতো হয়ে যাবে।' },
  { rel: '.thunderbird', category: 'caution', icon: 'messageCircle',
    label: 'Thunderbird-এর মেইল (.thunderbird)',
    description: 'Thunderbird-এর মেইল অ্যাকাউন্ট আর নামানো মেইল এখানে থাকে। মুছলে অ্যাকাউন্ট আবার বসাতে হবে।' },
  { rel: '.vscode', category: 'caution', icon: 'code',
    label: 'VS Code-এর এক্সটেনশন (.vscode)',
    description: 'VS Code-এর বসানো এক্সটেনশন এখানে থাকে। মুছলে এক্সটেনশনগুলো আবার বসাতে হবে।' },
  { rel: '.steam', category: 'caution', icon: 'gamepad2',
    label: 'Steam-এর ডেটা (.steam)',
    description: 'Steam-এর লগইন আর নামানো গেমের ডেটা থাকতে পারে। মুছলে গেম আবার ডাউনলোড করতে হতে পারে।' },
  { rel: '.wine', category: 'caution', icon: 'box',
    label: 'Wine-এর ডেটা (.wine)',
    description: 'Wine দিয়ে বসানো Windows অ্যাপ আর তাদের ফাইল এখানে থাকে। মুছলে সেগুলো চলে যাবে।' },
  { rel: '.docker', category: 'caution', icon: 'server',
    label: 'Docker-এর সেটিং (.docker)',
    description: 'Docker-এর লগইন আর সেটিং এখানে থাকে। মুছলে আবার লগইন করতে হবে।' },
  { rel: '.cargo', category: 'caution', icon: 'package',
    label: 'Rust-এর টুল (.cargo)',
    description: 'Rust-এর বসানো টুল আর ডাউনলোড ক্যাশ। মুছলে Rust-এর টুল আবার বসাতে হতে পারে।' },
  { rel: '.rustup', category: 'caution', icon: 'package',
    label: 'Rust কম্পাইলার (.rustup)',
    description: 'Rust কম্পাইলার নিজে এখানে থাকে। মুছলে Rust আর চলবে না, আবার বসাতে হবে।' },
  { rel: '.local/lib', category: 'caution', icon: 'layers',
    label: 'নিজে বসানো লাইব্রেরি (.local/lib)',
    description: 'নিজের জন্য বসানো Python/অন্যান্য লাইব্রেরি থাকতে পারে। মুছলে কিছু স্ক্রিপ্ট/অ্যাপ চলা বন্ধ হতে পারে।' },
  { rel: '.local/bin', category: 'caution', icon: 'terminal',
    label: 'নিজে বসানো প্রোগ্রাম (.local/bin)',
    description: 'নিজে বসানো ছোট প্রোগ্রাম/স্ক্রিপ্ট এখানে থাকে। মুছলে সেগুলো আর চলবে না।' },
  { rel: '.var/app', category: 'caution', container: true, icon: 'box',
    label: 'Flatpak অ্যাপের ডেটা (.var/app)',
    description: 'Flatpak অ্যাপগুলোর নিজস্ব ডেটা ও ক্যাশ। ভেতরের প্রতিটা অ্যাপ আলাদা করে নিচে দেখানো হয়েছে।',
    containerNote: true },
  // --- protected containers (shown, locked) ---
  { rel: '.config', category: 'protected', container: true, icon: 'wrench',
    label: 'সব অ্যাপের সেটিং (.config)',
    description: 'প্রায় সব অ্যাপের সেটিং এখানে থাকে। পুরোটা মোছা যাবে না — দরকার হলে ভেতরের নির্দিষ্ট অ্যাপের ফোল্ডার আলাদা করে দেখো।',
    containerNote: true },
  { rel: '.local', category: 'protected', container: true, icon: 'folder',
    label: 'নিজস্ব ডেটার মূল ফোল্ডার (.local)',
    description: 'অ্যাপের ডেটা, Trash আর নিজে বসানো জিনিসের মূল জায়গা। পুরোটা মোছা যাবে না — ভেতরের অংশগুলো আলাদা করে দেখানো হয়েছে।',
    containerNote: true },
];

const KNOWN_EXPLANATIONS = {
  '.gnome': 'GNOME ডেস্কটপের পুরনো সেটিং।',
  '.kde': 'KDE অ্যাপের সেটিং/ডেটা।',
  '.java': 'Java অ্যাপের সেটিং/ক্যাশ।',
  '.android': 'Android SDK/এমুলেটরের ডেটা। মুছলে এমুলেটর আবার বানাতে হবে।',
  '.gradle': 'Gradle বিল্ড টুলের ডেটা ও ক্যাশ।',
  '.m2': 'Maven-এর ডেটা ও ডাউনলোড ক্যাশ।',
  '.npm': 'npm-এর ডেটা ও ডাউনলোড ক্যাশ।',
  '.nvm': 'Node.js-এর নানা সংস্করণ এখানে থাকে। মুছলে Node আবার বসাতে হবে।',
  '.pyenv': 'Python-এর নানা সংস্করণ এখানে থাকে।',
  '.rbenv': 'Ruby-এর নানা সংস্করণ এখানে থাকে।',
  '.cache': 'অ্যাপের অস্থায়ী ক্যাশ।',
  '.local': 'অ্যাপের নিজস্ব ডেটা।',
  '.config': 'অ্যাপের সেটিং।',
  '.var': 'Flatpak অ্যাপের ডেটা।',
};

function idForRel(rel) {
  return 'hidden-' + Buffer.from(rel, 'utf8').toString('base64url');
}
function relForId(id) {
  if (typeof id !== 'string' || !id.startsWith('hidden-')) return null;
  try {
    return Buffer.from(id.slice('hidden-'.length), 'base64url').toString('utf8');
  } catch {
    return null;
  }
}

/**
 * Classify one home-relative hidden path. Pure logic, no disk access,
 * so the rules are unit-testable and identical for scan and delete.
 */
function classifyRel(rel) {
  const clean = String(rel || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
  if (!clean || clean.startsWith('../') || clean === '..' || path.isAbsolute(clean)) {
    return { category: 'protected', reason: 'এই জায়গাটা সুরক্ষিত।' };
  }
  const parts = clean.split('/');
  if (!parts[0].startsWith('.')) {
    return { category: 'protected', reason: 'এটা লুকানো ফাইল নয়, এই পাতা থেকে মোছা যাবে না।' };
  }
  if (PROTECTED_FILES.includes(clean)) {
    return { category: 'protected', reason: 'এটা শেল/লগইন চালুর ফাইল — মুছলে লগইন বা টার্মিনালে সমস্যা হতে পারে।' };
  }
  for (const p of PROTECTED_REL) {
    if (clean === p || clean.startsWith(p + '/')) {
      return { category: 'protected', reason: 'এখানে চাবি/পাসওয়ার্ডের মতো গোপন জিনিস থাকে — মুছলে অ্যাকাউন্টে ঢোকা বন্ধ হয়ে যেতে পারে।' };
    }
  }
  if (CONTAINER_REL.includes(clean)) {
    return { category: 'protected', reason: 'এটা মূল ফোল্ডার — পুরোটা মোছা যাবে না, ভেতরের অংশ আলাদা করে দেখো।' };
  }
  const known = KNOWN.find((k) => k.rel === clean);
  if (known) return { category: known.category, known };
  // Children of the config/data containers are app data: caution.
  if (clean.startsWith('.config/') || clean.startsWith('.local/share/') ||
      clean.startsWith('.var/app/')) {
    return { category: 'caution' };
  }
  if (clean.startsWith('.cache/')) return { category: 'safe' };
  return { category: 'unknown' };
}


async function listNames(dir) {
  try {
    return await fsp.readdir(dir);
  } catch {
    return [];
  }
}

/**
 * Scan hidden entries in home. Returns entries sorted largest-first
 * within the whole list, plus totals. Container entries (.config,
 * .local, .var/app) are shown for size/awareness but excluded from
 * totals so nothing is double-counted with their children.
 */
async function scanHidden(home) {
  const seen = new Map(); // rel -> entry skeleton
  const add = (rel, extra) => {
    if (!rel || seen.has(rel)) return;
    const { category, known, reason } = classifyRel(rel);
    seen.set(rel, {
      id: idForRel(rel),
      rel,
      name: path.basename(rel),
      path: path.join(home, rel),
      category,
      clearContents: Boolean(known && known.clearContents),
      container: Boolean((known && known.container) || CONTAINER_REL.includes(rel)),
      icon: (known && known.icon) || 'folder',
      label: (known && known.label) || rel,
      description: (known && known.description) ||
        KNOWN_EXPLANATIONS[rel] ||
        (category === 'protected'
          ? (reason || 'গুরুত্বপূর্ণ জিনিস — এই অ্যাপ থেকে মোছা যাবে না।')
          : category === 'caution'
            ? 'কোনো অ্যাপের সেটিং/ডেটা হতে পারে। মুছলে সেই অ্যাপের সেটিং বা লগইন যেতে পারে।'
            : 'এটা কীসের, অ্যাপ নিশ্চিত নয়। নিশ্চিত না হলে রেখে দাও।'),
      protectedReason: category === 'protected' ? (reason || null) : null,
      ...(extra || {}),
    });
  };

  // Curated areas + protected spots (only when they exist).
  for (const k of KNOWN) {
    if (fs.existsSync(path.join(home, k.rel))) add(k.rel);
  }
  for (const rel of [...PROTECTED_REL, ...PROTECTED_FILES]) {
    if (fs.existsSync(path.join(home, rel))) add(rel);
  }
  // Children of containers = per-app data.
  for (const parent of ['.config', '.local/share', '.var/app']) {
    for (const name of await listNames(path.join(home, parent))) {
      add(parent + '/' + name);
    }
  }
  // Every other top-level hidden entry.
  for (const name of await listNames(home)) {
    if (name.startsWith('.') && name !== '.' && name !== '..') add(name);
  }

  // Overlapping entries (.config + .config/<app>, .npm +
  // .npm/_cacache, .local + .local/share/Trash, …) must not each
  // re-walk the same tree — on a real home that duplicate walking
  // was why this page felt slow. Measure deepest entries first;
  // an ancestor then scans only the remainder (its listed children
  // excluded) and adds their known sizes back.
  const skeletons = Array.from(seen.values());
  const depthOf = (rel) => rel.split('/').length;
  const results = new Map(); // rel -> measured entry
  const depths = [...new Set(skeletons.map((e) => depthOf(e.rel)))]
    .sort((a, b) => b - a);
  for (const depth of depths) {
    const wave = skeletons.filter((e) => depthOf(e.rel) === depth);
    let cursor = 0;
    async function scanWorker() {
      while (cursor < wave.length) {
        const entry = wave[cursor];
        cursor += 1;
        const descendants = skeletons.filter(
          (other) => other.rel.startsWith(entry.rel + '/'));
        // Only the shallowest descendants need excluding; deeper
        // ones are inside them and already counted in their size.
        const shallow = descendants.filter((d) => !descendants.some(
          (other) => other !== d && d.rel.startsWith(other.rel + '/')));
        const exclude = new Set(shallow.map((d) => d.path));
        const scan = await safety.scanPath(entry.path, { exclude });
        if (!scan.exists) continue;
        let size = scan.size;
        let itemCount = scan.itemCount;
        for (const child of shallow) {
          const childResult = results.get(child.rel);
          if (childResult) {
            size += childResult.size;
            itemCount += childResult.itemCount;
          }
        }
        results.set(entry.rel, {
          ...entry, size, itemCount, isDirectory: scan.isDirectory,
        });
      }
    }
    // Bounded entry concurrency; scanPath parallelises inside too.
    await Promise.all([scanWorker(), scanWorker(), scanWorker(), scanWorker()]);
  }
  const entries = Array.from(results.values());
  entries.sort((a, b) => b.size - a.size);

  // Totals without double counting: containers never count, and an
  // entry that contains another listed entry only counts the part
  // outside that child (e.g. .npm counts everything except the
  // separately listed .npm/_cacache). countedSize is that share.
  const listed = entries.filter((e) => !e.container);
  for (const entry of entries) {
    if (entry.container) { entry.countedSize = 0; continue; }
    const childBytes = listed
      .filter((other) => other !== entry && other.rel.startsWith(entry.rel + '/'))
      .reduce((sum, other) => sum + other.size, 0);
    entry.countedSize = Math.max(0, entry.size - childBytes);
  }
  const sum = (list) => list.reduce((s, e) => s + e.countedSize, 0);
  return {
    entries,
    totalSize: sum(listed),
    safeSize: sum(listed.filter((e) => e.category === 'safe')),
    cautionSize: sum(listed.filter((e) => e.category === 'caution')),
    protectedSize: sum(listed.filter((e) => e.category === 'protected')),
    unknownSize: sum(listed.filter((e) => e.category === 'unknown')),
    scannedAt: new Date().toISOString(),
  };
}

/**
 * Delete one hidden entry by id. The id is resolved back to a
 * home-relative path and re-classified here; protected entries are
 * refused even if the renderer asks. Safe caches clear their
 * contents (folder kept); caution/unknown entries are removed whole
 * (Trash by default in the UI, permanent only with typed confirm
 * enforced by the caller/main process).
 *
 * opts: { home, appDirs, trashFn, mode: 'trash'|'permanent' }
 */
async function deleteHidden(id, opts) {
  const rel = relForId(id);
  if (!rel) return { error: 'তথ্য ঠিকমতো পাঠানো হয়নি।' };
  const { category, known, reason } = classifyRel(rel);
  if (category === 'protected') {
    return { error: reason || 'এটা সুরক্ষিত — এই অ্যাপ থেকে মোছা যাবে না।' };
  }
  const target = path.join(opts.home, rel);
  // The resolved target must stay inside home (no ../ escapes, and
  // realpath/symlink checks happen again in safety.deleteTargets).
  if (!safety.isSameOrUnder(safety.realPath(target), safety.realPath(opts.home))) {
    return { error: 'এই জায়গাটা সুরক্ষিত।' };
  }
  const clearContents = category === 'safe' && Boolean(known && known.clearContents);
  let targets;
  if (clearContents) {
    targets = await safety.listChildren(target);
    // Trash has files/ + info/; clearing both keeps them in sync.
    if (rel === '.local/share/Trash') {
      targets = [];
      for (const sub of ['files', 'info']) {
        targets.push(...await safety.listChildren(path.join(target, sub)));
      }
    }
    if (!targets.length) {
      return {
        deleted: [], failed: [], freedSize: 0, movedSize: 0,
        entry: { rel, category, label: known.label },
        alreadyEmpty: true,
      };
    }
  } else {
    targets = [target];
  }
  const mode = category === 'safe' ? 'permanent' : (opts.mode === 'permanent' ? 'permanent' : 'trash');
  const report = await safety.deleteTargets(targets, mode, opts);
  return {
    ...report,
    entry: { rel, category, label: (known && known.label) || rel },
  };
}

module.exports = {
  CATEGORIES,
  PROTECTED_REL,
  CONTAINER_REL,
  PROTECTED_FILES,
  KNOWN,
  idForRel,
  relForId,
  classifyRel,
  scanHidden,
  deleteHidden,
};
