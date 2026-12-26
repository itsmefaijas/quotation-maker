(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'qm-draft';
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  var FIELDS = ['sName', 'sInfo', 'qNo', 'qDate', 'qValid', 'cur', 'vat', 'disc', 'client', 'terms'];
  var state = { items: [], logo: '' };

  function fresh(prevNo) {
    var t = new Date(), v = new Date(t.getTime() + 14 * 86400000);
    $('qNo').value = Quote.nextNumber(prevNo || '', 'Q-' + t.getFullYear() + '-');
    $('qDate').value = iso(t); $('qValid').value = iso(v); $('client').value = '';
    state.items = [{ description: '', qty: 1, unitPrice: '' }];
  }

  function load() {
    var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    if (!d) { fresh(); return; }
    FIELDS.forEach(function (f) { if (d[f] != null) $(f).value = d[f]; });
    state.items = d.items && d.items.length ? d.items : [{ description: '', qty: 1, unitPrice: '' }];
    state.logo = d.logo || '';
  }
  function save() {
    var d = { items: state.items, logo: state.logo };
    FIELDS.forEach(function (f) { d[f] = $(f).value; });
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (_) { /* logo too big */ }
  }

  function renderItems() {
    var box = $('items'); box.innerHTML = '';
    state.items.forEach(function (it, i) {
      var row = el('div', null, 'it');
      var d = el('input'); d.value = it.description || ''; d.placeholder = 'Item or service'; d.setAttribute('aria-label', 'Description');
      var q = el('input'); q.type = 'number'; q.min = 0; q.step = 'any'; q.value = it.qty; q.setAttribute('aria-label', 'Quantity');
      var p = el('input'); p.type = 'number'; p.min = 0; p.step = 'any'; p.value = it.unitPrice; p.setAttribute('aria-label', 'Unit price');
      var x = el('input'); x.type = 'checkbox'; x.checked = !!it.vatExempt; x.title = 'VAT exempt';
      var del = el('button', '✕', 'x'); del.type = 'button'; del.setAttribute('aria-label', 'Remove item');
      d.oninput = function () { it.description = d.value; update(); };
      q.oninput = function () { it.qty = q.value; update(); };
      p.oninput = function () { it.unitPrice = p.value; update(); };
      x.onchange = function () { it.vatExempt = x.checked; update(); };
      del.onclick = function () { state.items.splice(i, 1); if (!state.items.length) state.items.push({ description: '', qty: 1, unitPrice: '' }); renderItems(); update(); };
      [d, q, p, x, del].forEach(function (n) { row.appendChild(n); });
      box.appendChild(row);
    });
  }

  function update() {
    var cur = $('cur').value;
    var t = Quote.totals({ currency: cur, vatPercent: $('vat').value, discountPercent: $('disc').value, items: state.items });
    var s = function (m) { return Quote.show(m, t.decimals); };
    var doc = $('doc'); doc.innerHTML = '';
    var head = el('div', null, 'head');
    var left = el('div');
    if (state.logo) { var img = el('img'); img.src = state.logo; img.alt = 'Logo'; left.appendChild(img); }
    left.appendChild(el('div', $('sName').value || 'Your Company', 'nm')).style.fontWeight = '700';
    left.appendChild(el('div', $('sInfo').value, 'pre'));
    var right = el('div'); right.style.textAlign = 'end';
    right.appendChild(el('h2', 'QUOTATION'));
    right.appendChild(el('div', 'No. ' + $('qNo').value));
    right.appendChild(el('div', 'Date: ' + $('qDate').value));
    right.appendChild(el('div', 'Valid until: ' + $('qValid').value));
    head.appendChild(left); head.appendChild(right); doc.appendChild(head);
    if ($('client').value) { doc.appendChild(el('b', 'To')); doc.appendChild(el('div', $('client').value, 'pre')); }
    var tbl = el('table'), thead = el('thead'), tr = el('tr');
    ['#', 'Description', 'Qty', 'Unit price', 'VAT', 'Amount'].forEach(function (h) { tr.appendChild(el('th', h)); });
    thead.appendChild(tr); tbl.appendChild(thead);
    var tb = el('tbody');
    t.lines.forEach(function (l, i) {
      var r = el('tr');
      [String(i + 1), l.description, String(l.qty), s(l.unit), l.vatExempt ? '0%' : s(l.vat), s(l.net)].forEach(function (v) { r.appendChild(el('td', v)); });
      tb.appendChild(r);
    });
    tbl.appendChild(tb); tbl.style.margin = '1rem 0'; doc.appendChild(tbl);
    var sum = el('div', null, 'sum');
    function line(k, v, cls) { var d = el('div', null, cls); d.appendChild(el('span', k)); d.appendChild(el('span', v)); sum.appendChild(d); }
    line('Subtotal', cur + ' ' + s(t.gross));
    if (t.discount) line('Discount (' + $('disc').value + '%)', '− ' + cur + ' ' + s(t.discount));
    line('VAT (' + ($('vat').value || 0) + '%)', cur + ' ' + s(t.vat));
    line('Total', cur + ' ' + s(t.total), 'grand');
    doc.appendChild(sum);
    if (AmountWords.CURRENCIES[cur] && t.total >= 0) {
      try {
        var w = AmountWords.toWords((t.total / Math.pow(10, t.decimals)).toFixed(t.decimals), cur);
        var wd = el('div', null, 'words'); wd.appendChild(el('div', w.en)); var ar = el('div', w.ar); ar.dir = 'rtl'; ar.lang = 'ar'; wd.appendChild(ar); doc.appendChild(wd);
      } catch (_) {}
    }
    if ($('terms').value) { doc.appendChild(el('b', 'Terms')); doc.appendChild(el('div', $('terms').value, 'pre')); }
    save();
  }

  load(); renderItems(); update();
  FIELDS.forEach(function (f) { $(f).addEventListener('input', update); $(f).addEventListener('change', update); });
  $('add').onclick = function () { state.items.push({ description: '', qty: 1, unitPrice: '' }); renderItems(); update(); };
  $('new').onclick = function () { fresh($('qNo').value); renderItems(); update(); };
  $('print').onclick = $('printTop').onclick = function () { window.print(); };
  $('logo').onchange = function () {
    var f = $('logo').files[0]; if (!f) return;
    var r = new FileReader(); r.onload = function () { state.logo = String(r.result); update(); }; r.readAsDataURL(f);
  };
})();
