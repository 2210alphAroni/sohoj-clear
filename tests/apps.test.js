'use strict';
/**
 * Installed-apps / install / uninstall tests with a mock runner.
 * No real apt, dpkg, flatpak, snap or pkexec ever runs here.
 */
const test = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('node:events');
const apps = require('../src/core/apps');

function mockSpawn(responses) {
  const calls = [];
  const queue = [...responses];
  const spawnFn = (cmd, args) => {
    calls.push({ cmd, args: [...args] });
    const key = cmd + ' ' + args.join(' ');
    const idx = queue.findIndex((r) => key.includes(r.match));
    const response = idx >= 0
      ? queue.splice(idx, 1)[0]
      : { code: 0, stdout: '', stderr: '' };
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => {};
    process.nextTick(() => {
      if (response.stdout) child.stdout.emit('data', Buffer.from(response.stdout));
      if (response.stderr) child.stderr.emit('data', Buffer.from(response.stderr));
      child.emit('close', response.code == null ? 0 : response.code);
    });
    return child;
  };
  return { spawnFn, calls };
}

const DPKG_OUT = [
  'firefox\t133.0\t310000\tno\toptional\tweb\tamd64\tii ',
  'libreoffice\t24.2.7\t1400000\tno\toptional\teditors\tamd64\tii ',
  'systemd\t255.4\t16000\tyes\timportant\tadmin\tamd64\tii ',
  'cinnamon\t6.4.6\t38000\tno\toptional\tx11\tamd64\tii ',
  'linux-image-6.8.0-51-generic\t6.8.0-51.52\t120000\tno\toptional\tkernel\tamd64\tii ',
  'git\t2.43.0\t45000\tno\toptional\tvcs\tamd64\tii ',
  'removed-pkg\t1.0\t100\tno\toptional\tmisc\tamd64\trc ',
  'broken-line',
].join('\n');

test('parseDpkgQuery keeps installed packages with sizes', () => {
  const pkgs = apps.parseDpkgQuery(DPKG_OUT);
  assert.strictEqual(pkgs.length, 6);
  const firefox = pkgs.find((p) => p.packageName === 'firefox');
  assert.strictEqual(firefox.sizeBytes, 310000 * 1024);
  assert.strictEqual(firefox.version, '133.0');
  assert.strictEqual(pkgs.find((p) => p.packageName === 'systemd').essential, true);
});

test('parseDesktopEntry reads name and exec binary, skips hidden', () => {
  const entry = apps.parseDesktopEntry([
    '[Desktop Entry]',
    'Name=Firefox Web Browser',
    'Name[bn]=ফায়ারফক্স',
    'Exec=/usr/lib/firefox/firefox %u',
    'Icon=firefox',
    'Type=Application',
    'Categories=Network;WebBrowser;',
  ].join('\n'));
  assert.strictEqual(entry.name, 'ফায়ারফক্স');
  assert.strictEqual(entry.execBinary, 'firefox');
  assert.strictEqual(apps.parseDesktopEntry(
    '[Desktop Entry]\nName=X\nExec=x\nType=Application\nNoDisplay=true'), null);
  assert.strictEqual(apps.parseDesktopEntry(
    '[Desktop Entry]\nName=X\nExec=x\nType=Link'), null);
});

test('parseFlatpakList and parseSnapList', () => {
  const flat = apps.parseFlatpakList(
    'com.visualstudio.code\tVisual Studio Code\t1.96.0\t890.5 MB\n' +
    'bad line\n' +
    'org.telegram.desktop\tTelegram\t5.9\t120 MB\n');
  assert.strictEqual(flat.length, 2);
  assert.strictEqual(flat[0].sizeBytes, Math.round(890.5 * 1000 ** 2));

  const snaps = apps.parseSnapList([
    'Name     Version  Rev   Tracking       Publisher   Notes',
    'core22   20241119 1722  latest/stable  canonical✓  base',
    'snapd    2.67     23258 latest/stable  canonical✓  snapd',
    'code     1.96.0   179   latest/stable  vscode✓     classic',
  ].join('\n'));
  assert.deepStrictEqual(snaps.map((s) => s.name), ['code']);
});

