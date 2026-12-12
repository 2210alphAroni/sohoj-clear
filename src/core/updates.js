'use strict';
/**
 * Linux Mint system updates, from inside the app.
 *
 * Safety rules:
 * - Fixed allowlist of commands only, spawned with argument arrays.
 *   No shell, no string interpolation, nothing from the renderer
 *   reaches a command line.
 * - Elevation happens only through pkexec's graphical password
 *   prompt. This app never asks for, sees, or stores the password.
 * - Mint's own tool (mintupdate-cli) is preferred so Mint's update
 *   policy and blacklist are respected. Plain apt is the fallback.
 * - No dist-upgrade/full-upgrade, no package removal. Held-back
 *   packages are reported, not forced.
 */
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const platformCore = require('./platform');

const PKEXEC = '/usr/bin/pkexec';
const APT = '/usr/bin/apt';
const APT_GET = '/usr/bin/apt-get';
const SYSTEMCTL = '/usr/bin/systemctl';
const MINTUPDATE_CANDIDATES = ['/usr/bin/mintupdate-cli', '/usr/local/bin/mintupdate-cli'];
const REBOOT_REQUIRED_FILE = '/var/run/reboot-required';
const REBOOT_PACKAGES_FILE = '/var/run/reboot-required.pkgs';

const COMMAND_ENV = {
  DEBIAN_FRONTEND: 'noninteractive',
  LANG: 'C.UTF-8',
  LC_ALL: 'C.UTF-8',
  PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
};

/**
 * Which update path applies: 'mint' (Mint's own tool, policy
 * respected), 'apt' (generic Ubuntu/Debian fallback when
 * mintupdate-cli is absent — the page is labelled generically), or
 * 'managed' (Windows/macOS update themselves; the app only explains
 * where, it never touches system updates there).
 */
function updateMode(platform, existsFn) {
  const plat = platformCore.normalizePlatform(platform);
  if (plat !== 'linux') return 'managed';
  return detectMintupdate(existsFn) ? 'mint' : 'apt';
}

/** Find mintupdate-cli if Mint's update tool is installed. */
function detectMintupdate(existsFn) {
  const exists = existsFn || fs.existsSync;
  for (const candidate of MINTUPDATE_CANDIDATES) {
    if (exists(candidate)) return candidate;
  }
  return null;
}

/**
 * The exact commands for each step. `tool` is 'mint' or 'apt'.
 * Every entry: { cmd, args } — nothing else is ever executed.
 */
function buildCommands(tool, mintupdatePath) {
  const refresh = { cmd: PKEXEC, args: [APT_GET, 'update'] };
  if (tool === 'mint') {
    const cli = mintupdatePath || MINTUPDATE_CANDIDATES[0];
    return {
      tool,
      refresh,
      // Listing needs no password; it reads the last refreshed lists.
      check: { cmd: cli, args: ['list'] },
      // Dry run only, to learn the download size when available.
      dryRun: { cmd: cli, args: ['upgrade', '-d', '-y'] },
      // -r refreshes the package lists first, -y answers yes.
      // Mint's policy/blacklist decides what is actually applied.
      install: { cmd: PKEXEC, args: [cli, 'upgrade', '-r', '-y'] },
    };
  }
  return {
    tool,
    refresh,
    check: { cmd: APT, args: ['list', '--upgradable'] },
    dryRun: { cmd: APT_GET, args: ['-s', 'upgrade'] },
    // Plain upgrade only: never dist-upgrade, never removes packages.
    install: {
      cmd: PKEXEC,
      args: [APT_GET, 'upgrade', '-y',
        '-o', 'Dpkg::Options::=--force-confdef',
        '-o', 'Dpkg::Options::=--force-confold'],
    },
  };
}

/**
 * Parse `mintupdate-cli list` output:
 *   package         mint-upgrade-info                             1.3.0
 *   security        firefox                                       133.0
 *   kernel          linux-6.8.0-151.151                           6.8.0-151.151
 * Columns: type, source package name, new version.
 */
