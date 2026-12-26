# Quotation Maker

Make a clean, professional **price quotation** in the browser and print it or save it as PDF. Built for small businesses in Oman, the UAE and the Gulf.

**Live demo:** https://itsmefaijas.github.io/quotation-maker/

- Your logo, business details, client, quotation number, date and validity
- Items with quantity and unit price, VAT-exempt lines, discount before VAT
- VAT at any rate (5% by default), worked out per line in whole baisa or fils
- Correct decimals for each currency: OMR, BHD, KWD (3); AED, SAR, QAR, USD (2)
- Total in words in **English and Arabic** (uses [amount-in-words-gcc](https://github.com/itsmefaijas/amount-in-words-gcc))
- A4 print layout; drafts and logo are saved only on your device
- "New quotation" moves to the next number automatically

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

MIT © Faijas Thacharakkal
