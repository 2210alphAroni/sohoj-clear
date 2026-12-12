'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const i18n = require('../src/renderer/i18n');
const fmt = require('../src/renderer/format');
const catalog = require('../src/core/catalog');
const commands = require('../src/core/commands');

const ROOT = path.join(__dirname, '..');
const SOURCE = JSON.parse(fs.readFileSync(
  path.join(ROOT, 'tools', 'i18n-source-strings.json'), 'utf8'));
const PACK_CODES = i18n.LANGS.map((l) => l.code).filter((c) => c !== 'bn');
const DATA_CODES = PACK_CODES.filter((c) => c !== 'en');

function loadPack(code) {
  const file = path.join(ROOT, 'src', 'renderer', 'lang', code + '.js');
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox);
  return sandbox.window.MintKeeperPacks[code];
}

test('12 languages, Arabic and Urdu are RTL, Bangla is default', () => {
  assert.equal(i18n.LANGS.length, 12);
  assert.equal(i18n.LANGS[0].code, 'bn');
  for (const code of ['ar', 'ur']) {
    assert.equal(i18n.langInfo(code).dir, 'rtl', code);
  }
  for (const l of i18n.LANGS) {
    assert.ok(l.native && l.locale, l.code);
  }
});

test('every language pack covers every UI source string, none empty', () => {
  const sourceSet = new Set(SOURCE);
  for (const code of PACK_CODES) {
    const pack = loadPack(code);
    assert.ok(pack && pack.phrases, code + ' pack loads');
    const keys = Object.keys(pack.phrases);
    assert.equal(keys.length, SOURCE.length,
      code + ' phrase count ' + keys.length + ' != ' + SOURCE.length);
    for (const key of SOURCE) {
      assert.ok(key in pack.phrases, code + ' missing: ' + key);
      assert.ok(String(pack.phrases[key]).length > 0,
        code + ' empty: ' + key);
    }
    for (const key of keys) {
      assert.ok(sourceSet.has(key), code + ' extra key: ' + key);
    }
    // The typed confirmation word is never translated.
    assert.equal(pack.phrases['মুছো'], 'মুছো', code);
  }
});

test('catalog and command data complete in all 12 languages', () => {
  // Bangla + English live in the data files themselves.
  for (const c of catalog.CATEGORIES) assert.ok(c.label && c.labelEn);
  for (const e of catalog.CATALOG) {
    assert.ok(e.description && e.descriptionEn, e.id);
    assert.equal(Boolean(e.note), Boolean(e.noteEn), e.id);
  }
  for (const c of commands.CATEGORIES) assert.ok(c.label && c.labelEn);
  for (const e of commands.COMMANDS) {
    assert.ok(e.meaning && e.meaningEn, e.command);
    assert.equal(Boolean(e.warning), Boolean(e.warningEn), e.command);
  }
  // The other ten languages ship as lazy data packs.
  for (const code of DATA_CODES) {
    const pack = require('../src/core/lang-data/' + code);
    for (const c of catalog.CATEGORIES) {
      assert.ok(pack.catalogCategories[c.id], code + ' catalog cat ' + c.id);
    }
    assert.equal(Object.keys(pack.catalog).length, catalog.CATALOG.length, code);
    for (const e of catalog.CATALOG) {
      const t = pack.catalog[e.id];
      assert.ok(t && t.description, code + ' catalog ' + e.id);
      assert.equal(Boolean(e.note), Boolean(t.note), code + ' note ' + e.id);
    }
    for (const c of commands.CATEGORIES) {
      assert.ok(pack.commandCategories[c.id], code + ' command cat ' + c.id);
    }
    assert.equal(Object.keys(pack.commands).length,
      commands.COMMANDS.length, code);
    for (const e of commands.COMMANDS) {
      const t = pack.commands[e.command];
      assert.ok(t && t.meaning, code + ' command ' + e.command);
      assert.equal(Boolean(e.warning), Boolean(t.warning),
        code + ' warning ' + e.command);
    }
  }
});

test('translateText: phrases, digits and the MintKeeper name', () => {
  const en = loadPack('en');
  assert.equal(i18n.translateText('লুকানো ফাইল', en, 'en'), 'Hidden Files');
  assert.equal(
    i18n.translateText('খোঁজা শেষ — ১৮টি আপডেট পাওয়া গেছে।', en, 'en'),
    'Check finished — 18 updates found.');
  assert.match(
    i18n.translateText(
      'এখানে চাবি/পাসওয়ার্ডের মতো গোপন জিনিস থাকে — MintKeeper এটা মুছবে না।',
      en, 'en'),
    /MintKeeper will not delete/);
  assert.equal(i18n.translateText('লুকানো ফাইল', null, 'bn'), 'লুকানো ফাইল');
  assert.equal(i18n.convertDigits('১২৩', 'ar'), '١٢٣');
  assert.equal(i18n.convertDigits('১২৩', 'hi'), '१२३');
  assert.equal(i18n.convertDigits('১২৩', 'en'), '123');
});

test('locale date/number/size formatting per language', () => {
  assert.equal(fmt.fmtDate('2026-12-12T16:48:00', 'bn'),
    '১২ ডিসেম্বর, ২০২৬ বিকেল ৪:৪৮');
  assert.match(fmt.fmtDate('2026-12-12T16:48:00', 'en'), /12 December 2026/);
  assert.match(fmt.fmtDate('2026-12-12T16:48:00', 'zh'), /2026/);
  assert.match(fmt.fmtCount(12345, 'hi'), /१२/);
  assert.match(fmt.fmtCount(12345, 'ar'), /١٢/);
  assert.equal(fmt.fmtSize(0, 'en'), '0 bytes');
  assert.match(fmt.fmtSize(0, 'bn'), /বাইট/);
  assert.match(fmt.fmtDuration(125, 'de'), /Minuten/);
});