function parseMintupdateList(output) {
  const updates = [];
  for (const line of String(output || '').split(/\r?\n/)) {
    const match = line.match(/^(package|security|kernel)\s+(\S+)\s+(\S+)\s*$/);
    if (!match) continue;
    updates.push({
      type: match[1],
      name: match[2],
      newVersion: match[3],
      currentVersion: null,
    });
  }
  return updates;
}

/**
 * Parse `apt list --upgradable` output:
 *   firefox/noble-updates 133.0 amd64 [upgradable from: 132.0]
 */
function parseAptUpgradable(output) {
  const updates = [];
  for (const line of String(output || '').split(/\r?\n/)) {
    const match = line.match(/^([^/\s]+)\/\S+\s+(\S+)\s+\S+\s+\[upgradable from:\s*([^\]]+)\]/);
    if (!match) continue;
    updates.push({
      type: 'package',
      name: match[1],
      newVersion: match[2],
      currentVersion: match[3].trim(),
    });
  }
  return updates;
}

/** "Need to get 1,651 MB of archives." → bytes, or null. */
function parseDownloadSize(output) {
  const match = String(output || '').match(/Need to get ([\d,.]+)\s*([kKMGT]?B)/);
  if (!match) return null;
  const value = parseFloat(match[1].replace(/,/g, ''));
  const unit = match[2];
  const multipliers = { B: 1, kB: 1000, KB: 1000, MB: 1000 ** 2, GB: 1000 ** 3, TB: 1000 ** 4 };
  if (!(unit in multipliers) || Number.isNaN(value)) return null;
  return Math.round(value * multipliers[unit]);
}

/** Packages apt kept back, from `apt-get -s upgrade` output. */
function parseHeldBack(output) {
  const lines = String(output || '').split(/\r?\n/);
  const held = [];
  let inSection = false;
  for (const line of lines) {
    if (/^The following packages have been kept back:/.test(line)) {
      inSection = true;
      continue;
    }
    if (inSection) {
      if (/^\s+\S/.test(line)) {
        held.push(...line.trim().split(/\s+/));
      } else {
        inSection = false;
      }
    }
  }
  return held;
}

/** Is a restart pending? Reads the standard flag file. */
function rebootRequired(existsFn, readFn) {
  const exists = existsFn || fs.existsSync;
  if (!exists(REBOOT_REQUIRED_FILE)) return { required: false, packages: [] };
  let packages = [];
  try {
    const read = readFn || ((p) => fs.readFileSync(p, 'utf8'));
    packages = read(REBOOT_PACKAGES_FILE).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  } catch {
    packages = [];
  }
  return { required: true, packages };
}

/**
 * Classify a failed command into a plain Bangla explanation.
 * Returns { kind, message } — kind is stable for the UI/tests.
 */
function classifyError(output, exitCode) {
  const text = String(output || '');
  if (exitCode === 126 || /Request dismissed|Not authorized|Authentication failure/i.test(text)) {
    return {
      kind: 'cancelled',
      message: 'পাসওয়ার্ডের জানালাটা বাতিল করা হয়েছে, তাই কাজটা হয়নি। আবার চেষ্টা করে সিস্টেমের পাসওয়ার্ডটা দাও। অ্যাপ তোমার পাসওয়ার্ড দেখে না, জানালাটা সিস্টেমের নিজের।',
    };
  }
  if (/Could not get lock|dpkg frontend lock|Unable to acquire the dpkg/i.test(text)) {
    return {
      kind: 'locked',
      message: 'অন্য একটা অ্যাপ এখন সফটওয়্যার বসানো/আপডেটের কাজ করছে (যেমন Update Manager বা Software Manager)। সেটা শেষ হলে বা বন্ধ করে আবার চেষ্টা করো।',
    };
  }
  if (/Temporary failure resolving|Failed to fetch|Network is unreachable|Could not resolve|Connection timed out/i.test(text)) {
    return {
      kind: 'network',
      message: 'ইন্টারনেটে যোগাযোগ করা যাচ্ছে না। Wi-Fi/ইন্টারনেট চালু আছে কিনা দেখে আবার চেষ্টা করো।',
    };
  }
  if (/No space left on device/i.test(text)) {
    return {
      kind: 'disk-full',
      message: 'ডিস্কে জায়গা শেষ হয়ে গেছে। কিছু ফাইল মুছে জায়গা খালি করে আবার চেষ্টা করো।',
    };
  }
  return {
    kind: 'failed',
    message: 'কাজটা শেষ করা যায়নি। নিচের লগে বিস্তারিত আছে — স্ক্রিনশট পাঠালে দেখে বলতে পারব কী হয়েছে।',
  };
}

