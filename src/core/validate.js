'use strict';
/**
 * IPC argument validation.
 *
 * The renderer is sandboxed, but every value it sends is still treated
 * as untrusted input. Each IPC handler in the main process declares a
 * validator from this module; anything that does not match the exact
 * expected shape is rejected before it reaches filesystem or package
 * code. Pure functions, unit-tested.
 */

function isPlainObject(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v) &&
    Object.getPrototypeOf(v) === Object.prototype;
}

/** A short string id (catalog ids, record ids, folder ids). */
function isId(v) {
  return typeof v === 'string' && v.length >= 1 && v.length <= 128 &&
    /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(v);
}

/** Array of ids, bounded so a renderer bug cannot flood the main process. */
function isIdArray(v, max) {
  return Array.isArray(v) && v.length <= (max || 500) && v.every(isId);
}

function isBoolean(v) {
  return typeof v === 'boolean';
}

function isEnum(v, allowed) {
  return allowed.includes(v);
}

/** Bounded free text (search boxes, clipboard copy). */
function isShortText(v, max) {
  return typeof v === 'string' && v.length <= (max || 500);
}

/**
 * Validate a payload object against a field spec:
 *   { fieldName: (value) => boolean, ... }
 * Unknown fields are rejected; missing fields fail their check
 * (validators receive undefined), so optional fields must accept it.
 */
function validatePayload(payload, spec) {
  if (!isPlainObject(payload)) return { ok: false, error: 'তথ্যের ধরন ঠিক নেই।' };
  for (const key of Object.keys(payload)) {
    if (!(key in spec)) return { ok: false, error: 'অজানা তথ্য পাঠানো হয়েছে।' };
  }
  for (const [key, check] of Object.entries(spec)) {
    let passed = false;
    try {
      passed = check(payload[key]) === true;
    } catch {
      passed = false;
    }
    if (!passed) return { ok: false, error: 'তথ্য ঠিকমতো পাঠানো হয়নি (' + key + ')।' };
  }
  return { ok: true };
}

module.exports = {
  isPlainObject,
  isId,
  isIdArray,
  isBoolean,
  isEnum,
  isShortText,
  validatePayload,
};
