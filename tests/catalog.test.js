'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { CATEGORIES, CATALOG } = require('../src/core/catalog');

const BENGALI = /[\u0980-\u09FF]/;
const APT_NAME = /^[a-z0-9][a-z0-9.+-]+$/;
const FLATPAK_ID = /^[A-Za-z][A-Za-z0-9_-]*(\.[A-Za-z][A-Za-z0-9_-]*)+$/;
const KEBAB_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

test('catalog has at least 60 entries', () => {
  assert.ok(CATALOG.length >= 60, `only ${CATALOG.length} entries`);
});

test('entry ids are unique kebab-case slugs', () => {
  const seen = new Set();
  for (const entry of CATALOG) {
    assert.match(entry.id, KEBAB_ID, `bad id: ${entry.id}`);
    assert.ok(!seen.has(entry.id), `duplicate id: ${entry.id}`);
    seen.add(entry.id);
  }
});

test('no duplicate source+package pairs', () => {
  const seen = new Set();
  for (const entry of CATALOG) {
    const key = `${entry.source}:${entry.package}`;
    assert.ok(!seen.has(key), `duplicate package: ${key}`);
    seen.add(key);
  }
});

test('every entry belongs to a declared category', () => {
  const categoryIds = new Set(CATEGORIES.map((c) => c.id));
  for (const entry of CATALOG) {
    assert.ok(
      categoryIds.has(entry.category),
      `${entry.id} has unknown category: ${entry.category}`,
    );
  }
});

test('every category has at least 3 entries', () => {
  for (const category of CATEGORIES) {
    const count = CATALOG.filter((e) => e.category === category.id).length;
    assert.ok(count >= 3, `category ${category.id} has only ${count} entries`);
  }
});

test('categories have unique ids, Bangla labels and icon names', () => {
  const seen = new Set();
  for (const category of CATEGORIES) {
    assert.ok(!seen.has(category.id), `duplicate category id: ${category.id}`);
    seen.add(category.id);
    assert.match(category.label, BENGALI, `category ${category.id} label is not Bangla`);
    assert.ok(
      typeof category.icon === 'string' && category.icon.length > 0,
      `category ${category.id} has no icon`,
    );
  }
});

test('every entry has a name and a Bangla description', () => {
  for (const entry of CATALOG) {
    assert.ok(
      typeof entry.name === 'string' && entry.name.length > 0,
      `${entry.id} has no name`,
    );
    assert.match(
      entry.description,
      BENGALI,
      `${entry.id} description is not Bangla: ${entry.description}`,
    );
    if (entry.note !== undefined) {
      assert.match(entry.note, BENGALI, `${entry.id} note is not Bangla: ${entry.note}`);
    }
    if (entry.keywords !== undefined) {
      assert.ok(Array.isArray(entry.keywords), `${entry.id} keywords is not an array`);
      for (const keyword of entry.keywords) {
        assert.strictEqual(
          keyword,
          keyword.toLowerCase(),
          `${entry.id} keyword is not lowercase: ${keyword}`,
        );
      }
    }
  }
});

test('i18n completeness: every Bangla field has an English counterpart', () => {
  const assertEnglish = (value, what) => {
    assert.ok(
      typeof value === 'string' && value.trim().length > 0,
      `${what} is missing or empty`,
    );
    assert.doesNotMatch(value, BENGALI, `${what} contains Bangla script: ${value}`);
  };
  for (const category of CATEGORIES) {
    assert.match(category.label, BENGALI, `category ${category.id} label is not Bangla`);
    assertEnglish(category.labelEn, `category ${category.id} labelEn`);
  }
  for (const entry of CATALOG) {
    assert.match(
      entry.description,
      BENGALI,
      `${entry.id} description is not Bangla: ${entry.description}`,
    );
    assertEnglish(entry.descriptionEn, `${entry.id} descriptionEn`);
    if (entry.note !== undefined) {
      assert.match(entry.note, BENGALI, `${entry.id} note is not Bangla: ${entry.note}`);
      assertEnglish(entry.noteEn, `${entry.id} noteEn (note present, noteEn required)`);
    }
    if (entry.noteEn !== undefined) {
      assert.ok(entry.note !== undefined, `${entry.id} has noteEn but no note`);
      assertEnglish(entry.noteEn, `${entry.id} noteEn`);
    }
  }
});

test('package names are valid for their source', () => {
  for (const entry of CATALOG) {
    if (entry.source === 'apt') {
      assert.match(entry.package, APT_NAME, `${entry.id} bad apt name: ${entry.package}`);
    } else if (entry.source === 'flatpak') {
      assert.match(
        entry.package,
        FLATPAK_ID,
        `${entry.id} bad flatpak id: ${entry.package}`,
      );
    } else {
      assert.fail(`${entry.id} has unknown source: ${entry.source}`);
    }
  }
});