/**
 * Run one fixed command, streaming output lines to onLine.
 * spawnFn is injectable so tests never run real apt/pkexec.
 */
function runCommand(command, options) {
  const opts = options || {};
  const spawnFn = opts.spawnFn || spawn;
  const timeoutMs = opts.timeoutMs || 10 * 60 * 1000;
  return new Promise((resolve) => {
    let child;
    try {
      child = spawnFn(command.cmd, command.args, {
        shell: false,
        env: { ...process.env, ...COMMAND_ENV },
      });
    } catch (e) {
      resolve({ code: -1, stdout: '', stderr: String(e.message || e), timedOut: false });
      return;
    }
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill('SIGTERM'); } catch { /* already gone */ }
    }, timeoutMs);

    function onData(chunk, isStderr) {
      const text = chunk.toString();
      if (isStderr) stderr += text; else stdout += text;
      if (opts.onLine) {
        for (const line of text.split(/\r?\n/)) {
          if (line.trim()) opts.onLine(line);
        }
      }
    }
    if (child.stdout) child.stdout.on('data', (c) => onData(c, false));
    if (child.stderr) child.stderr.on('data', (c) => onData(c, true));
    child.on('error', (e) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr: stderr + String(e.message || e), timedOut });
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ code: code == null ? -1 : code, stdout, stderr, timedOut });
    });
  });
}

function combinedOutput(result) {
  return (result.stdout || '') + '\n' + (result.stderr || '');
}

/**
 * Check for updates. With refresh=true the package lists are refreshed
 * first (pkexec password prompt); if that is cancelled we still list
 * from the last known lists and say so honestly.
 *
 * deps: { spawnFn, existsFn, readFn, onLine, now }
 */
async function checkUpdates(deps) {
  const d = deps || {};
  const mintupdatePath = detectMintupdate(d.existsFn);
  const tool = mintupdatePath ? 'mint' : 'apt';
  const commands = buildCommands(tool, mintupdatePath);
  let refreshError = null;

  if (d.refresh) {
    if (d.onLine) d.onLine('নতুন তালিকা আনা হচ্ছে… (পাসওয়ার্ডের জানালা আসতে পারে)');
    const refreshed = await runCommand(commands.refresh, {
      spawnFn: d.spawnFn, onLine: d.onLine, timeoutMs: 5 * 60 * 1000,
    });
    if (refreshed.code !== 0) {
      refreshError = classifyError(combinedOutput(refreshed), refreshed.code);
    }
  }

  const listed = await runCommand(commands.check, {
    spawnFn: d.spawnFn, onLine: d.onLine, timeoutMs: 2 * 60 * 1000,
  });
  if (listed.code !== 0) {
    return {
      ok: false, tool, updates: [], count: 0,
      checkedAt: (d.now ? d.now() : new Date()).toISOString(),
      refreshError,
      estimate: null,
      error: classifyError(combinedOutput(listed), listed.code),
      reboot: rebootRequired(d.existsFn, d.readFn),
    };
  }

  const updates = tool === 'mint'
    ? parseMintupdateList(listed.stdout)
    : parseAptUpgradable(listed.stdout);

  let downloadSize = null;
  let heldBack = [];
  if (updates.length) {
    const dry = await runCommand(commands.dryRun, {
      spawnFn: d.spawnFn, timeoutMs: 2 * 60 * 1000,
    });
    const dryOutput = combinedOutput(dry);
    downloadSize = parseDownloadSize(dryOutput);
    heldBack = parseHeldBack(dryOutput);
  }

  return {
    ok: true,
    tool,
    updates,
    count: updates.length,
    downloadSize,
    estimate: estimateUpdate({ count: updates.length, downloadSize }),
    heldBack,
    checkedAt: (d.now ? d.now() : new Date()).toISOString(),
    refreshError,
    error: null,
    reboot: rebootRequired(d.existsFn, d.readFn),
  };
}

