'use strict';
/**
 * MintKeeper i18n engine — 12 languages, lazy-loaded packs.
 *
 * Bangla is the source language: every string the app generates is
 * written in Bangla first. Each other language ships as one small pack
 * file (lang/<code>.js) mapping those exact Bangla fragments to their
 * translation. Only the active pack is ever loaded, so startup stays
 * light. The DOM translator walks text nodes (never code/paths marked
 * .no-i18n), remembers the Bangla original of every node, and can
 * restore it instantly when switching back.
 */
(function (global) {
  const LANGS = [
    { code: 'bn', native: 'বাংলা', locale: 'bn-BD-u-nu-beng', dir: 'ltr' },
    { code: 'en', native: 'English', locale: 'en-GB', dir: 'ltr' },
    { code: 'zh', native: '简体中文', locale: 'zh-CN', dir: 'ltr' },
    { code: 'hi', native: 'हिन्दी', locale: 'hi-IN-u-nu-deva', dir: 'ltr' },
    { code: 'es', native: 'Español', locale: 'es-ES', dir: 'ltr' },
    { code: 'ar', native: 'العربية', locale: 'ar-EG', dir: 'rtl' },
    { code: 'fr', native: 'Français', locale: 'fr-FR', dir: 'ltr' },
    { code: 'pt', native: 'Português', locale: 'pt-BR', dir: 'ltr' },
    { code: 'ru', native: 'Русский', locale: 'ru-RU', dir: 'ltr' },
    { code: 'ur', native: 'اردو', locale: 'ur-PK-u-nu-arabext', dir: 'rtl' },
    { code: 'id', native: 'Bahasa Indonesia', locale: 'id-ID', dir: 'ltr' },
    { code: 'de', native: 'Deutsch', locale: 'de-DE', dir: 'ltr' },
  ];
  const DIGITS = {
    bn: '০১২৩৪৫৬৭৮৯', hi: '०१२३४५६७८९',
    ar: '٠١٢٣٤٥٦٧٨٩', ur: '۰۱۲۳۴۵۶۷۸۹',
  };
  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

  function langInfo(code) {
    return LANGS.find((l) => l.code === code) || LANGS[0];
  }
  function isLang(code) {
    return LANGS.some((l) => l.code === code);
  }

  /** Convert Bangla digits in text to the target language's digits. */
  function convertDigits(text, code) {
    const target = DIGITS[code] || '0123456789';
    return String(text).replace(/[০-৯]/g, (d) => target[BN_DIGITS.indexOf(d)]);
  }
  /** Localize a Latin-digit number string for display. */
  function localizeDigits(text, code) {
    const target = DIGITS[code];
    if (!target) return String(text);
    return String(text).replace(/[0-9]/g, (d) => target[Number(d)]);
  }

  const sortedKeysCache = new WeakMap();
  function sortedKeys(pack) {
    let keys = sortedKeysCache.get(pack);
    if (!keys) {
      keys = Object.keys(pack.phrases || {})
        .filter((k) => k && pack.phrases[k] != null)
        .sort((a, b) => b.length - a.length);
      sortedKeysCache.set(pack, keys);
    }
    return keys;
  }

  /** Translate one text-node string. Longest phrase wins. */
  function translateText(text, pack, code) {
    if (!text || code === 'bn' || !pack) return text;
    let out = String(text);
    // Packs were keyed on the pre-rename Bangla source; normalise the
    // new name back for lookup, then restore it in the result.
    out = out.split('MintKeeper').join('সহজ ক্লিয়ার');
    if (/[\u0980-\u09FF]/.test(out)) {
      for (const key of sortedKeys(pack)) {
        if (out.includes(key)) out = out.split(key).join(pack.phrases[key]);
      }
    }
    out = out.split('সহজ ক্লিয়ার').join('MintKeeper')
      .split('Sohoj Clear').join('MintKeeper');
    return convertDigits(out, code);
  }

  /* ----- DOM application (browser only) ----- */
  const originals = new WeakMap(); // text node -> Bangla original
  const attrOriginals = new WeakMap(); // element -> {attr: original}
  let applying = false;

  function skipNode(node) {
    let el = node.parentElement;
    while (el) {
      if (el.classList && (el.classList.contains('no-i18n') ||
          el.tagName === 'CODE' || el.tagName === 'SCRIPT' ||
          el.tagName === 'STYLE')) return true;
      el = el.parentElement;
    }
    return false;
  }

  function applyTo(root, pack, code) {
    if (!root || typeof document === 'undefined') return;
    applying = true;
    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        if (skipNode(node)) continue;
        if (!originals.has(node)) {
          if (!/[\u0980-\u09FF]/.test(node.nodeValue)) continue;
          originals.set(node, node.nodeValue);
        }
        const original = originals.get(node);
        const next = code === 'bn' ? original
          : translateText(original, pack, code);
        if (node.nodeValue !== next) node.nodeValue = next;
      }
      const els = root.querySelectorAll
        ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
      for (const el of els) {
        let saved = attrOriginals.get(el);
        if (!saved) { saved = {}; attrOriginals.set(el, saved); }
        for (const attr of ['placeholder', 'title', 'aria-label']) {
          const value = el.getAttribute(attr);
          if (value == null) continue;
          if (!(attr in saved)) {
            if (!/[\u0980-\u09FF]/.test(value)) continue;
            saved[attr] = value;
          }
          const next = code === 'bn' ? saved[attr]
            : translateText(saved[attr], pack, code);
          if (value !== next) el.setAttribute(attr, next);
        }
      }
    } finally {
      applying = false;
    }
  }

  function loadPack(code) {
    if (code === 'bn') return Promise.resolve(null);
    global.MintKeeperPacks = global.MintKeeperPacks || {};
    if (global.MintKeeperPacks[code]) {
      return Promise.resolve(global.MintKeeperPacks[code]);
    }
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'lang/' + code + '.js';
      script.onload = () => resolve(global.MintKeeperPacks[code] || null);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });
  }

  const api = {
    LANGS, langInfo, isLang, convertDigits, localizeDigits,
    translateText, applyTo, loadPack,
    isApplying: () => applying,
  };
  global.MintKeeperI18n = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
