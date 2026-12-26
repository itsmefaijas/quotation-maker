/*
 * Amount in words for Gulf currencies, in English and Arabic.
 * Pure functions, no DOM. Browser: window.AmountWords. Node: require('./words.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AmountWords = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // gender of the Arabic noun: 'm' or 'f'
  var CURRENCIES = {
    OMR: { decimals: 3, en: ['Omani Rial', 'Omani Rials', 'Baisa', 'Baisa'], ar: ['ريال عماني', 'بيسة'], arGender: ['m', 'f'] },
    AED: { decimals: 2, en: ['UAE Dirham', 'UAE Dirhams', 'Fil', 'Fils'], ar: ['درهم إماراتي', 'فلس'], arGender: ['m', 'm'] },
    SAR: { decimals: 2, en: ['Saudi Riyal', 'Saudi Riyals', 'Halala', 'Halalas'], ar: ['ريال سعودي', 'هللة'], arGender: ['m', 'f'] },
    QAR: { decimals: 2, en: ['Qatari Riyal', 'Qatari Riyals', 'Dirham', 'Dirhams'], ar: ['ريال قطري', 'درهم'], arGender: ['m', 'm'] },
    BHD: { decimals: 3, en: ['Bahraini Dinar', 'Bahraini Dinars', 'Fil', 'Fils'], ar: ['دينار بحريني', 'فلس'], arGender: ['m', 'm'] },
    KWD: { decimals: 3, en: ['Kuwaiti Dinar', 'Kuwaiti Dinars', 'Fil', 'Fils'], ar: ['دينار كويتي', 'فلس'], arGender: ['m', 'm'] }
  };
  var MAX = 999999999999;

  /** Parse "12,345.678" into { whole, minor } integers without floating point. */
  function parse(input, decimals) {
    var s = String(input == null ? '' : input).trim().replace(/[,\s]/g, '');
    s = s.replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x660); }).replace('٫', '.');
    if (!/^\d+(\.\d+)?$/.test(s) && !/^\.\d+$/.test(s)) throw new Error('Enter a number like 1250.500');
    var parts = s.split('.');
    var frac = parts[1] || '';
    if (frac.length > decimals) throw new Error('This currency has ' + decimals + ' decimal places at most');
    var whole = parseInt(parts[0] || '0', 10);
    if (whole > MAX) throw new Error('Amount is too large (max 999,999,999,999)');
    var minor = parseInt((frac + '000').slice(0, decimals) || '0', 10);
    return { whole: whole, minor: minor };
  }

  // ---------- English ----------
  var ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  var SCALES = ['', 'thousand', 'million', 'billion'];

  function enBelow1000(n) {
    var out = [];
    if (n >= 100) { out.push(ONES[Math.floor(n / 100)] + ' hundred'); n %= 100; }
    if (n >= 20) out.push(TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''));
    else if (n > 0) out.push(ONES[n]);
    return out.join(' ');
  }

  function enNumber(n) {
    if (n === 0) return 'zero';
    var groups = [], i = 0;
    while (n > 0) { var g = n % 1000; if (g) groups.unshift(enBelow1000(g) + (SCALES[i] ? ' ' + SCALES[i] : '')); n = Math.floor(n / 1000); i++; }
    return groups.join(' ');
  }

  // ---------- Arabic ----------
  var AR_M = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة'];
  var AR_F = ['', 'واحدة', 'اثنتان', 'ثلاث', 'أربع', 'خمس', 'ست', 'سبع', 'ثماني', 'تسع', 'عشر'];
  var AR_TENS = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  var AR_HUNDREDS = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  // [one, two, 3-10 plural, 11+ form]
  var AR_SCALES = [null, ['ألف', 'ألفان', 'آلاف', 'ألف'], ['مليون', 'مليونان', 'ملايين', 'مليون'], ['مليار', 'ملياران', 'مليارات', 'مليار']];

  /** 1..999 in Arabic. g = gender of the counted noun ('m' or 'f'). */
  function arBelow1000(n, g) {
    var parts = [];
    var h = Math.floor(n / 100), r = n % 100;
    if (h) parts.push(AR_HUNDREDS[h]);
    if (r) {
      var ones = r % 10, tens = Math.floor(r / 10);
      // AR_M holds the forms used with a masculine noun (so 3-10 end in ة), AR_F with a feminine noun
      if (r <= 10) parts.push(g === 'm' ? AR_M[r] : AR_F[r]);
      else if (r === 11) parts.push(g === 'm' ? 'أحد عشر' : 'إحدى عشرة');
      else if (r === 12) parts.push(g === 'm' ? 'اثنا عشر' : 'اثنتا عشرة');
      else if (r < 20) parts.push((g === 'm' ? AR_M[ones] : AR_F[ones]) + ' ' + (g === 'm' ? 'عشر' : 'عشرة'));
      else {
        var u = ones ? (ones === 1 ? (g === 'm' ? 'واحد' : 'إحدى') : ones === 2 ? (g === 'm' ? 'اثنان' : 'اثنتان') : (g === 'm' ? AR_M[ones] : AR_F[ones])) : '';
        parts.push(u ? u + ' و' + AR_TENS[tens] : AR_TENS[tens]);
      }
    }
    return parts.join(' و');
  }

  /** Whole number in Arabic words, counting a noun of gender g. */
  function arNumber(n, g) {
    if (n === 0) return 'صفر';
    var groups = [], i = 0;
    while (n > 0) {
      var v = n % 1000;
      if (v) {
        var txt;
        if (i === 0) txt = arBelow1000(v, g);
        else {
          var sc = AR_SCALES[i];
          if (v === 1) txt = sc[0];
          else if (v === 2) txt = sc[1];
          else if (v <= 10) txt = arBelow1000(v, 'm') + ' ' + sc[2];
          else txt = arBelow1000(v, 'm') + ' ' + sc[3];
        }
        groups.unshift(txt);
      }
      n = Math.floor(n / 1000); i++;
    }
    return groups.join(' و');
  }

  function cap(s) { return s.replace(/(^|[\s-])([a-z])/g, function (_, a, b) { return a + b.toUpperCase(); }); }

  /**
   * opts: { only: true, upper: false }
   * returns { en, ar, whole, minor, decimals }
   */
  function toWords(amount, code, opts) {
    opts = opts || {};
    var c = CURRENCIES[code];
    if (!c) throw new Error('Unknown currency ' + code);
    var p = parse(amount, c.decimals);
    var only = opts.only !== false;

    // English
    var enParts = [];
    if (p.whole > 0 || p.minor === 0) enParts.push(enNumber(p.whole) + ' ' + (p.whole === 1 ? c.en[0] : c.en[1]));
    if (p.minor > 0) enParts.push(enNumber(p.minor) + ' ' + (p.minor === 1 ? c.en[2] : c.en[3]));
    var en = enParts.map(cap).join(' and ') + (only ? ' Only' : '');
    if (opts.upper) en = en.toUpperCase();

    // Arabic
    var arParts = [];
    if (p.whole > 0 || p.minor === 0) {
      arParts.push(p.whole === 1 ? c.ar[0] + ' ' + (c.arGender[0] === 'm' ? 'واحد' : 'واحدة')
        : p.whole === 2 ? arNumber(2, c.arGender[0]) + ' ' + c.ar[0]
        : arNumber(p.whole, c.arGender[0]) + ' ' + c.ar[0]);
    }
    if (p.minor > 0) arParts.push(arNumber(p.minor, c.arGender[1]) + ' ' + c.ar[1]);
    var ar = arParts.join(' و');
    if (only) ar = 'فقط ' + ar + ' لا غير';

    return { en: en, ar: ar, whole: p.whole, minor: p.minor, decimals: c.decimals };
  }

  return { CURRENCIES: CURRENCIES, parse: parse, enNumber: enNumber, arNumber: arNumber, toWords: toWords };
});