/**
 * Install all updates through pkexec. Streams progress via onLine.
 * deps: { spawnFn, existsFn, readFn, onLine }
 */
async function installUpdates(deps) {
  const d = deps || {};
  const mintupdatePath = detectMintupdate(d.existsFn);
  const tool = mintupdatePath ? 'mint' : 'apt';
  const commands = buildCommands(tool, mintupdatePath);

  if (tool === 'apt') {
    // Refresh first so the upgrade uses fresh lists. Polkit usually
    // remembers the authorisation for a few minutes, so the second
    // prompt often does not appear.
    if (d.onLine) d.onLine('নতুন তালিকা আনা হচ্ছে…');
    const refreshed = await runCommand(commands.refresh, {
      spawnFn: d.spawnFn, onLine: d.onLine, timeoutMs: 5 * 60 * 1000,
    });
    if (refreshed.code !== 0) {
      return {
        ok: false, tool,
        error: classifyError(combinedOutput(refreshed), refreshed.code),
        reboot: rebootRequired(d.existsFn, d.readFn),
      };
    }
  }

  if (d.onLine) d.onLine('আপডেট বসানো হচ্ছে… ল্যাপটপ বন্ধ কোরো না, অ্যাপও বন্ধ কোরো না।');
  const onLine = (line) => {
    if (d.onLine) d.onLine(line);
    if (d.onProgress) {
      const progress = parseProgressLine(line);
      if (progress) d.onProgress(progress);
    }
  };
  const startedAt = Date.now();
  const result = await runCommand(commands.install, {
    spawnFn: d.spawnFn, onLine, timeoutMs: 60 * 60 * 1000,
  });
  const durationSec = Math.round((Date.now() - startedAt) / 1000);
  const output = combinedOutput(result);
  if (result.timedOut) {
    return {
      ok: false, tool, durationSec,
      error: { kind: 'timeout', message: 'আপডেটে অনেক বেশি সময় লেগে যাচ্ছিল, তাই থামানো হয়েছে। ইন্টারনেট দেখে আবার চেষ্টা করো।' },
      reboot: rebootRequired(d.existsFn, d.readFn),
    };
  }
  if (result.code !== 0) {
    return {
      ok: false, tool, durationSec,
      error: classifyError(output, result.code),
      reboot: rebootRequired(d.existsFn, d.readFn),
    };
  }
  return {
    ok: true,
    tool,
    durationSec,
    heldBack: parseHeldBack(output),
    error: null,
    reboot: rebootRequired(d.existsFn, d.readFn),
  };
}

/* ---------- time estimate & progress ----------
 * A clear-cut schedule so the user knows roughly how long the
 * update will take. It is an honest estimate, not a promise:
 * download time depends on internet speed, install time grows
 * with the number of packages.
 *
 * Assumptions (stated in the UI):
 * - Download speed somewhere between 2 and 10 MB/s.
 * - Installing takes roughly 6–20 seconds per package, plus a
 *   fixed overhead for triggers and configuration.
 */
const STAGES = [
  { id: 'refresh', label: 'তালিকা হালনাগাদ' },
  { id: 'download', label: 'ডাউনলোড' },
  { id: 'install', label: 'বসানো (ইনস্টল)' },
  { id: 'verify', label: 'শেষ যাচাই ও রিস্টার্ট লাগবে কিনা' },
];