test('protected packages can never be uninstalled', () => {
  const cases = [
    { packageName: 'systemd', essential: true, priority: 'important' },
    { packageName: 'cinnamon', essential: false, priority: 'optional' },
    { packageName: 'cinnamon-desktop-data', essential: false, priority: 'optional' },
    { packageName: 'linux-image-6.8.0-51-generic', essential: false, priority: 'optional' },
    { packageName: 'mint-meta-cinnamon', essential: false, priority: 'optional' },
    { packageName: 'apt', essential: false, priority: 'important' },
    { packageName: 'network-manager', essential: false, priority: 'optional' },
    { packageName: 'grub-efi-amd64-signed', essential: false, priority: 'optional' },
    { packageName: 'libc6', essential: false, priority: 'required' },
    { packageName: 'flatpak', essential: false, priority: 'optional' },
  ];
  for (const pkg of cases) {
    const check = apps.checkPackageProtected(pkg);
    assert.strictEqual(check.protected, true, pkg.packageName);
    assert.match(check.reason, /সিস্টেমের জরুরি অংশ/);
  }
  assert.strictEqual(apps.checkPackageProtected(
    { packageName: 'firefox', essential: false, priority: 'optional' }).protected, false);
  assert.strictEqual(apps.checkPackageProtected(
    { packageName: 'gimp', essential: false, priority: 'optional' }).protected, false);
});

test('name validators reject injection attempts', () => {
  assert.strictEqual(apps.isValidAptPackageName('firefox'), true);
  assert.strictEqual(apps.isValidAptPackageName('libreoffice-writer'), true);
  assert.strictEqual(apps.isValidAptPackageName('g++'), true);
  for (const bad of ['-y', '--force', 'firefox; rm -rf /', 'Firefox', 'a b',
    '$(reboot)', 'pkg|cat', '', 'a', '.hidden']) {
    assert.strictEqual(apps.isValidAptPackageName(bad), false, bad);
  }
  assert.strictEqual(apps.isValidFlatpakId('com.visualstudio.code'), true);
  assert.strictEqual(apps.isValidFlatpakId('org.telegram.desktop'), true);
  for (const bad of ['firefox', 'com..code', '-com.example.App', 'com.example.App;reboot', '']) {
    assert.strictEqual(apps.isValidFlatpakId(bad), false, bad);
  }
  assert.strictEqual(apps.isValidSnapName('code'), true);
  assert.strictEqual(apps.isValidSnapName('Code'), false);
});

test('assembleInstalledApps joins desktop names, biggest first', () => {
  const items = apps.assembleInstalledApps({
    dpkgPackages: apps.parseDpkgQuery(DPKG_OUT),
    desktopEntries: [{
      name: 'Firefox', nameEn: 'Firefox', icon: 'firefox',
      execBinary: 'firefox', categories: [], flatpakId: null, desktopId: 'firefox',
    }],
    flatpakApps: apps.parseFlatpakList('com.visualstudio.code\tVS Code\t1.96\t890 MB'),
    snapApps: [],
  });
  assert.strictEqual(items[0].packageName, 'libreoffice');
  const firefox = items.find((i) => i.packageName === 'firefox');
  assert.strictEqual(firefox.isGui, true);
  assert.strictEqual(firefox.protected, false);
  assert.strictEqual(items.find((i) => i.packageName === 'systemd').protected, true);
  assert.strictEqual(items.find((i) => i.packageName === 'cinnamon').protected, true);
  const vscode = items.find((i) => i.source === 'flatpak');
  assert.strictEqual(vscode.isGui, true);
});

