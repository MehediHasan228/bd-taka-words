import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  toBanglaDigits,
  toAsciiDigits,
  parseTaka,
  formatTaka,
  toBanglaWords,
  toTakaWords,
} from "../src/index.mjs";

const require = createRequire(import.meta.url);
const cjs = require("../src/index.cjs");

test("CommonJS and ESM exports match identically", () => {
  assert.equal(cjs.toTakaWords("1,25,500/-"), toTakaWords("1,25,500/-"));
  assert.equal(cjs.formatTaka(125500), formatTaka(125500));
});

test("digit helpers convert between ASCII and Bangla digits cleanly", () => {
  assert.equal(toBanglaDigits("125,500.75"), "১২৫,৫০০.৭৫");
  assert.equal(toAsciiDigits("৳ ১,২৫,৫০০.৭৫"), "৳ 1,25,500.75");
});

test("parseTaka handles Bangla strings, cheque /- notation, negative zero, rollover, and floats", () => {
  assert.deepEqual(parseTaka("৳ ১,২৫,৫০০.৫০"), {
    negative: false,
    taka: 125500n,
    paisa: 50,
    totalPaisa: 12550050n,
  });
  assert.deepEqual(parseTaka("Tk. 50,000/-"), {
    negative: false,
    taka: 50000n,
    paisa: 0,
    totalPaisa: 5000000n,
  });
  assert.deepEqual(parseTaka("-0.00"), {
    negative: false,
    taka: 0n,
    paisa: 0,
    totalPaisa: 0n,
  });
  assert.deepEqual(parseTaka("99.995"), {
    negative: false,
    taka: 100n,
    paisa: 0,
    totalPaisa: 10000n,
  });
  assert.deepEqual(parseTaka("-BDT 19.99"), {
    negative: true,
    taka: 19n,
    paisa: 99,
    totalPaisa: -1999n,
  });
  assert.deepEqual(parseTaka("10.555"), {
    negative: false,
    taka: 10n,
    paisa: 56,
    totalPaisa: 1056n,
  });
  assert.deepEqual(parseTaka(0.1 + 0.2), {
    negative: false,
    taka: 0n,
    paisa: 30,
    totalPaisa: 30n,
  });
});

test("parseTaka rejects malformed, boolean, unsafe float, NaN, Infinity, and non-Bangla/ASCII digits", () => {
  for (const bad of ["", "   ", "abc", "12.34.56", "١٢٣", "12²", true, false, 1e21, NaN, Infinity, -Infinity, null, undefined]) {
    assert.throws(() => parseTaka(bad));
  }
});

test("formatTaka formats in South Asian Lakh-Crore 2-2-3 grouping", () => {
  assert.equal(formatTaka(0), "৳০.০০");
  assert.equal(formatTaka("-0.00"), "৳০.০০");
  assert.equal(formatTaka(999), "৳৯৯৯.০০");
  assert.equal(formatTaka(125500), "৳১,২৫,৫০০.০০");
  assert.equal(formatTaka(12345678.5), "৳১,২৩,৪৫,৬৭৮.৫০");
  assert.equal(formatTaka("10.56", { decimals: 1 }), "৳১০.৬");
  assert.equal(formatTaka("1234567890", { locale: "en", decimals: 0 }), "৳1,23,45,67,890");
  assert.equal(formatTaka(125500, { trimZeroPaisa: true }), "৳১,২৫,৫০০");
  assert.equal(formatTaka(125500.5, { trimZeroPaisa: true }), "৳১,২৫,৫০০.৫০");
  assert.equal(formatTaka(-2500.75, { spaceAfterSymbol: true }), "-৳ ২,৫০০.৭৫");
  assert.throws(() => formatTaka(100, { locale: "fr" }));
});

test("toBanglaWords spells tricky Bangla Academy numbers accurately in NFC", () => {
  const cases = [
    [0, "শূন্য"],
    [6, "ছয়"],
    [19, "উনিশ"],
    [29, "ঊনত্রিশ"],
    [35, "পঁয়ত্রিশ"],
    [37, "সাঁইত্রিশ"],
    [45, "পঁয়তাল্লিশ"],
    [53, "তিপ্পান্ন"],
    [54, "চুয়ান্ন"],
    [55, "পঞ্চান্ন"],
    [56, "ছাপ্পান্ন"],
    [59, "ঊনষাট"],
    [65, "পঁয়ষট্টি"],
    [69, "ঊনসত্তর"],
    [75, "পঁচাত্তর"],
    [79, "ঊনআশি"],
    [83, "তিরাশি"],
    [85, "পঁচাশি"],
    [89, "ঊননব্বই"],
    [95, "পঁচানব্বই"],
    [99, "নিরানব্বই"],
    [100, "একশত"],
    [605, "ছয়শত পাঁচ"],
  ];
  for (const [num, expected] of cases) {
    const actual = toBanglaWords(num);
    assert.equal(actual, expected.normalize("NFC"));
    assert.equal(actual, actual.normalize("NFC"));
  }
});

test("toTakaWords converts BDT amounts for Bangladeshi cheques, NGOAB vouchers, and national budgets", () => {
  assert.equal(toTakaWords(0), "শূন্য টাকা মাত্র");
  assert.equal(toTakaWords("-0.00"), "শূন্য টাকা মাত্র");
  assert.equal(
    toTakaWords("৳ ১,২৫,৫০০/-"),
    "এক লক্ষ পঁচিশ হাজার পাঁচশত টাকা মাত্র"
  );
  assert.equal(
    toTakaWords(125500, { lakhWord: "লাখ", only: false }),
    "এক লাখ পঁচিশ হাজার পাঁচশত টাকা"
  );
  assert.equal(
    toTakaWords("1,52,34,567.50"),
    "এক কোটি বাহান্ন লক্ষ চৌত্রিশ হাজার পাঁচশত সাতষট্টি টাকা পঞ্চাশ পয়সা মাত্র"
  );
  assert.equal(toTakaWords("0.75"), "পঁচাত্তর পয়সা মাত্র");
  assert.equal(toTakaWords("1500000000"), "একশত পঞ্চাশ কোটি টাকা মাত্র");
  assert.equal(toTakaWords("1000000000000"), "এক লক্ষ কোটি টাকা মাত্র");
  assert.equal(toTakaWords(-500), "ঋণাত্মক পাঁচশত টাকা মাত্র");
  assert.throws(() => toTakaWords(100, { lang: "hi" }));
  assert.throws(() => toTakaWords(100, { lakhWord: "হাজার" }));
});

test("toTakaWords supports English Bangladeshi Lakh-Crore cheque wording", () => {
  assert.equal(toTakaWords(0, { lang: "en" }), "Zero Taka Only");
  assert.equal(
    toTakaWords(125500.5, { lang: "en" }),
    "One Lakh Twenty-Five Thousand Five Hundred Taka and Fifty Paisa Only"
  );
  assert.equal(
    toTakaWords("1500000000", { lang: "en", only: false }),
    "One Hundred Fifty Crore Taka"
  );
  assert.equal(
    toTakaWords(-1050, { lang: "en" }),
    "Minus One Thousand Fifty Taka Only"
  );
});
