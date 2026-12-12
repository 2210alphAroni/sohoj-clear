'use strict';
/** IPC validation tests: the renderer is never trusted. */
const test = require('node:test');
const assert = require('node:assert');
const validate = require('../src/core/validate');

test('isId accepts ids and rejects paths/injection', () => {
  assert.strictEqual(validate.isId('desktop'), true);
  assert.strictEqual(validate.isId('pick-12'), true);
  assert.strictEqual(validate.isId('550e8400-e29b-41d4-a716-446655440000'), true);
  for (const bad of ['/etc/passwd', '../secret', 'a b', 'a;b', '', 'a'.repeat(200), 42, null]) {
    assert.strictEqual(validate.isId(bad), false, String(bad));
  }
});

test('validatePayload enforces shape and rejects unknown fields', () => {
  const spec = {
    ids: (v) => validate.isIdArray(v, 10),
    mode: (v) => validate.isEnum(v, ['trash', 'permanent']),
    confirmWord: (v) => v === undefined || validate.isShortText(v, 32),
  };
  assert.strictEqual(validate.validatePayload(
    { ids: ['a', 'b'], mode: 'trash' }, spec).ok, true);
  assert.strictEqual(validate.validatePayload(
    { ids: ['a'], mode: 'permanent', confirmWord: 'মুছো' }, spec).ok, true);
  assert.strictEqual(validate.validatePayload(
    { ids: ['a'], mode: 'delete-everything' }, spec).ok, false);
  assert.strictEqual(validate.validatePayload(
    { ids: ['/etc'], mode: 'trash' }, spec).ok, false);
  assert.strictEqual(validate.validatePayload(
    { ids: [], mode: 'trash', extra: 'x' }, spec).ok, false);
  assert.strictEqual(validate.validatePayload('trash', spec).ok, false);
  assert.strictEqual(validate.validatePayload(null, spec).ok, false);
  assert.strictEqual(validate.validatePayload([], spec).ok, false);
});
