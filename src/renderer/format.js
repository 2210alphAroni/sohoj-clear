'use strict';
/**
 * MintKeeper — pure formatting + operation final-state wording.
 *
 * Loaded as a plain script in the sandboxed renderer (window.MintKeeperFormat)
 * and required directly by node:test, so the exact strings the user
 * sees at the end of an operation are regression-tested. The rule this
 * file exists to enforce: every operation log ends with a clear final
 * line — never a perpetual "খোঁজা হচ্ছে… / চলছে…" after it finished.
 */
(function (global) {
  function bnDigits(s) {
    const map = { 0: '০', 1: '১', 2: '২', 3: '৩', 4: '৪', 5: '৫', 6: '৬', 7: '৭', 8: '৮', 9: '৯' };
    return String(s).replace(/[0-9]/g, (d) => map[d]);
  }

  const LOCALES = { bn: 'bn-BD-u-nu-beng', en: 'en-GB', zh: 'zh-CN', hi: 'hi-IN-u-nu-deva',
    es: 'es-ES', ar: 'ar-EG', fr: 'fr-FR', pt: 'pt-BR', ru: 'ru-RU',
    ur: 'ur-PK-u-nu-arabext', id: 'id-ID', de: 'de-DE' };
  const DIGITS = { bn: '০১২৩৪৫৬৭৮৯', hi: '०१२३४५६७८९',
    ar: '٠١٢٣٤٥٦٧٨٩', ur: '۰۱۲۳۴۵۶۷۸۹' };
  const BYTE_WORD = { bn: 'বাইট', en: 'bytes', zh: '字节', hi: 'बाइट',
    es: 'bytes', ar: 'بايت', fr: 'octets', pt: 'bytes', ru: 'байт',
    ur: 'بائٹس', id: 'byte', de: 'Bytes' };
  const TIME_WORDS = {
    bn: ['সেকেন্ড', 'মিনিট', 'ঘণ্টা'], en: ['seconds', 'minutes', 'hours'],
    zh: ['秒', '分钟', '小时'], hi: ['सेकंड', 'मिनट', 'घंटे'],
    es: ['segundos', 'minutos', 'horas'], ar: ['ثانية', 'دقيقة', 'ساعة'],
    fr: ['secondes', 'minutes', 'heures'], pt: ['segundos', 'minutos', 'horas'],
    ru: ['секунд', 'минут', 'часов'], ur: ['سیکنڈ', 'منٹ', 'گھنٹے'],
    id: ['detik', 'menit', 'jam'], de: ['Sekunden', 'Minuten', 'Stunden'],
  };
  const ABOUT_WORD = { bn: 'প্রায়', en: 'about', zh: '约', hi: 'लगभग',
    es: 'unos', ar: 'حوالي', fr: 'environ', pt: 'cerca de', ru: 'около',
    ur: 'تقریباً', id: 'sekitar', de: 'etwa' };
  const RANGE_WORDS = { bn: ['আনুমানিক', 'থেকে'], en: ['estimated', 'to'],
    zh: ['预计', '到'], hi: ['अनुमानित', 'से'], es: ['estimado', 'a'],
    ar: ['تقديرياً', 'إلى'], fr: ['estimé', 'à'], pt: ['estimado', 'a'],
    ru: ['примерно', 'до'], ur: ['اندازاً', 'سے'], id: ['perkiraan', 'sampai'],
    de: ['geschätzt', 'bis'] };

  function localizeDigits(text, lang) {
    const target = DIGITS[lang];
    if (!target) return String(text);
    return String(text).replace(/[0-9]/g, (d) => target[Number(d)]);
  }
  function numText(value, lang) {
    try {
      return new Intl.NumberFormat(LOCALES[lang] || 'en-GB',
        { maximumFractionDigits: 1 }).format(value);
    } catch { return localizeDigits(String(value), lang); }
  }

  function fmtSize(bytes, lang) {
    const code = LOCALES[lang] ? lang : 'bn';
    const units = [BYTE_WORD[code], 'KB', 'MB', 'GB', 'TB'];
    if (!bytes || bytes <= 0) return numText(0, code) + ' ' + units[0];
    let v = bytes;
    let i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i += 1; }
    const num = i === 0 ? Math.round(v) : Number(v.toFixed(v >= 100 ? 0 : 1));
    return numText(num, code) + ' ' + units[i];
  }

  function fmtCount(n, lang) {
    const code = LOCALES[lang] ? lang : 'bn';
    try {
      return new Intl.NumberFormat(LOCALES[code]).format(Number(n || 0));
    } catch { return localizeDigits(String(Number(n || 0)), code); }
  }

  const MONTHS_BN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];

  function dayPeriodBn(hour) {
    if (hour < 4) return 'রাত';
    if (hour < 6) return 'ভোর';
    if (hour < 12) return 'সকাল';
    if (hour < 15) return 'দুপুর';
    if (hour < 18) return 'বিকেল';
    if (hour < 20) return 'সন্ধ্যা';
    return 'রাত';
  }

  /** Natural Bangla date+time: "১২ ডিসেম্বর, ২০২৬ বিকেল ৪:৪৮" (no PM). */
  function fmtDate(iso, lang) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso || '');
    if (lang && lang !== 'bn' && LOCALES[lang]) {
      try {
        return new Intl.DateTimeFormat(LOCALES[lang], {
          day: 'numeric', month: 'long', year: 'numeric',
          hour: 'numeric', minute: '2-digit',
        }).format(d);
      } catch { /* fall through to Bangla */ }
    }
    const hour24 = d.getHours();
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    const minute = String(d.getMinutes()).padStart(2, '0');
    return bnDigits(String(d.getDate())) + ' ' + MONTHS_BN[d.getMonth()] + ', ' +
      bnDigits(String(d.getFullYear())) + ' ' + dayPeriodBn(hour24) + ' ' +
      bnDigits(String(hour12)) + ':' + bnDigits(minute);
  }

  function fmtDuration(sec, lang) {
    const code = LOCALES[lang] ? lang : 'bn';
    const words = TIME_WORDS[code];
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (s < 60) return numText(s, code) + ' ' + words[0];
    const m = Math.floor(s / 60);
    const rest = s % 60;
    if (m < 60) {
      return numText(m, code) + ' ' + words[1] +
        (rest >= 15 ? ' ' + numText(rest, code) + ' ' + words[0] : '');
    }
    const h = Math.floor(m / 60);
    return numText(h, code) + ' ' + words[2] + ' ' +
      numText(m % 60, code) + ' ' + words[1];
  }

  function fmtRange(lowSec, highSec, lang) {
    const code = LOCALES[lang] ? lang : 'bn';
    if (highSec - lowSec < 45) {
      return ABOUT_WORD[code] + ' ' + fmtDuration((lowSec + highSec) / 2, code);
    }
    const words = RANGE_WORDS[code];
    return words[0] + ' ' + fmtDuration(lowSec, code) + ' ' + words[1] +
      ' ' + fmtDuration(highSec, code);
  }

  /**
   * Final log lines for an update check. Exactly one of these ends
   * every check, so the log can never contradict the status card.
   */
  function updateCheckFinalLines(result) {
    if (!result) return ['খোঁজা শেষ হয়নি — আবার চেষ্টা করো।'];
    const lines = [];
    if (result.refreshError) {
      lines.push('নতুন তালিকা আনা যায়নি — আগের জানা তালিকা থেকে দেখানো হচ্ছে।');
    }
    if (!result.ok) {
      const kind = result.error && result.error.kind;
      lines.push(kind === 'cancelled'
        ? 'খোঁজা বাতিল হয়েছে — পাসওয়ার্ডের জানালা বাতিল করা হয়েছিল।'
        : 'খোঁজা শেষ হয়নি — ওপরের বার্তা দেখে আবার চেষ্টা করো।');
      return lines;
    }
    if (!result.count) {
      lines.push('খোঁজা শেষ — কোনো নতুন আপডেট নেই। সব আপডেট হয়ে আছে।');
    } else {
      lines.push('খোঁজা শেষ — ' + fmtCount(result.count) + 'টি আপডেট পাওয়া গেছে।');
    }
    return lines;
  }

  /** Final log line for installing system updates. */
  function updateInstallFinalLine(result) {
    if (result && result.ok) return 'আপডেট শেষ — সব আপডেট হয়ে গেছে।';
    const kind = result && result.error && result.error.kind;
    if (kind === 'cancelled') return 'আপডেট বাতিল হয়েছে — পাসওয়ার্ডের জানালা বাতিল করা হয়েছিল।';
    if (kind === 'timeout') return 'আপডেট থামানো হয়েছে — অনেক বেশি সময় লাগছিল।';
    return 'আপডেট শেষ হয়নি — ওপরের বার্তা দেখে আবার চেষ্টা করো।';
  }

  /** Final log line for an app install/uninstall. action: 'install'|'uninstall'. */
  function appActionFinalLine(action, name, result) {
    const verb = action === 'install' ? 'বসানো' : 'সরানো';
    if (result && result.ok) return name + ' ' + verb + ' শেষ — হয়ে গেছে।';
    const kind = result && result.error && result.error.kind;
    if (kind === 'cancelled') {
      return name + ' ' + verb + ' বাতিল হয়েছে — পাসওয়ার্ডের জানালা বাতিল করা হয়েছিল।';
    }
    return name + ' ' + verb + ' শেষ হয়নি — ওপরের বার্তা দেখে আবার চেষ্টা করো।';
  }

  const api = {
    bnDigits, fmtSize, fmtCount, fmtDate, fmtDuration, fmtRange,
    updateCheckFinalLines, updateInstallFinalLine, appActionFinalLine,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.MintKeeperFormat = api;
})(typeof window !== 'undefined' ? window : globalThis);
