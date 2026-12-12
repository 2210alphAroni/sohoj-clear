'use strict';
/**
 * Cross-platform logic: Windows/macOS/Linux capabilities, locations,
 * app-data categories, protected paths, trash behaviour selection,
 * page sets and update labelling — all with mocked platform fixtures
 * so they run on any host.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const platform = require('../src/core/platform');
const safety = require('../src/core/safety');
const locations = require('../src/core/locations');
const hidden = require('../src/core/hidden');
const trash = require('../src/core/trash');
const apps = require('../src/core/apps');
const updates = require('../src/core/updates');

const WIN_HOME = 'C:\\Users\\Roni';
const MAC_HOME = '/Users/roni';
const LINUX_HOME = '/home/roni';

test('platformInfo: honest capabilities per OS', () => {
  const linux = platform.platformInfo('linux', { hasMintupdate: true });
  assert.equal(linux.canRestoreInApp, true);
  assert.equal(linux.canSystemUpdate, true);
  assert.equal(linux.canInstallCatalog, true);
  assert.equal(linux.updateMode, 'mint');
  assert.equal(linux.trashName, 'Trash');

  const ubuntu = platform.platformInfo('linux', { hasMintupdate: false });
  assert.equal(ubuntu.updateMode, 'apt');

  const win = platform.platformInfo('win32');
  assert.equal(win.canRestoreInApp, false);
  assert.equal(win.canSystemUpdate, false);
  assert.equal(win.canInstallCatalog, false);
  assert.equal(win.canUninstallInApp, false);
  assert.equal(win.updateMode, 'managed');
  assert.equal(win.trashName, 'Recycle Bin');

  const mac = platform.platformInfo('darwin');
  assert.equal(mac.canRestoreInApp, false);
  assert.equal(mac.updateMode, 'managed');
  assert.equal(mac.trashName, 'Trash');

  assert.equal(platform.normalizePlatform('freebsd'), 'linux');
});

test('pageSet: guide is Linux-only, note pages stay everywhere', () => {
  assert.ok(platform.pageSet('linux').includes('guide'));
  for (const p of ['win32', 'darwin']) {
    const pages = platform.pageSet(p);
    assert.ok(!pages.includes('guide'), p);
    for (const id of ['personal', 'junk', 'partial', 'hidden',
      'restore', 'apps', 'updates', 'commands', 'log']) {
      assert.ok(pages.includes(id), p + ' ' + id);
    }
  }
});

test('updateMode: mint preferred, apt fallback, managed off Linux', () => {
  assert.equal(updates.updateMode('linux', () => true), 'mint');
  assert.equal(updates.updateMode('linux', () => false), 'apt');
  assert.equal(updates.updateMode('win32', () => true), 'managed');
  assert.equal(updates.updateMode('darwin', () => true), 'managed');
});

test('trash restore capability: Linux only', () => {
  assert.deepEqual(trash.restoreCapability('linux'),
    { canRestoreInApp: true, trashName: 'Trash' });
  assert.deepEqual(trash.restoreCapability('win32'),
    { canRestoreInApp: false, trashName: 'Recycle Bin' });
  assert.deepEqual(trash.restoreCapability('darwin'),
    { canRestoreInApp: false, trashName: 'Trash' });
});

test('personalFolders: same six everywhere, Movies on macOS', () => {
  const win = locations.personalFolders(WIN_HOME, null, 'win32');
  assert.deepEqual(win.map((f) => f.dir), [
    'C:\\Users\\Roni\\Desktop', 'C:\\Users\\Roni\\Documents',
    'C:\\Users\\Roni\\Downloads', 'C:\\Users\\Roni\\Pictures',
    'C:\\Users\\Roni\\Videos', 'C:\\Users\\Roni\\Music',
  ]);
  const mac = locations.personalFolders(MAC_HOME, null, 'darwin');
  assert.equal(mac.find((f) => f.id === 'videos').dir, '/Users/roni/Movies');
  assert.equal(mac.find((f) => f.id === 'documents').dir, '/Users/roni/Documents');
  // getPath falling back to home must never yield home itself.
  const fallback = locations.personalFolders(LINUX_HOME, () => LINUX_HOME, 'linux');
  assert.equal(fallback[0].dir, '/home/roni/Desktop');
});

test('junkLocations per OS', () => {
  const win = locations.junkLocations(WIN_HOME,
    { TEMP: 'C:\\Users\\Roni\\AppData\\Local\\Temp' }, 'win32');
  assert.deepEqual(win.map((j) => j.id),
    ['win-temp', 'win-inetcache', 'win-d3dcache', 'win-crashdumps']);
  assert.equal(win[1].dir,
    'C:\\Users\\Roni\\AppData\\Local\\Microsoft\\Windows\\INetCache');

  const mac = locations.junkLocations(MAC_HOME, {}, 'darwin');
  assert.deepEqual(mac.map((j) => j.dir), [
    '/Users/roni/.Trash', '/Users/roni/Library/Caches', '/Users/roni/Library/Logs',
  ]);

  const linux = locations.junkLocations(LINUX_HOME, {}, 'linux');
  assert.equal(linux[0].id, 'linux-trash');
  assert.ok(linux[0].alsoCleanDir.endsWith(path.join('Trash', 'info')));
});

test('checkProtected: Windows system, users, credentials, containers', () => {
  const opts = { home: WIN_HOME, platform: 'win32', env: {} };
  const prot = (p) => safety.checkProtected(p, opts).protected;
  assert.equal(prot('C:\\Windows\\System32\\kernel32.dll'), true);
  assert.equal(prot('C:\\Program Files\\Foo\\foo.exe'), true);
  assert.equal(prot('C:\\ProgramData\\Foo'), true);
  assert.equal(prot('C:\\Users\\Other\\Documents\\x.txt'), true);
  assert.equal(prot('C:\\Users\\Roni'), true);
  assert.equal(prot('C:\\'), true);
  assert.equal(prot('C:\\Users\\Roni\\AppData'), true);
  assert.equal(prot('C:\\Users\\Roni\\AppData\\Local'), true);
  assert.equal(prot('C:\\Users\\Roni\\NTUSER.DAT'), true);
  assert.equal(prot('C:\\Users\\Roni\\.ssh\\id_ed25519'), true);
  assert.equal(
    prot('C:\\Users\\Roni\\AppData\\Roaming\\Microsoft\\Credentials\\x'), true);
  // Judged children and personal files stay deletable.
  assert.equal(prot('C:\\Users\\Roni\\AppData\\Local\\Temp\\a.tmp'), false);
  assert.equal(
    prot('C:\\Users\\Roni\\AppData\\Local\\Microsoft\\Windows\\INetCache\\x'), false);
  assert.equal(prot('C:\\Users\\Roni\\Documents\\report.pdf'), false);
  // Case-insensitive, like Windows itself.
  assert.equal(prot('c:\\windows\\system32\\x.dll'), true);
});

test('checkProtected: macOS system, Library locks, /Applications rule', () => {
  const opts = { home: MAC_HOME, platform: 'darwin', env: {} };
  const prot = (p) => safety.checkProtected(p, opts).protected;
  assert.equal(prot('/System/Library/CoreServices/Finder.app'), true);
  assert.equal(prot('/Library/LaunchDaemons/com.x.plist'), true);
  assert.equal(prot('/usr/bin/ssh'), true);
  assert.equal(prot('/Users/other/Documents/x.txt'), true);
  assert.equal(prot('/Users/roni/Library'), true);
  assert.equal(prot('/Users/roni/Library/Keychains/login.keychain-db'), true);
  assert.equal(prot('/Users/roni/Library/Preferences/com.x.plist'), true);
  assert.equal(prot('/Applications'), true);
  // An app bundle may be moved to Trash (that is macOS uninstall);
  // caches and personal files are fine.
  assert.equal(prot('/Applications/Foo.app'), false);
  assert.equal(prot('/Users/roni/Library/Caches/com.x/cache.db'), false);
  assert.equal(prot('/Users/roni/Documents/report.pdf'), false);
});

test('hidden classifyRel: Windows AppData categories', () => {
  const c = (rel) => hidden.classifyRel(rel, 'win32').category;
  assert.equal(c('AppData/Local/Temp'), 'safe');
  assert.equal(c('AppData/Local/Microsoft/Windows/INetCache'), 'safe');
  assert.equal(c('AppData/Local/npm-cache'), 'safe');
  assert.equal(c('AppData/Local/Google/Chrome'), 'caution');
  assert.equal(c('AppData/Local/SomeApp'), 'caution');
  assert.equal(c('AppData/Roaming/SomeApp/data'), 'caution');
  assert.equal(c('AppData'), 'protected');
  assert.equal(c('AppData/Local'), 'protected');
  assert.equal(c('AppData/Local/Microsoft/Windows'), 'protected');
  assert.equal(c('AppData/Local/Microsoft/Windows/Explorer'), 'protected');
  assert.equal(c('AppData/Roaming/Microsoft/Credentials'), 'protected');
  assert.equal(c('NTUSER.DAT'), 'protected');
  assert.equal(c('.ssh'), 'protected');
  assert.equal(c('.some-tool'), 'unknown');
  assert.equal(c('Documents/secret'), 'protected');
  assert.equal(c('../Windows/System32'), 'protected');
});

test('hidden classifyRel: macOS Library categories', () => {
  const c = (rel) => hidden.classifyRel(rel, 'darwin').category;
  assert.equal(c('Library/Caches'), 'safe');
  assert.equal(c('Library/Logs'), 'safe');
  assert.equal(c('.Trash'), 'safe');
  assert.equal(c('Library/Developer/Xcode/DerivedData'), 'safe');
  assert.equal(c('Library/Mail'), 'caution');
  assert.equal(c('Library/Containers'), 'caution');
  assert.equal(c('Library/Application Support/Foo'), 'caution');
  assert.equal(c('Library/Fonts'), 'caution');
  assert.equal(c('Library'), 'protected');
  assert.equal(c('Library/Application Support'), 'protected');
  assert.equal(c('Library/Keychains'), 'protected');
  assert.equal(c('Library/Preferences/com.x.plist'), 'protected');
  assert.equal(c('.ssh/id_ed25519'), 'protected');
  assert.equal(c('.some-tool'), 'unknown');
  assert.equal(c('Documents/secret'), 'protected');
});

test('scanHidden + deleteHidden on a Windows-shaped home', async (t) => {
  const home = await fsp.mkdtemp(path.join(os.tmpdir(), 'mk-win-'));
  t.after(() => fsp.rm(home, { recursive: true, force: true }));
  const write = async (rel, bytes) => {
    const full = path.join(home, ...rel.split('/'));
    await fsp.mkdir(path.dirname(full), { recursive: true });
    await fsp.writeFile(full, Buffer.alloc(bytes));
  };
  await write('AppData/Local/Temp/junk.tmp', 1000);
  await write('AppData/Local/SomeApp/data.db', 2000);
  await write('AppData/Roaming/Microsoft/Credentials/cred', 10);
  await write('.ssh/id_ed25519', 10);

  const scan = await hidden.scanHidden(home, 'win32');
  assert.equal(scan.platform, 'win32');
  const byRel = new Map(scan.entries.map((e) => [e.rel, e]));
  assert.equal(byRel.get('AppData/Local/Temp').category, 'safe');
  assert.equal(byRel.get('AppData/Local/SomeApp').category, 'caution');
  assert.equal(byRel.get('.ssh').category, 'protected');
  assert.ok(scan.safeSize >= 1000);

  // Safe cache clears contents, folder stays.
  const report = await hidden.deleteHidden(
    hidden.idForRel('AppData/Local/Temp'),
    { home, platform: 'win32', mode: 'permanent', trashFn: async () => {} });
  assert.equal(report.error, undefined);
  assert.equal(fs.existsSync(path.join(home, 'AppData', 'Local', 'Temp')), true);
  assert.deepEqual(
    fs.readdirSync(path.join(home, 'AppData', 'Local', 'Temp')), []);

  // Containers and protected areas refuse, even when asked directly.
  const container = await hidden.deleteHidden(
    hidden.idForRel('AppData/Local'),
    { home, platform: 'win32', mode: 'permanent', trashFn: async () => {} });
  assert.ok(container.error);
  const keys = await hidden.deleteHidden(
    hidden.idForRel('.ssh'),
    { home, platform: 'win32', mode: 'permanent', trashFn: async () => {} });
  assert.ok(keys.error);
});

test('scanHidden on a macOS-shaped home', async (t) => {
  const home = await fsp.mkdtemp(path.join(os.tmpdir(), 'mk-mac-'));
  t.after(() => fsp.rm(home, { recursive: true, force: true }));
  const write = async (rel, bytes) => {
    const full = path.join(home, ...rel.split('/'));
    await fsp.mkdir(path.dirname(full), { recursive: true });
    await fsp.writeFile(full, Buffer.alloc(bytes));
  };
  await write('Library/Caches/com.x/cache.db', 3000);
  await write('Library/Application Support/Foo/data.db', 4000);
  await write('Library/Keychains/login.keychain-db', 10);
  await write('Library/Preferences/com.x.plist', 10);

  const scan = await hidden.scanHidden(home, 'darwin');
  const byRel = new Map(scan.entries.map((e) => [e.rel, e]));
  assert.equal(byRel.get('Library/Caches').category, 'safe');
  assert.equal(byRel.get('Library/Application Support/Foo').category, 'caution');
  assert.equal(byRel.get('Library/Keychains').category, 'protected');
  assert.equal(byRel.get('Library/Preferences').category, 'protected');
  assert.equal(byRel.get('Library').container, true);
  assert.ok(scan.safeSize >= 3000);
  // No double counting: Library container itself counts for nothing.
  assert.equal(byRel.get('Library').countedSize, 0);
});

test('Windows registry parsing: programs, sizes, filtering, dedupe', () => {
  const fixture = [
    'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Foo',
    '    DisplayName    REG_SZ    Foo App',
    '    DisplayVersion    REG_SZ    1.2.3',
    '    Publisher    REG_SZ    Foo Inc',
    '    EstimatedSize    REG_DWORD    0x10000',
    '',
    'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Foo2',
    '    DisplayName    REG_SZ    Foo App',
    '    DisplayVersion    REG_SZ    1.2.3',
    '    EstimatedSize    REG_DWORD    0x8000',
    '',
    'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\KB1',
    '    DisplayName    REG_SZ    Security Update for Windows (KB1)',
    '    ReleaseType    REG_SZ    Security Update',
    '',
    'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Sys',
    '    DisplayName    REG_SZ    System Thing',
    '    SystemComponent    REG_DWORD    0x1',
    '',
    'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\NoName',
    '    DisplayVersion    REG_SZ    9.9',
  ].join('\r\n');
  const programs = apps.parseWindowsUninstallRegistry(fixture);
  assert.equal(programs.length, 1);
  assert.equal(programs[0].name, 'Foo App');
  assert.equal(programs[0].sizeBytes, 0x10000 * 1024);

  const commands = apps.windowsRegistryCommands({ SystemRoot: 'C:\\Windows' });
  assert.equal(commands.length, 3);
  assert.equal(commands[0].cmd, 'C:\\Windows\\System32\\reg.exe');
  assert.deepEqual(commands[0].args.slice(0, 1), ['query']);
  assert.equal(commands[0].args[2], '/s');
});

test('listWindowsApps + listMacApps with injected IO', async () => {
  const fixture = [
    'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Bar',
    '    DisplayName    REG_SZ    Bar Tool',
    '    EstimatedSize    REG_DWORD    0x400',
  ].join('\n');
  const spawnFn = (cmd, args) => {
    const { EventEmitter } = require('node:events');
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => {};
    process.nextTick(() => {
      child.stdout.emit('data', Buffer.from(
        args[1].startsWith('HKCU') ? fixture : ''));
      child.emit('close', 0);
    });
    return child;
  };
  const win = await apps.listWindowsApps({
    spawnFn, env: { SystemRoot: 'C:\\Windows' },
  });
  assert.equal(win.items.length, 1);
  assert.equal(win.items[0].source, 'windows');
  assert.equal(win.items[0].key, 'win:0');

  const mac = await apps.listMacApps({
    home: MAC_HOME,
    appDirs: ['/Applications'],
    readdirFn: async () => ['Foo.app', 'Bar.app', 'readme.txt'],
    scanFn: async (p) => ({
      exists: true, size: p.includes('Foo') ? 5000 : 1000,
    }),
  });
  assert.equal(mac.items.length, 2);
  assert.equal(mac.items[0].name, 'Foo');
  assert.equal(mac.items[0].source, 'mac');
  assert.equal(mac.totalSize, 6000);
});

test('isSameOrUnder understands Windows paths', () => {
  assert.equal(safety.isSameOrUnder(
    'C:\\Users\\Roni\\Documents\\x', 'C:\\Users\\Roni', 'win32'), true);
  assert.equal(safety.isSameOrUnder(
    'C:\\Users\\Roni2\\x', 'C:\\Users\\Roni', 'win32'), false);
  assert.equal(safety.isSameOrUnder(
    'c:\\users\\roni\\x', 'C:\\Users\\Roni', 'win32'), true);
});
