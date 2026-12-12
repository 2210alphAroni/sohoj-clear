'use strict';
/**
 * Mint update tests with a mock runner. No real apt, pkexec or
 * mintupdate-cli command ever runs in these tests.
 */
const test = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('node:events');
const updates = require('../src/core/updates');

const MINT_LIST = [
  'package         mint-upgrade-info                             1.3.0',
  'security        firefox                                       133.0.3',
  'kernel          linux-6.8.0-151.151                           6.8.0-151.151',
  'package         libreoffice                                   24.8.3',
  '',
].join('\n');

const APT_LIST = [
  'Listing... Done',
  'firefox/noble-updates,noble-security 133.0.3 amd64 [upgradable from: 132.0.1]',
  'libreoffice/noble-updates 24.8.3 amd64 [upgradable from: 24.8.1]',
  '',
].join('\n');

const DRY_RUN = [
  'Reading package lists... Done',
  'The following packages have been kept back:',
  '  linux-generic-hwe-24.04',
  '2 upgraded, 0 newly installed, 0 to remove and 1 not upgraded.',
  'Need to get 1,651 MB of archives.',
].join('\n');

/** A spawn stand-in that replays canned output per command. */
function mockSpawn(responses) {
  const calls = [];
  const spawnFn = (cmd, args) => {
    calls.push({ cmd, args: [...args] });
    const key = cmd + ' ' + args.join(' ');
    const response = responses.find((r) => key.includes(r.match)) ||
      { code: 0, stdout: '', stderr: '' };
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

const noReboot = () => false;
const mintExists = (p) => p === '/usr/bin/mintupdate-cli';
const noMint = () => false;

test('parseMintupdateList reads type, name and new version', () => {
  const parsed = updates.parseMintupdateList(MINT_LIST);
  assert.strictEqual(parsed.length, 4);
  assert.deepStrictEqual(parsed[1], {
    type: 'security', name: 'firefox', newVersion: '133.0.3', currentVersion: null,
  });
  assert.strictEqual(parsed[2].type, 'kernel');
  assert.deepStrictEqual(updates.parseMintupdateList(''), []);
  assert.deepStrictEqual(updates.parseMintupdateList('garbage line\n'), []);
});

test('parseAptUpgradable reads name, new and current version', () => {
  const parsed = updates.parseAptUpgradable(APT_LIST);
  assert.strictEqual(parsed.length, 2);
  assert.deepStrictEqual(parsed[0], {
    type: 'package', name: 'firefox', newVersion: '133.0.3', currentVersion: '132.0.1',
  });
});

test('parseDownloadSize and parseHeldBack read the dry-run summary', () => {
  assert.strictEqual(updates.parseDownloadSize(DRY_RUN), 1651 * 1000 * 1000);
  assert.strictEqual(updates.parseDownloadSize('nothing here'), null);
  assert.deepStrictEqual(updates.parseHeldBack(DRY_RUN), ['linux-generic-hwe-24.04']);
  assert.deepStrictEqual(updates.parseHeldBack('0 not upgraded.'), []);
});

test('buildCommands: fixed allowlist, pkexec only for elevation', () => {
  const mint = updates.buildCommands('mint', '/usr/bin/mintupdate-cli');
  assert.deepStrictEqual(mint.check, { cmd: '/usr/bin/mintupdate-cli', args: ['list'] });
  assert.deepStrictEqual(mint.install, {
    cmd: '/usr/bin/pkexec',
    args: ['/usr/bin/mintupdate-cli', 'upgrade', '-r', '-y'],
  });

  const apt = updates.buildCommands('apt');
  assert.deepStrictEqual(apt.check, { cmd: '/usr/bin/apt', args: ['list', '--upgradable'] });
  assert.strictEqual(apt.install.cmd, '/usr/bin/pkexec');
  assert.ok(apt.install.args.includes('upgrade'));
  assert.ok(!apt.install.args.join(' ').includes('dist-upgrade'));
  assert.ok(!apt.install.args.join(' ').includes('full-upgrade'));
  assert.ok(!apt.install.args.includes('remove'));
});

test('rebootRequired reads the flag file and package list', () => {
  const yes = updates.rebootRequired(
    () => true,
    () => 'linux-image-6.8.0-151-generic\nlibc6\n',
  );
  assert.strictEqual(yes.required, true);
  assert.deepStrictEqual(yes.packages, ['linux-image-6.8.0-151-generic', 'libc6']);
  assert.strictEqual(updates.rebootRequired(() => false).required, false);
});

test('classifyError explains cancel, lock and network in Bangla', () => {
  assert.strictEqual(updates.classifyError('', 126).kind, 'cancelled');
  assert.strictEqual(
    updates.classifyError('E: Could not get lock /var/lib/dpkg/lock-frontend', 100).kind,
    'locked',
  );
  assert.strictEqual(
    updates.classifyError('Temporary failure resolving archive.ubuntu.com', 100).kind,
    'network',
  );
  for (const kind of ['cancelled', 'locked', 'network']) {
    assert.ok(updates.classifyError('', kind === 'cancelled' ? 126 : 100).message.length > 10);
  }
});

test('checkUpdates prefers mintupdate-cli and reports size + held back', async () => {
  const { spawnFn, calls } = mockSpawn([
    { match: 'mintupdate-cli list', stdout: MINT_LIST },
    { match: 'upgrade -d -y', stdout: DRY_RUN },
  ]);
  const result = await updates.checkUpdates({
    spawnFn, existsFn: mintExists, readFn: () => '',
  });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.tool, 'mint');
  assert.strictEqual(result.count, 4);
  assert.strictEqual(result.downloadSize, 1651 * 1000 * 1000);
  assert.deepStrictEqual(result.heldBack, ['linux-generic-hwe-24.04']);
  assert.strictEqual(result.reboot.required, false); // no reboot flag in this fixture
  // No elevation for a plain check.
  assert.ok(calls.every((c) => c.cmd !== '/usr/bin/pkexec'));
});

test('checkUpdates falls back to apt when mintupdate-cli is absent', async () => {
  const { spawnFn } = mockSpawn([
    { match: 'list --upgradable', stdout: APT_LIST },
    { match: '-s upgrade', stdout: DRY_RUN },
  ]);
  const result = await updates.checkUpdates({
    spawnFn, existsFn: noMint, readFn: () => '',
  });
  assert.strictEqual(result.tool, 'apt');
  assert.strictEqual(result.count, 2);
  assert.strictEqual(result.updates[0].currentVersion, '132.0.1');
  assert.strictEqual(result.reboot.required, false);
});

test('checkUpdates with refresh reports a cancelled password honestly', async () => {
  const { spawnFn } = mockSpawn([
    { match: 'apt-get update', code: 126, stderr: 'Request dismissed' },
    { match: 'mintupdate-cli list', stdout: '' },
  ]);
  const result = await updates.checkUpdates({
    spawnFn, existsFn: mintExists, readFn: () => '', refresh: true,
  });
  assert.strictEqual(result.ok, true); // still listed from known lists
  assert.strictEqual(result.count, 0);
  assert.strictEqual(result.refreshError.kind, 'cancelled');
});

test('installUpdates runs pkexec mintupdate-cli upgrade and streams lines', async () => {
  const lines = [];
  const { spawnFn, calls } = mockSpawn([
    { match: 'upgrade -r -y', stdout: 'Setting up firefox (133.0.3) ...\nDone.\n' },
  ]);
  const result = await updates.installUpdates({
    spawnFn, existsFn: mintExists, readFn: () => '',
    onLine: (line) => lines.push(line),
  });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(calls.length, 1);
  assert.strictEqual(calls[0].cmd, '/usr/bin/pkexec');
  assert.deepStrictEqual(calls[0].args, ['/usr/bin/mintupdate-cli', 'upgrade', '-r', '-y']);
  assert.ok(lines.some((l) => l.includes('Setting up firefox')));
});

test('installUpdates apt path refreshes first, then upgrades', async () => {
  const { spawnFn, calls } = mockSpawn([
    { match: 'apt-get update', stdout: 'Hit:1 http://archive.ubuntu.com noble InRelease\n' },
    { match: 'apt-get upgrade', stdout: '0 upgraded, 0 newly installed.\n' },
  ]);
  const result = await updates.installUpdates({
    spawnFn, existsFn: noMint, readFn: () => '',
  });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(calls.length, 2);
  assert.ok(calls.every((c) => c.cmd === '/usr/bin/pkexec'));
});

test('installUpdates surfaces a dpkg lock instead of failing silently', async () => {
  const { spawnFn } = mockSpawn([
    {
      match: 'upgrade -r -y', code: 100,
      stderr: 'E: Could not get lock /var/lib/dpkg/lock-frontend. It is held by process 1234',
    },
  ]);
  const result = await updates.installUpdates({
    spawnFn, existsFn: mintExists, readFn: () => '',
  });
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.error.kind, 'locked');
});

