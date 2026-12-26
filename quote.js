/* Quotation totals in integer minor units. Browser: window.Quote. Node: require('./quote.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Quote = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DECIMALS = { OMR: 3, AED: 2, SAR: 2, QAR: 2, BHD: 3, KWD: 3, USD: 2 };

  function minor(x, d) { var n = Number(x); return isFinite(n) ? Math.round(n * Math.pow(10, d)) : 0; }
  function show(m, d) { var neg = m < 0; m = Math.abs(m); var s = (m / Math.pow(10, d)).toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, ','); return (neg ? '-' : '') + s; }

  /**
   * q: { currency, vatPercent, discountPercent, items: [{ description, qty, unitPrice, vatExempt }] }
   * Discount applies to each line before VAT. VAT is worked out per line and summed.
   */
  function totals(q) {
    var d = DECIMALS[q.currency] != null ? DECIMALS[q.currency] : 2;
    var vatP = Number(q.vatPercent) || 0, discP = Math.min(100, Math.max(0, Number(q.discountPercent) || 0));
    var gross = 0, discount = 0, net = 0, vat = 0;
    var lines = (q.items || []).filter(function (it) { return it && (it.description || Number(it.qty) || Number(it.unitPrice)); }).map(function (it) {
      var qty = Number(it.qty) || 0;
      var lineGross = Math.round(minor(it.unitPrice, d) * qty);
      var lineDisc = Math.round(lineGross * discP / 100);
      var lineNet = lineGross - lineDisc;
      var lineVat = it.vatExempt ? 0 : Math.round(lineNet * vatP / 100);
      gross += lineGross; discount += lineDisc; net += lineNet; vat += lineVat;
      return { description: it.description || '', qty: qty, unit: minor(it.unitPrice, d), gross: lineGross, net: lineNet, vat: lineVat, vatExempt: !!it.vatExempt };
    });
    return { decimals: d, lines: lines, gross: gross, discount: discount, net: net, vat: vat, total: net + vat };
  }

  function nextNumber(prev, prefix) {
    var m = /(\d+)\s*$/.exec(prev || '');
    if (!m) return (prefix || 'Q-') + '0001';
    var n = String(+m[1] + 1);
    while (n.length < m[1].length) n = '0' + n;
    return prev.slice(0, m.index) + n;
  }

  return { DECIMALS: DECIMALS, totals: totals, show: show, minor: minor, nextNumber: nextNumber };
});
