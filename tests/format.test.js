'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fmt = require('../src/renderer/format');

test('fmtDate: natural Bangla time, no AM/PM', () => {
  // 12 Dec 2026, 16:48 local — the exact moment in Maisha's photo,
  // which used to render as "১২ ডিসেম্বর, ২০২৬ এ ৪:৪৮ PM".
  const d = new Date(2026, 11, 12, 16, 48);
  assert.equal(fmt.fmtDate(d.toISOString()), '১২ ডিসেম্বর, ২০২৬ বিকেল ৪:৪৮');
  assert.equal(fmt.fmtDate(new Date(2026, 0, 5, 9, 5).toISOString()),
    '৫ জানুয়ারি, ২০২৬ সকাল ৯:০৫');
  assert.equal(fmt.fmtDate(new Date(2026, 0, 5, 0, 30).toISOString()),
    '৫ জানুয়ারি, ২০২৬ রাত ১২:৩০');
  assert.equal(fmt.fmtDate(new Date(2026, 0, 5, 12, 0).toISOString()),
    '৫ জানুয়ারি, ২০২৬ দুপুর ১২:০০');
  assert.equal(fmt.fmtDate('not-a-date'), 'not-a-date');
});

test('update check always ends with a final line (no stuck "খোঁজা হচ্ছে")', () => {
  assert.deepEqual(
    fmt.updateCheckFinalLines({ ok: true, count: 0 }),
    ['খোঁজা শেষ — কোনো নতুন আপডেট নেই। সব আপডেট হয়ে আছে।']);
  assert.deepEqual(
    fmt.updateCheckFinalLines({ ok: true, count: 18 }),
    ['খোঁজা শেষ — ১৮টি আপডেট পাওয়া গেছে।']);
  assert.deepEqual(
    fmt.updateCheckFinalLines({ ok: false, error: { kind: 'network' } }),
    ['খোঁজা শেষ হয়নি — ওপরের বার্তা দেখে আবার চেষ্টা করো।']);
  assert.deepEqual(
    fmt.updateCheckFinalLines({ ok: false, error: { kind: 'cancelled' } }),
    ['খোঁজা বাতিল হয়েছে — পাসওয়ার্ডের জানালা বাতিল করা হয়েছিল।']);
  const withRefresh = fmt.updateCheckFinalLines({
    ok: true, count: 0, refreshError: { kind: 'cancelled' },
  });
  assert.equal(withRefresh.length, 2);
  assert.match(withRefresh[1], /খোঁজা শেষ/);
  for (const lines of [
    fmt.updateCheckFinalLines(null),
    fmt.updateCheckFinalLines({ ok: true, count: 3 }),
  ]) {
    assert.ok(!lines.join(' ').includes('খোঁজা হচ্ছে'));
  }
});

test('update install / app action final lines for success, cancel, failure', () => {
  assert.match(fmt.updateInstallFinalLine({ ok: true }), /আপডেট শেষ/);
  assert.match(fmt.updateInstallFinalLine({ ok: false, error: { kind: 'cancelled' } }),
    /বাতিল/);
  assert.match(fmt.updateInstallFinalLine({ ok: false, error: { kind: 'locked' } }),
    /শেষ হয়নি/);
  assert.match(fmt.appActionFinalLine('install', 'Git', { ok: true }), /বসানো শেষ/);
  assert.match(fmt.appActionFinalLine('uninstall', 'Git',
    { ok: false, error: { kind: 'cancelled' } }), /সরানো বাতিল/);
  assert.match(fmt.appActionFinalLine('install', 'Git', null), /শেষ হয়নি/);
});

test('fmtSize / fmtCount / fmtDuration use Bangla digits', () => {
  assert.equal(fmt.fmtSize(0), '০ বাইট');
  assert.equal(fmt.fmtSize(1536), '১.৫ KB');
  assert.equal(fmt.fmtCount(1234), '১,২৩৪');
  assert.equal(fmt.fmtDuration(45), '৪৫ সেকেন্ড');
  assert.equal(fmt.fmtDuration(205), '৩ মিনিট ২৫ সেকেন্ড');
});