test('estimateUpdate: size and count drive a time range with stages', () => {
  const small = updates.estimateUpdate({ count: 2, downloadSize: 20 * 1000 * 1000 });
  const big = updates.estimateUpdate({ count: 80, downloadSize: 1500 * 1000 * 1000 });
  assert.equal(small.stages.length, 4);
  assert.deepEqual(small.stages.map((s) => s.id),
    ['refresh', 'download', 'install', 'verify']);
  assert.ok(small.totalLowSec < small.totalHighSec);
  assert.ok(big.totalHighSec > small.totalHighSec);
  assert.ok(big.totalLowSec > small.totalLowSec);
  // Download stage scales with size at the stated speed assumptions.
  const dl = big.stages.find((s) => s.id === 'download');
  assert.equal(dl.lowSec, 150);
  assert.equal(dl.highSec, 750);
  assert.match(small.assumptions, /ইন্টারনেট/);
});

test('estimateUpdate: unknown size is assumed and flagged', () => {
  const est = updates.estimateUpdate({ count: 10, downloadSize: null });
  assert.equal(est.sizeAssumed, true);
  assert.equal(est.downloadSize, null);
  assert.ok(est.totalHighSec > est.totalLowSec);
  const zero = updates.estimateUpdate({ count: 0, downloadSize: 0 });
  assert.ok(zero.totalLowSec > 0);
});