test('parseAptSimulation reads removals and freed space', () => {
  const sim = apps.parseAptSimulation([
    'The following packages will be REMOVED:',
    '  firefox firefox-locale-bn',
    '0 upgraded, 0 newly installed, 2 to remove and 0 not upgraded.',
    'After this operation, 325 MB disk space will be freed.',
    'Remv firefox-locale-bn [133.0]',
    'Remv firefox [133.0]',
  ].join('\n'));
  assert.deepStrictEqual(sim.removed.sort(), ['firefox', 'firefox-locale-bn']);
  assert.strictEqual(sim.freedBytes, 325 * 1000 ** 2);

  const inst = apps.parseAptSimulation([
    'Need to get 45.2 MB of archives.',
    'After this operation, 180 MB of additional disk space will be used.',
    'Inst git [2.43.0]',
  ].join('\n'));
  assert.deepStrictEqual(inst.installed, ['git']);
  assert.strictEqual(inst.downloadBytes, Math.round(45.2 * 1000 ** 2));
  assert.strictEqual(inst.additionalBytes, 180 * 1000 ** 2);
});

test('uninstallApp refuses protected and uses pkexec argument array', async () => {
  const { spawnFn, calls } = mockSpawn([{ match: 'apt-get remove', code: 0, stdout: 'done' }]);
  const refused = await apps.uninstallApp(
    { name: 'Cinnamon', packageName: 'cinnamon', source: 'apt', essential: false, priority: 'optional' },
    { spawnFn });
  assert.strictEqual(refused.ok, false);
  assert.strictEqual(refused.error.kind, 'protected');
  assert.strictEqual(calls.length, 0);

  const ok = await apps.uninstallApp(
    { name: 'Firefox', packageName: 'firefox', source: 'apt', essential: false, priority: 'optional' },
    { spawnFn });
  assert.strictEqual(ok.ok, true);
  assert.strictEqual(calls[0].cmd, '/usr/bin/pkexec');
  assert.ok(calls[0].args.includes('remove'));
  assert.ok(!calls[0].args.includes('purge'));
  assert.strictEqual(calls[0].args[calls[0].args.length - 1], 'firefox');
});

test('installApp refreshes lists once when package not located', async () => {
  const { spawnFn, calls } = mockSpawn([
    { match: 'apt-get install', code: 100, stderr: 'E: Unable to locate package git' },
    { match: 'apt-get update', code: 0, stdout: 'Hit:1' },
    { match: 'apt-get install', code: 0, stdout: 'Setting up git' },
  ]);
  const result = await apps.installApp(
    { name: 'Git', source: 'apt', package: 'git' }, { spawnFn });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(calls.length, 3);
  assert.ok(calls[1].args.includes('update'));
});

test('installApp validates names before any command runs', async () => {
  const { spawnFn, calls } = mockSpawn([]);
  const result = await apps.installApp(
    { name: 'Evil', source: 'apt', package: 'x; reboot' }, { spawnFn });
  assert.strictEqual(result.ok, false);
  assert.strictEqual(calls.length, 0);
});

test('annotateCatalog marks installed entries', () => {
  const catalog = [
    { id: 'git', source: 'apt', package: 'git' },
    { id: 'vscode', source: 'flatpak', package: 'com.visualstudio.code' },
    { id: 'gimp', source: 'apt', package: 'gimp' },
  ];
  const installed = [
    { source: 'apt', packageName: 'git' },
    { source: 'flatpak', packageName: 'com.visualstudio.code' },
  ];
  const annotated = apps.annotateCatalog(catalog, installed);
  assert.deepStrictEqual(annotated.map((e) => e.installed), [true, true, false]);
});

test('listInstalledApps tolerates missing flatpak/snap', async () => {
  const { spawnFn } = mockSpawn([
    { match: 'dpkg-query', code: 0, stdout: DPKG_OUT },
  ]);
  const result = await apps.listInstalledApps({
    spawnFn,
    existsFn: () => false,
    desktopDirs: [],
    io: { readdir: async () => [], readFile: async () => '' },
  });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.totalCount, 6);
  assert.strictEqual(result.hasFlatpak, false);
});
