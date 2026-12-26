const test = require('node:test');
const assert = require('node:assert/strict');
const Q = require('../quote.js');

test('OMR totals with 5% VAT', () => {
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
