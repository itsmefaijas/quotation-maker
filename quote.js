/* Quotation totals in integer minor units. Browser: window.Quote. Node: require('./quote.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Quote = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /** currency shown to people: RO for the Omani rial */
  function label(cur) { return cur === 'OMR' ? 'RO' : cur; }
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
      var ld = Math.min(100, Math.max(0, Number(it.discountPercent) || 0));
      var lineDisc = Math.round(lineGross * ld / 100); lineDisc += Math.round((lineGross - lineDisc) * discP / 100);
      var lineNet = lineGross - lineDisc;
      var lineVat = it.vatExempt ? 0 : Math.round(lineNet * vatP / 100);
      gross += lineGross; discount += lineDisc; net += lineNet; vat += lineVat;
      return { description: it.description || '', qty: qty, unit: minor(it.unitPrice, d), gross: lineGross, net: lineNet, vat: lineVat, vatExempt: !!it.vatExempt, unitName: it.unitName || '', lineDiscount: ld };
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


  var KINDS = {
    quote: { en: 'QUOTATION', ar: 'عرض سعر', prefix: 'Q-' },
    proforma: { en: 'PROFORMA INVOICE', ar: 'فاتورة مبدئية', prefix: 'PI-' },
    invoice: { en: 'TAX INVOICE', ar: 'فاتورة ضريبية', prefix: 'INV-' }
  };
  var STATUSES = ['draft', 'sent', 'accepted', 'declined'];
  /** Insert or replace a saved document by its number; newest first. */
  function upsert(list, rec) {
    var out = (list || []).filter(function (r) { return r.qNo !== rec.qNo; });
    out.unshift(rec); return out;
  }
  /** Saved documents matching words in the number, client or items, and an optional status. */
  function searchSaved(list, q, status) {
    var words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    return (list || []).filter(function (r) {
      if (status && (r.status || 'draft') !== status) return false;
      var hay = [r.qNo, r.client, r.sName].concat((r.items || []).map(function (i) { return i.description; })).join(' ').toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
  }
  /** Count and value of saved documents per status (value in each currency's minor units). */
  function pipeline(list) {
    var out = {}; STATUSES.forEach(function (s) { out[s] = { count: 0, byCurrency: {} }; });
    (list || []).forEach(function (r) {
      var s = out[r.status || 'draft'] || out.draft, t = totals({ currency: r.cur || r.currency, vatPercent: r.vat != null ? r.vat : r.vatPercent, discountPercent: r.disc != null ? r.disc : r.discountPercent, items: r.items });
      s.count++; s.byCurrency[r.cur || r.currency] = (s.byCurrency[r.cur || r.currency] || 0) + t.total;
    });
    return out;
  }
  /** Turn a quotation into another kind of document with a new number, keeping its items. */
  function convert(rec, kind, existing) {
    var k = KINDS[kind] || KINDS.invoice, y = (rec.qDate || '').slice(0, 4) || String(new Date().getFullYear());
    var prefix = k.prefix + y + '-', last = '';
    (existing || []).forEach(function (r) { if (String(r.qNo || '').indexOf(prefix) === 0 && r.qNo > last) last = r.qNo; });
    var copy = JSON.parse(JSON.stringify(rec)); copy.kind = kind; copy.qNo = nextNumber(last, prefix); copy.status = 'draft'; copy.from = rec.qNo;
    return copy;
  }
  /** Plain-text version for WhatsApp or email. */
  function asText(rec) {
    var t = totals({ currency: rec.cur, vatPercent: rec.vat, discountPercent: rec.disc, items: rec.items }), s = function (m) { return show(m, t.decimals); }, k = KINDS[rec.kind] || KINDS.quote;
    var L = [k.en.charAt(0) + k.en.slice(1).toLowerCase() + ' ' + rec.qNo + (rec.sName ? ' from ' + rec.sName : ''), 'Date: ' + rec.qDate + (rec.kind === 'invoice' ? '' : ' · Valid until: ' + rec.qValid), ''];
    t.lines.forEach(function (l, i) { L.push((i + 1) + '. ' + (l.description || 'Item') + ' · ' + l.qty + (l.unitName ? ' ' + l.unitName : '') + ' × ' + s(l.unit) + ' = ' + label(rec.cur) + ' ' + s(l.net)); });
    L.push('', 'Subtotal: ' + label(rec.cur) + ' ' + s(t.gross));
    if (t.discount) L.push('Discount: − ' + label(rec.cur) + ' ' + s(t.discount));
    L.push('VAT (' + (rec.vat || 0) + '%): ' + label(rec.cur) + ' ' + s(t.vat), 'Total: ' + label(rec.cur) + ' ' + s(t.total));
    return L.join('\n');
  }
  /** Items as CSV. */
  function itemsCsv(rec) {
    var t = totals({ currency: rec.cur, vatPercent: rec.vat, discountPercent: rec.disc, items: rec.items }), s = function (m) { return show(m, t.decimals).replace(/,/g, ''); };
    var q = function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return ['description,qty,unit,unit_price,net,vat'].concat(t.lines.map(function (l) { return [q(l.description), l.qty, q(l.unitName || ''), s(l.unit), s(l.net), s(l.vat)].join(','); })).join('\n') + '\n';
  }
  /** Days left before a quotation expires (negative when expired). today: 'YYYY-MM-DD'. */
  function daysLeft(validUntil, today) {
    var p = function (d) { var x = String(d).split('-'); return Date.UTC(+x[0], +x[1] - 1, +x[2]); };
    if (!validUntil) return null; return Math.round((p(validUntil) - p(today)) / 86400000);
  }

  return { label: label, KINDS: KINDS, STATUSES: STATUSES, upsert: upsert, searchSaved: searchSaved, pipeline: pipeline, convert: convert, asText: asText, itemsCsv: itemsCsv, daysLeft: daysLeft, DECIMALS: DECIMALS, totals: totals, show: show, minor: minor, nextNumber: nextNumber };
});
