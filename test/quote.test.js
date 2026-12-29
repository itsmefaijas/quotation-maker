const test = require('node:test');
const assert = require('node:assert/strict');
const Q = require('../quote.js');

test('RO (Omani rial) totals with 5% VAT', () => {
  const t = Q.totals({ currency: 'OMR', vatPercent: 5, items: [
    { description: 'Website design', qty: 1, unitPrice: 250 },
    { description: 'Hosting (months)', qty: 12, unitPrice: 4.5 }
  ] });
  assert.equal(t.decimals, 3);
  assert.equal(t.net, 304000);
  assert.equal(t.vat, 15200);
  assert.equal(t.total, 319200);
  assert.equal(Q.show(t.total, 3), '319.200');
});

test('discount before VAT, exempt lines, AED decimals', () => {
  const t = Q.totals({ currency: 'AED', vatPercent: 5, discountPercent: 10, items: [
    { description: 'A', qty: 2, unitPrice: 100 },
    { description: 'B', qty: 1, unitPrice: 50, vatExempt: true }
  ] });
  assert.equal(t.gross, 25000);
  assert.equal(t.discount, 2500);
  assert.equal(t.net, 22500);
  assert.equal(t.vat, 900); // 5% of 180.00
  assert.equal(Q.show(t.total, 2), '234.00');
});

test('empty rows are ignored, rounding is per line', () => {
  const t = Q.totals({ currency: 'OMR', vatPercent: 5, items: [{}, { description: '', qty: 0, unitPrice: 0 }, { description: 'x', qty: 3, unitPrice: 0.333 }] });
  assert.equal(t.lines.length, 1);
  assert.equal(t.net, 999);
  assert.equal(t.vat, 50);
});

test('number formatting and next quote number', () => {
  assert.equal(Q.show(123456789, 3), '123,456.789');
  assert.equal(Q.show(-500, 2), '-5.00');
  assert.equal(Q.nextNumber('Q-2027-0009'), 'Q-2027-0010');
  assert.equal(Q.nextNumber(''), 'Q-0001');
  assert.equal(Q.nextNumber('QT-99'), 'QT-100');
});

const rec = (no, extra) => Object.assign({ qNo: no, qDate: '2027-01-05', qValid: '2027-01-19', cur: 'OMR', vat: 5, disc: 0, client: 'Al Noor Trading', sName: 'Faijas Web', items: [{ description: 'Website design', qty: 1, unitPrice: 250 }, { description: 'Hosting', qty: 12, unitPrice: 4.5, unitName: 'months' }] }, extra);

test('per-line discount then overall discount', () => {
  const t = Q.totals({ currency: 'OMR', vatPercent: 5, discountPercent: 10, items: [{ description: 'A', qty: 1, unitPrice: 100, discountPercent: 20 }] });
  assert.equal(t.gross, 100000); assert.equal(t.discount, 28000); assert.equal(t.net, 72000); assert.equal(t.vat, 3600);
  assert.equal(t.lines[0].lineDiscount, 20);
});

test('saved list: upsert, search, pipeline', () => {
  let list = Q.upsert([], rec('Q-2027-0001'));
  list = Q.upsert(list, rec('Q-2027-0002', { client: 'Sohar Clinic', status: 'sent' }));
  list = Q.upsert(list, rec('Q-2027-0001', { status: 'accepted' }));
  assert.equal(list.length, 2); assert.equal(list[0].qNo, 'Q-2027-0001'); assert.equal(list[0].status, 'accepted');
  assert.equal(Q.searchSaved(list, 'sohar').length, 1); assert.equal(Q.searchSaved(list, 'hosting').length, 2); assert.equal(Q.searchSaved(list, '', 'accepted').length, 1);
  const p = Q.pipeline(list); assert.equal(p.sent.count, 1); assert.equal(p.accepted.byCurrency.OMR, 319200); assert.equal(p.draft.count, 0);
});

test('convert to invoice, text and CSV, days left', () => {
  const inv = Q.convert(rec('Q-2027-0001'), 'invoice', [{ qNo: 'INV-2027-0004' }]);
  assert.equal(inv.qNo, 'INV-2027-0005'); assert.equal(inv.kind, 'invoice'); assert.equal(inv.from, 'Q-2027-0001'); assert.equal(inv.items.length, 2);
  assert.equal(Q.convert(rec('Q-1'), 'proforma', []).qNo, 'PI-2027-0001');
  const txt = Q.asText(rec('Q-2027-0001')); assert.match(txt, /Quotation Q-2027-0001 from Faijas Web/); assert.match(txt, /2\. Hosting · 12 months × 4\.500 = RO 54\.000/); assert.match(txt, /Total: RO 319\.200/);
  const csv = Q.itemsCsv(rec('Q-1')).trim().split('\n'); assert.equal(csv[0], 'description,qty,unit,unit_price,net,vat'); assert.equal(csv[1], 'Website design,1,,250.000,250.000,12.500');
  assert.equal(Q.daysLeft('2027-01-19', '2027-01-05'), 14); assert.equal(Q.daysLeft('2027-01-01', '2027-01-05'), -4);
});
