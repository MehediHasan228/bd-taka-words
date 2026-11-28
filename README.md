# bd-taka-words (`৳` / `BDT`)

Zero-dependency **Bangladeshi Taka (`BDT` / `৳`)** South Asian Lakh–Crore (`২-২-৩`) formatter and **Bangla Academy (`বাংলা একাডেমি`)** standard number-to-words converter for **JavaScript / TypeScript (`npm`)** and **Python (`PyPI`)**.

Engineered and maintained by **[Top System](https://topsystem.bd)** — extracted from production financial modules powering **[Top NGO ERP](https://topsystem.bd/products/top-ngo-erp)** (NGOAB `FD-6`/`FD-7` donor vouchers, microfinance passbooks, HR payroll, and NBR `Mushak-6.3` VAT invoices; see the **[SAWAB Bangladesh Production Case Study](https://topsystem.bd/case-studies/sawab-ngo-erp)**).

---

## Why `bd-taka-words`?

- **Exact Paisa Arithmetic (`BigInt` / `Decimal`):** Eliminates IEEE-754 floating-point drift (`0.1 + 0.2` -> exact `30` paisa) with deterministic `ROUND_HALF_UP` rounding.
- **Bangla Academy Standard (`NFC` Normalized):** Verified `০–৯৯` Bangla spellings (`উনিশ`, `ঊনত্রিশ`, `পঁয়তাল্লিশ`, `তিপ্পান্ন`, `চুয়ান্ন`, `ছাপ্পান্ন`, `নিরানব্বই`, `একশত`) normalized to Unicode `NFC`.
- **Real-World Bangladeshi Input Parsing:** Accepts Bangla digits (`০-৯`), `৳` / `BDT` / `Tk.`, South Asian commas, and cheque suffixes like `"৳ ১,২৫,৫০০/-"` or `"Tk. 50,000/-"`.
- **Recursive Crore Scaling:** Handles national-budget scale numbers cleanly (`1000000000000` -> `"এক লক্ষ কোটি টাকা মাত্র"` / `"One Lakh Crore Taka Only"`).
- **Dual Ecosystem, Identical Semantics:** Ships for both Node.js/TypeScript (`ESM` + `CommonJS` + `.d.ts`) and Python 3.9+ (`PEP 561 py.typed`).

---

## Installation

### JavaScript / TypeScript (`npm`)

```bash
npm install bd-taka-words
```

### Python (`PyPI`)

```bash
pip install bd-taka-words
# or with uv:
uv add bd-taka-words
```

---

## Quick Start (JavaScript / TypeScript)

```ts
import {
  formatTaka,
  toTakaWords,
  toBanglaWords,
  parseTaka,
  toBanglaDigits,
  toAsciiDigits,
} from "bd-taka-words";

// 1. Cheque / NGOAB Voucher / Invoice words (Bangla & English)
toTakaWords("৳ ১,২৫,৫০০/-");
// => "এক লক্ষ পঁচিশ হাজার পাঁচশত টাকা মাত্র"

toTakaWords("1,52,34,567.50");
// => "এক কোটি বাহান্ন লক্ষ চৌত্রিশ হাজার পাঁচশত সাতষট্টি টাকা পঞ্চাশ পয়সা মাত্র"

toTakaWords(125500.5, { lang: "en" });
// => "One Lakh Twenty-Five Thousand Five Hundred Taka and Fifty Paisa Only"

toTakaWords(125500, { lakhWord: "লাখ", only: false });
// => "এক লাখ পঁচিশ হাজার পাঁচশত টাকা"

// 2. South Asian Lakh-Crore (2-2-3) currency formatting
formatTaka(12345678.5);
// => "৳১,২৩,৪৫,৬৭৮.৫০"

formatTaka(125500, { trimZeroPaisa: true });
// => "৳১,২৫,৫০০"

formatTaka("1234567890", { locale: "en", decimals: 0 });
// => "৳1,23,45,67,890"

// 3. Pure Bangla cardinal words & digit conversion
toBanglaWords(605);           // => "ছয়শত পাঁচ"
toBanglaDigits("125,500.75"); // => "১২৫,৫০০.৭৫"
toAsciiDigits("৳ ১,২৫,৫০০"); // => "৳ 1,25,500"
parseTaka("৳ ১,২৫,৫০০.৫০");  // => { negative: false, taka: 125500n, paisa: 50, totalPaisa: 12550050n }
```

---

## Quick Start (Python)

```python
from bd_taka_words import (
    format_taka,
    parse_taka,
    to_ascii_digits,
    to_bangla_digits,
    to_bangla_words,
    to_taka_words,
)

to_taka_words("৳ ১,২৫,৫০০/-")
# 'এক লক্ষ পঁচিশ হাজার পাঁচশত টাকা মাত্র'

to_taka_words(125500.50, lang="en")
# 'One Lakh Twenty-Five Thousand Five Hundred Taka and Fifty Paisa Only'

format_taka(12345678.5)
# '৳১,২৩,৪৫,৬৭৮.৫০'

parse_taka("Tk. 50,000/-")
# ParsedTaka(negative=False, taka=50000, paisa=0, total_paisa=5000000)

to_bangla_words(99)
# 'নিরানব্বই'
```

---

## CLI Usage

```bash
npx bd-taka-words "1,25,500.50"
# এক লক্ষ পঁচিশ হাজার পাঁচশত টাকা পঞ্চাশ পয়সা মাত্র

npx bd-taka-words "1,25,500.50" --en
# One Lakh Twenty-Five Thousand Five Hundred Taka and Fifty Paisa Only

npx bd-taka-words "12345678.5" --format
# ৳১,২৩,৪৫,৬৭৮.৫০
```

---

## Production Heritage & Enterprise Support

`bd-taka-words` is open-sourced by **[Top System](https://topsystem.bd)** (Dhaka, Bangladesh), builders of:

- **[Top NGO ERP](https://topsystem.bd/products/top-ngo-erp)** — 9-module ERP for NGOAB `FD-6`/`FD-7` compliance, donor grant accounting, microfinance, HR & payroll, procurement, and field M&E.
- **[Custom ERP & Accounting Software](https://topsystem.bd/solutions/erp)** — NBR VAT (`Mushak`), multi-branch POS, and AI workflow automation.
- **[Mehedi Hasan](https://mehedi.pro.bd)** — Founder & Principal Engineer at Top System.

## License

MIT © [Top System](https://topsystem.bd) & [Mehedi Hasan](https://mehedi.pro.bd)
