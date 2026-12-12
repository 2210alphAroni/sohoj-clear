'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { CATEGORIES, COMMANDS } = require('../src/core/commands');

const BENGALI = /[\u0980-\u09FF]/;

test('commands: at least 150 entries', () => {
  assert.ok(COMMANDS.length >= 150, `only ${COMMANDS.length} entries`);
});

test('commands: command strings are globally unique', () => {
  const seen = new Set();
  for (const entry of COMMANDS) {
    assert.ok(!seen.has(entry.command), `duplicate command: ${entry.command}`);
    seen.add(entry.command);
  }
});

test('commands: every category exists and has at least 5 entries', () => {
  const ids = new Set(CATEGORIES.map((c) => c.id));
  assert.strictEqual(ids.size, CATEGORIES.length, 'duplicate category id');
  for (const category of CATEGORIES) {
    assert.ok(typeof category.label === 'string' && category.label.length > 0, `category ${category.id} needs a label`);
    assert.ok(typeof category.icon === 'string' && category.icon.length > 0, `category ${category.id} needs an icon`);
    const count = COMMANDS.filter((e) => e.category === category.id).length;
    assert.ok(count >= 5, `category ${category.id} has only ${count} entries`);
  }
  for (const entry of COMMANDS) {
    assert.ok(ids.has(entry.category), `${entry.command} has unknown category ${entry.category}`);
  }
});

test('commands: every entry has Bangla meaning, example and keywords', () => {
  for (const entry of COMMANDS) {
    assert.ok(typeof entry.command === 'string' && entry.command.length > 0);
    assert.ok(BENGALI.test(entry.meaning || ''), `${entry.command} meaning must be Bangla`);
    assert.ok(typeof entry.example === 'string' && entry.example.trim().length > 0, `${entry.command} needs an example`);
    assert.ok(Array.isArray(entry.keywords) && entry.keywords.length > 0, `${entry.command} needs keywords`);
    for (const keyword of entry.keywords) {
      assert.strictEqual(keyword, keyword.toLowerCase(), `${entry.command} keyword not lowercase: ${keyword}`);
    }
  }
});

test('commands: i18n completeness — every label/meaning/warning has English without Bangla script', () => {
  for (const category of CATEGORIES) {
    assert.ok(typeof category.label === 'string' && category.label.length > 0, `category ${category.id} needs a label`);
    assert.ok(typeof category.labelEn === 'string' && category.labelEn.trim().length > 0, `category ${category.id} needs labelEn`);
    assert.ok(!BENGALI.test(category.labelEn), `category ${category.id} labelEn must not contain Bangla script`);
  }
  for (const entry of COMMANDS) {
    assert.ok(BENGALI.test(entry.meaning || ''), `${entry.command} meaning must be Bangla`);
    assert.ok(typeof entry.meaningEn === 'string' && entry.meaningEn.trim().length > 0, `${entry.command} needs meaningEn`);
    assert.ok(!BENGALI.test(entry.meaningEn), `${entry.command} meaningEn must not contain Bangla script`);
    if (entry.warning !== undefined) {
      assert.ok(typeof entry.warningEn === 'string' && entry.warningEn.trim().length > 0, `${entry.command} warning needs warningEn`);
      assert.ok(!BENGALI.test(entry.warningEn), `${entry.command} warningEn must not contain Bangla script`);
    }
  }
});

test('commands: danger entries have a Bangla warning', () => {
  for (const entry of COMMANDS) {
    if (entry.danger !== undefined) {
      assert.ok(['high', 'medium'].includes(entry.danger), `${entry.command} danger must be high or medium`);
      assert.ok(BENGALI.test(entry.warning || ''), `${entry.command} danger entry needs a Bangla warning`);
    }
  }
});
