# Quotation Maker

Make a clean, professional **price quotation** in the browser and print it or save it as PDF. Built for small businesses in Oman, the UAE and the Gulf.

**Live demo:** https://itsmefaijas.github.io/quotation-maker/

- Your logo, business details, client, quotation number, date and validity
- Items with quantity and unit price, VAT-exempt lines, discount before VAT
- VAT at any rate (5% by default), worked out per line in whole baisa or fils
- Correct decimals for each currency: RO (Omani rial), BHD, KWD (3); AED, SAR, QAR, USD (2)
- Total in words in **English and Arabic** (uses [amount-in-words-gcc](https://github.com/itsmefaijas/amount-in-words-gcc))
- A4 print layout; drafts and logo are saved only on your device
- "New quotation" moves to the next number automatically
- Three document types: **quotation, proforma invoice and tax invoice**, with Arabic headings beside English if you like
- Turn an accepted quotation into a tax invoice or proforma in one tap, with its own INV-/PI- number
- Save documents to your list with a status (draft, sent, accepted, declined), search them, and see totals per status
- Expiry reminder for quotations, and a 30-day due date on invoices
- Units (pcs, hours, months) and a discount on any line, plus the overall discount
- Items you used before are suggested with their last price
- Bank details, "prepared by", signature lines and an accent colour for your brand
- Copy as plain text or open WhatsApp with the quotation written out; items as CSV
- Download and restore a backup to move your list to another device

## Files

| File | What it is |
|---|---|
| `quote.js` | Totals, formatting and numbering (no DOM, tested) |
| `words.js` | Amount in words |
| `app.js` | Editor and live preview |

## Tests

```bash
node --test
```

## License

MIT © Faijas · AutoTechServe