test('parseProgressLine reads stage and percent from apt output', () => {
  assert.deepEqual(updates.parseProgressLine('Reading package lists... Done'),
    { stage: 'refresh', percent: null });
  assert.deepEqual(updates.parseProgressLine('Get:12 http://archive.ubuntu.com noble/main amd64 firefox [12.3 MB]'),
    { stage: 'download', percent: null });
  assert.deepEqual(updates.parseProgressLine('Progress: [ 45%]'),
    { stage: 'install', percent: 45 });
  assert.deepEqual(updates.parseProgressLine('Setting up firefox (133.0) ...'),
    { stage: 'install', percent: null });
  assert.deepEqual(updates.parseProgressLine('Processing triggers for man-db (2.12) ...'),
    { stage: 'verify', percent: null });
  assert.equal(updates.parseProgressLine('some unrelated line'), null);
});

test('remainingSeconds scales from real progress, else from estimate', () => {
  assert.equal(updates.remainingSeconds({ elapsedSec: 120, percent: 40 }), 180);
  assert.equal(updates.remainingSeconds({ elapsedSec: 300, percent: 100 }), 0);
  assert.equal(
    updates.remainingSeconds({ elapsedSec: 60, percent: null, estimateHighSec: 600 }), 540);
  assert.equal(updates.remainingSeconds({ elapsedSec: 10 }), null);
});
