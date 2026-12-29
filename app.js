(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'qm-draft';
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  var FIELDS = ['sName', 'sInfo', 'qNo', 'qDate', 'qValid', 'cur', 'vat', 'disc', 'client', 'terms', 'kind', 'status', 'bank', 'prep', 'acc'];
  var CHECKS = ['bi', 'sign'];
  var LIST_KEY = 'qm-saved';
  function savedList() { try { return JSON.parse(localStorage.getItem(LIST_KEY)) || []; } catch (_) { return []; } }
  function setList(l) { try { localStorage.setItem(LIST_KEY, JSON.stringify(l)); } catch (_) { $('saveNote').textContent = 'This browser is out of space. Download a backup and delete old documents.'; } }
  function today() { return iso(new Date()); }
  var state = { items: [], logo: '' };

  function fresh(prevNo) {
    var t = new Date(), v = new Date(t.getTime() + 14 * 86400000), k = Quote.KINDS[$('kind').value] || Quote.KINDS.quote, prefix = k.prefix + t.getFullYear() + '-', last = prevNo || '';
    savedList().forEach(function (r) { if (String(r.qNo).indexOf(prefix) === 0 && r.qNo > last) last = r.qNo; });
    $('qNo').value = Quote.nextNumber(String(last).indexOf(prefix) === 0 ? last : '', prefix);
    $('qDate').value = iso(t); $('qValid').value = iso(v); $('client').value = ''; $('status').value = 'draft';
    state.items = [{ description: '', qty: 1, unitPrice: '' }];
  }

  function load() {
    var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    if (!d) { fresh(); return; }
    FIELDS.forEach(function (f) { if (d[f] != null) $(f).value = d[f]; });
    CHECKS.forEach(function (f) { if (d[f] != null) $(f).checked = !!d[f]; });
    state.items = d.items && d.items.length ? d.items : [{ description: '', qty: 1, unitPrice: '' }];
    state.logo = d.logo || '';
  }
  function save() {
    var d = { items: state.items, logo: state.logo };
    FIELDS.forEach(function (f) { d[f] = $(f).value; });
    CHECKS.forEach(function (f) { d[f] = $(f).checked; });
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (_) { /* logo too big */ }
  }
  function current() { var d = { items: JSON.parse(JSON.stringify(state.items)), savedAt: new Date().toISOString() }; FIELDS.forEach(function (f) { d[f] = $(f).value; }); CHECKS.forEach(function (f) { d[f] = $(f).checked; }); return d; }
  function openRec(r) { FIELDS.forEach(function (f) { if (r[f] != null) $(f).value = r[f]; }); CHECKS.forEach(function (f) { if (r[f] != null) $(f).checked = !!r[f]; }); state.items = r.items && r.items.length ? JSON.parse(JSON.stringify(r.items)) : [{ description: '', qty: 1, unitPrice: '' }]; renderItems(); update(); }
  function library() {
    var lib = {}; savedList().slice().reverse().forEach(function (r) { (r.items || []).forEach(function (it) { if (it.description && Number(it.unitPrice)) lib[it.description.trim()] = it; }); });
    return lib;
  }
  function fillLib() { var dl = $('lib'), lib = library(); dl.innerHTML = ''; Object.keys(lib).sort().forEach(function (k) { var o = document.createElement('option'); o.value = k; dl.appendChild(o); }); }

  function renderItems() {
    var box = $('items'); box.innerHTML = '';
    state.items.forEach(function (it, i) {
      var row = el('div', null, 'it');
      var d = el('input', null, 'd'); d.value = it.description || ''; d.placeholder = 'Item or service'; d.setAttribute('aria-label', 'Description'); d.setAttribute('list', 'lib');
      var u = el('input'); u.value = it.unitName || ''; u.placeholder = 'pcs'; u.setAttribute('aria-label', 'Unit'); u.oninput = function () { it.unitName = u.value; update(); };
      var ds = el('input'); ds.type = 'number'; ds.min = 0; ds.max = 100; ds.step = 'any'; ds.value = it.discountPercent || ''; ds.placeholder = '0'; ds.setAttribute('aria-label', 'Line discount percent'); ds.oninput = function () { it.discountPercent = ds.value; update(); };
      var q = el('input'); q.type = 'number'; q.min = 0; q.step = 'any'; q.value = it.qty; q.setAttribute('aria-label', 'Quantity');
      var p = el('input'); p.type = 'number'; p.min = 0; p.step = 'any'; p.value = it.unitPrice; p.setAttribute('aria-label', 'Unit price');
      var x = el('input'); x.type = 'checkbox'; x.checked = !!it.vatExempt; x.title = 'VAT exempt';
      var del = el('button', '✕', 'x'); del.type = 'button'; del.setAttribute('aria-label', 'Remove item');
      d.oninput = function () { it.description = d.value; update(); };
      d.onchange = function () { var hit = library()[d.value.trim()]; if (hit && !Number(it.unitPrice)) { it.unitPrice = hit.unitPrice; it.unitName = hit.unitName || it.unitName; it.vatExempt = !!hit.vatExempt; renderItems(); update(); } };
      q.oninput = function () { it.qty = q.value; update(); };
      p.oninput = function () { it.unitPrice = p.value; update(); };
      x.onchange = function () { it.vatExempt = x.checked; update(); };
      del.onclick = function () { state.items.splice(i, 1); if (!state.items.length) state.items.push({ description: '', qty: 1, unitPrice: '' }); renderItems(); update(); };
      [d, q, u, p, ds, x, del].forEach(function (n) { row.appendChild(n); });
      box.appendChild(row);
    });
  }

  function update() {
    var cur = $('cur').value, curL = Quote.label(cur);
    var t = Quote.totals({ currency: cur, vatPercent: $('vat').value, discountPercent: $('disc').value, items: state.items });
    var s = function (m) { return Quote.show(m, t.decimals); };
    var doc = $('doc'); doc.innerHTML = ''; doc.style.setProperty('--acc', $('acc').value || '#1E9FE6');
    var K = Quote.KINDS[$('kind').value] || Quote.KINDS.quote, bi = $('bi').checked, isInv = $('kind').value === 'invoice';
    var L = function (en, ar) { return bi ? en + ' · ' + ar : en; };
    $('validLbl').textContent = isInv ? 'Due date' : 'Valid until';
    $('new').textContent = 'New ' + (isInv ? 'invoice' : $('kind').value === 'proforma' ? 'proforma' : 'quotation');
    var head = el('div', null, 'head');
    var left = el('div');
    if (state.logo) { var img = el('img'); img.src = state.logo; img.alt = 'Logo'; left.appendChild(img); }
    left.appendChild(el('div', $('sName').value || 'Your Company', 'nm')).style.fontWeight = '700';
    left.appendChild(el('div', $('sInfo').value, 'pre'));
    var right = el('div'); right.style.textAlign = 'end';
    right.appendChild(el('h2', K.en));
    if (bi) { var ah = el('div', K.ar, 'arh'); ah.dir = 'rtl'; ah.lang = 'ar'; right.appendChild(ah); }
    right.appendChild(el('div', L('No.', 'رقم') + ' ' + $('qNo').value));
    right.appendChild(el('div', L('Date', 'التاريخ') + ': ' + $('qDate').value));
    if ($('qValid').value) right.appendChild(el('div', (isInv ? L('Due date', 'تاريخ الاستحقاق') : L('Valid until', 'صالح حتى')) + ': ' + $('qValid').value));
    head.appendChild(left); head.appendChild(right); doc.appendChild(head);
    if ($('client').value) { doc.appendChild(el('b', isInv ? L('Bill to', 'إلى') : L('To', 'إلى'))); doc.appendChild(el('div', $('client').value, 'pre')); }
    var tbl = el('table'), thead = el('thead'), tr = el('tr');
    var anyDisc = t.lines.some(function (l) { return l.lineDiscount; });
    [['#', '#'], ['Description', 'الوصف'], ['Qty', 'الكمية'], ['Unit price', 'سعر الوحدة']].concat(anyDisc ? [['Disc.', 'خصم']] : []).concat([['VAT', 'الضريبة'], ['Amount', 'المبلغ']]).forEach(function (h) { var th = el('th', h[0]); if (bi && h[0] !== '#') { th.appendChild(el('br')); th.appendChild(el('small', h[1])); } tr.appendChild(th); });
    thead.appendChild(tr); tbl.appendChild(thead);
    var tb = el('tbody');
    t.lines.forEach(function (l, i) {
      var r = el('tr');
      [String(i + 1), l.description, String(l.qty) + (l.unitName ? ' ' + l.unitName : ''), s(l.unit)].concat(anyDisc ? [l.lineDiscount ? l.lineDiscount + '%' : ''] : []).concat([l.vatExempt ? '0%' : s(l.vat), s(l.net)]).forEach(function (v) { r.appendChild(el('td', v)); });
      tb.appendChild(r);
    });
    tbl.appendChild(tb); tbl.style.margin = '1rem 0'; doc.appendChild(tbl);
    var sum = el('div', null, 'sum');
    function line(k, v, cls) { var d = el('div', null, cls); d.appendChild(el('span', k)); d.appendChild(el('span', v)); sum.appendChild(d); }
    line(L('Subtotal', 'المجموع'), curL + ' ' + s(t.gross));
    if (t.discount) line(L('Discount', 'الخصم') + (Number($('disc').value) && !anyDisc ? ' (' + $('disc').value + '%)' : ''), '− ' + curL + ' ' + s(t.discount));
    line(L('VAT', 'ضريبة القيمة المضافة') + ' (' + ($('vat').value || 0) + '%)', curL + ' ' + s(t.vat));
    line(L('Total', 'الإجمالي'), curL + ' ' + s(t.total), 'grand');
    doc.appendChild(sum);
    if (AmountWords.CURRENCIES[cur] && t.total >= 0) {
      try {
        var w = AmountWords.toWords((t.total / Math.pow(10, t.decimals)).toFixed(t.decimals), cur);
        var wd = el('div', null, 'words'); wd.appendChild(el('div', w.en)); var ar = el('div', w.ar); ar.dir = 'rtl'; ar.lang = 'ar'; wd.appendChild(ar); doc.appendChild(wd);
      } catch (_) {}
    }
    if ($('bank').value) { doc.appendChild(el('b', L('Bank details', 'تفاصيل البنك'))); doc.appendChild(el('div', $('bank').value, 'pre')); }
    if ($('terms').value) { doc.appendChild(el('b', L('Terms', 'الشروط'))); doc.appendChild(el('div', $('terms').value, 'pre')); }
    if ($('sign').checked) {
      var sg = el('div', null, 'signs');
      var a1 = el('div'); a1.appendChild(el('span', '')); a1.appendChild(el('small', L('Prepared by', 'أعده') + ($('prep').value ? ': ' + $('prep').value : '')));
      var a2 = el('div'); a2.appendChild(el('span', '')); a2.appendChild(el('small', isInv ? L('Received by', 'استلمه') : L('Accepted by client (signature and date)', 'موافقة العميل (التوقيع والتاريخ)')));
      sg.appendChild(a1); sg.appendChild(a2); doc.appendChild(sg);
    }
    var left2 = Quote.daysLeft($('qValid').value, today());
    $('saveNote').textContent = !isInv && left2 != null ? (left2 >= 0 ? 'This quotation is valid for ' + left2 + ' more day' + (left2 === 1 ? '' : 's') + '.' : 'This quotation expired ' + (-left2) + ' day' + (left2 === -1 ? '' : 's') + ' ago.') : '';
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(Quote.asText(current()));
    save();
  }

  function renderList() {
    var all = savedList(), pipe = Quote.pipeline(all), pb = $('pipe'); pb.innerHTML = '';
    Quote.STATUSES.forEach(function (st) {
      var p = pipe[st], d = el('div', null, 'pp ' + st); d.appendChild(el('b', String(p.count)));
      d.appendChild(el('span', st.charAt(0).toUpperCase() + st.slice(1)));
      var v = Object.keys(p.byCurrency).map(function (c) { return Quote.label(c) + ' ' + Quote.show(p.byCurrency[c], Quote.DECIMALS[c] != null ? Quote.DECIMALS[c] : 2); }).join(' · ');
      if (v) d.appendChild(el('small', v)); pb.appendChild(d);
    });
    var ul = $('saved'); ul.innerHTML = '';
    var rows = Quote.searchSaved(all, $('lq').value, $('ls').value);
    if (!rows.length) ul.appendChild(el('li', all.length ? 'Nothing matches.' : 'Saved quotations and invoices show here.', 'muted'));
    rows.forEach(function (r) {
      var t = Quote.totals({ currency: r.cur, vatPercent: r.vat, discountPercent: r.disc, items: r.items }), li = el('li'), info = el('div');
      info.appendChild(el('b', r.qNo)); info.appendChild(el('span', ' · ' + ((r.client || '').split('\n')[0] || 'No client') + ' · ' + Quote.label(r.cur) + ' ' + Quote.show(t.total, t.decimals)));
      var dl = r.kind !== 'invoice' && r.status !== 'accepted' && r.status !== 'declined' ? Quote.daysLeft(r.qValid, today()) : null;
      info.appendChild(el('small', ' ' + (Quote.KINDS[r.kind] || Quote.KINDS.quote).en.toLowerCase() + ' · ' + (r.status || 'draft') + (dl != null ? (dl < 0 ? ' · expired' : dl <= 3 ? ' · expires in ' + dl + ' day' + (dl === 1 ? '' : 's') : '') : ''), 'tag'));
      var bo = el('button', 'Open'); bo.type = 'button'; bo.onclick = function () { openRec(r); window.scrollTo(0, 0); };
      var bd = el('button', 'Delete'); bd.type = 'button'; bd.onclick = function () { if (bd.dataset.sure) { setList(savedList().filter(function (x) { return x.qNo !== r.qNo; })); renderList(); } else { bd.dataset.sure = '1'; bd.textContent = 'Tap again to delete'; } };
      li.appendChild(info); li.appendChild(bo); li.appendChild(bd); ul.appendChild(li);
    });
    fillLib();
  }
  function saveDoc(msg) { setList(Quote.upsert(savedList(), current())); renderList(); $('saveNote').textContent = msg || ($('qNo').value + ' is saved in your list.'); }
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  load(); renderItems(); update(); renderList();
  FIELDS.concat(CHECKS).forEach(function (f) { $(f).addEventListener('input', update); $(f).addEventListener('change', update); });
  $('status').addEventListener('change', function () { if (savedList().some(function (r) { return r.qNo === $('qNo').value; })) saveDoc(); });
  $('kind').addEventListener('change', function () { if (!savedList().some(function (r) { return r.qNo === $('qNo').value; })) { var keepItems = state.items; fresh(); state.items = keepItems; renderItems(); update(); } });
  $('saveDoc').onclick = function () { saveDoc(); };
  function convertTo(kind) { saveDoc(); var c = Quote.convert(current(), kind, savedList()); if (kind === 'invoice') { var d0 = new Date(), due = new Date(d0.getTime() + 30 * 86400000); c.qDate = iso(d0); c.qValid = iso(due); } openRec(c); saveDoc(c.qNo + ' made from ' + c.from + ' and saved.'); }
  $('toInv').onclick = function () { convertTo('invoice'); };
  $('toPro').onclick = function () { convertTo('proforma'); };
  $('dup').onclick = function () { var c = current(), k = Quote.KINDS[c.kind] || Quote.KINDS.quote; c.qNo = ''; openRec(c); fresh(); state.items = c.items; renderItems(); update(); $('saveNote').textContent = 'Copy made as ' + $('qNo').value + '. Save it when ready.'; };
  $('copyTxt').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(Quote.asText(current())); $('copyTxt').textContent = 'Copied'; setTimeout(function () { $('copyTxt').textContent = 'Copy as text'; }, 1200); };
  $('csv').onclick = function () { download($('qNo').value + '-items.csv', Quote.itemsCsv(current()), 'text/csv'); };
  $('lq').addEventListener('input', renderList); $('ls').addEventListener('change', renderList);
  $('backup').onclick = function () { download('quotations-backup-' + today() + '.json', JSON.stringify({ app: 'quotation-maker', version: 1, saved: savedList() }, null, 1), 'application/json'); };
  $('restore').onchange = function () {
    var f = $('restore').files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { try { var d = JSON.parse(String(r.result)), list = savedList(), n = 0; (d.saved || []).forEach(function (x) { if (x && x.qNo && x.items) { list = Quote.upsert(list, x); n++; } }); setList(list); renderList(); $('saveNote').textContent = n + ' document' + (n === 1 ? '' : 's') + ' restored.'; } catch (e) { $('saveNote').textContent = 'That file is not a quotation backup.'; } };
    r.readAsText(f);
  };
  $('add').onclick = function () { state.items.push({ description: '', qty: 1, unitPrice: '' }); renderItems(); update(); };
  $('new').onclick = function () { fresh($('qNo').value); renderItems(); update(); };
  $('print').onclick = $('printTop').onclick = function () { window.print(); };
  $('logo').onchange = function () {
    var f = $('logo').files[0]; if (!f) return;
    var r = new FileReader(); r.onload = function () { state.logo = String(r.result); update(); }; r.readAsDataURL(f);
  };
})();