function estimateUpdate(input) {
  const count = Math.max(0, Number(input && input.count) || 0);
  let size = input && input.downloadSize != null ? Number(input.downloadSize) : null;
  let sizeAssumed = false;
  if (size == null || Number.isNaN(size) || size < 0) {
    // No measured size: assume a typical package is a few MB and
    // widen the range; the UI says the size was not measured.
    size = count * 6 * 1000 * 1000;
    sizeAssumed = true;
  }
  const MB = 1000 * 1000;
  const stages = [
    { id: 'refresh', lowSec: 15, highSec: 60 },
    {
      id: 'download',
      lowSec: Math.max(5, Math.round(size / (10 * MB))),
      highSec: Math.max(15, Math.round(size / (2 * MB))),
    },
    {
      id: 'install',
      lowSec: 30 + count * 6,
      highSec: 60 + count * 20,
    },
    { id: 'verify', lowSec: 10, highSec: 40 },
  ].map((s) => ({
    ...s,
    label: (STAGES.find((x) => x.id === s.id) || {}).label || s.id,
  }));
  const totalLowSec = stages.reduce((sum, s) => sum + s.lowSec, 0);
  const totalHighSec = stages.reduce((sum, s) => sum + s.highSec, 0);
  return {
    count,
    downloadSize: input && input.downloadSize != null ? Number(input.downloadSize) : null,
    sizeAssumed,
    stages,
    totalLowSec,
    totalHighSec,
    assumptions: 'ইন্টারনেটের গতি অনুযায়ী ডাউনলোডের সময় বদলাতে পারে; ' +
      'প্যাকেজ বেশি হলে বসাতে সময় বেশি লাগে। এটা আনুমানিক হিসাব, ঠিকঠাক প্রতিশ্রুতি নয়।',
  };
}

/**
 * Read stage/progress from one line of apt/mintupdate output.
 * Returns { stage, percent } — percent is null when the line does
 * not carry a trustworthy number.
 */
function parseProgressLine(line) {
  const text = String(line || '');
  let stage = null;
  let percent = null;

  const pct = text.match(/(?:Progress:\s*\[\s*(\d{1,3})%|(\d{1,3})%\s*(?:done|complete)?\s*$)/i);
  if (pct) {
    const value = Number(pct[1] != null ? pct[1] : pct[2]);
    if (value >= 0 && value <= 100) percent = value;
  }

  if (/Reading package lists|Building dependency tree|Reading state information|নতুন তালিকা আনা হচ্ছে/i.test(text)) {
    stage = 'refresh';
  } else if (/^Get:\d+|^Hit:\d+|^Ign:\d+|Need to get|Downloading|ডাউনলোড/i.test(text)) {
    stage = 'download';
  } else if (/Fetched .* in |Download complete/i.test(text)) {
    stage = 'install';
  } else if (/^(Unpacking|Setting up|Preparing to unpack|Updating|Installing|আপডেট বসানো হচ্ছে)/i.test(text)) {
    stage = 'install';
  } else if (/Processing triggers for|ldconfig|initramfs|grub|man-db|desktop-file-utils|mime-support/i.test(text)) {
    stage = 'verify';
  }
  if (percent != null && !stage) stage = 'install';
  if (!stage && percent == null) return null;
  return { stage, percent };
}

/**
 * Estimated seconds remaining while an update runs.
 * With a real percent, scale from elapsed time; without one, fall
 * back to the pre-start estimate minus what has already passed.
 */
function remainingSeconds(input) {
  const elapsed = Math.max(0, Number(input && input.elapsedSec) || 0);
  const percent = input && input.percent != null ? Number(input.percent) : null;
  if (percent != null && percent >= 5 && percent < 100) {
    return Math.max(5, Math.round(elapsed * (100 - percent) / percent));
  }
  if (percent != null && percent >= 100) return 0;
  const high = Number(input && input.estimateHighSec) || 0;
  if (high > 0) return Math.max(10, Math.round(high - elapsed));
  return null;
}

/** Restart the laptop (fixed command, confirm happens in the UI). */
async function restartLaptop(deps) {
  const d = deps || {};
  const result = await runCommand(
    { cmd: SYSTEMCTL, args: ['reboot'] },
    { spawnFn: d.spawnFn, timeoutMs: 30 * 1000 },
  );
  return { ok: result.code === 0 };
}

module.exports = {
  updateMode,
  PKEXEC,
  APT,
  APT_GET,
  SYSTEMCTL,
  REBOOT_REQUIRED_FILE,
  detectMintupdate,
  buildCommands,
  parseMintupdateList,
  parseAptUpgradable,
  parseDownloadSize,
  parseHeldBack,
  rebootRequired,
  classifyError,
  combinedOutput,
  runCommand,
  checkUpdates,
  installUpdates,
  STAGES,
  estimateUpdate,
  parseProgressLine,
  remainingSeconds,
  restartLaptop,
};
