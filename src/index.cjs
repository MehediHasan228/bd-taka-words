"use strict";

const BANGLA_DIGITS = "০১২৩৪৫৬৭৮৯";
const BANGLA_DIGIT_MAP = {
  "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
  "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
};

const VALID_LAKH_WORDS = new Set(["লক্ষ".normalize("NFC"), "লাখ".normalize("NFC")]);

const BN_UNDER_100 = [
  "শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়",
  "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোলো", "সতেরো", "আঠারো", "উনিশ",
  "বিশ", "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আটাশ", "ঊনত্রিশ",
  "ত্রিশ", "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাঁইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ",
  "চল্লিশ", "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ",
  "পঞ্চাশ", "একান্ন", "বাহান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট",
  "ষাট", "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর",
  "সত্তর", "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি",
  "আশি", "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "আটাশি", "ঊননব্বই",
  "নব্বই", "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই",
].map((w) => w.normalize("NFC"));

const EN_UNDER_20 = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const EN_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function toBanglaDigits(value) {
  if (typeof value === "boolean" || value === null || value === undefined) {
    throw new TypeError("Expected string, number, or bigint");
  }
  return String(value).normalize("NFC").replace(/[0-9]/g, (d) => BANGLA_DIGITS[Number(d)]);
}

function toAsciiDigits(value) {
  if (typeof value === "boolean" || value === null || value === undefined) {
    throw new TypeError("Expected string, number, or bigint");
  }
  return String(value).normalize("NFC").replace(/[০-৯]/g, (d) => BANGLA_DIGIT_MAP[d]);
}

function cleanNumericString(raw) {
  let s = raw.normalize("NFC").replace(/[\u200b\ufeff]/g, "").trim();
  if (!s) throw new TypeError("Amount string cannot be empty");
  s = toAsciiDigits(s);
  let negative = false;
  s = s.replace(/^(?:[-−]\s*)?(?:৳|BDT|Tk\.?|টাকা)?\s*([-−])?/i, (match, innerNeg) => {
    if (/[-−]/.test(match) || innerNeg) negative = true;
    return "";
  });
  s = s.replace(/\s*(?:\/[-=]|=\/=)?\s*(?:৳|BDT|Tk\.?|টাকা|মাত্র|only)?\s*(?:\/[-=]|=\/=)?\s*$/i, "").trim();
  s = s.replace(/,/g, "").replace(/_/g, "");
  if (!/^\d+(?:\.\d+)?$/.test(s)) {
    throw new TypeError(`Invalid Bangladeshi Taka amount: "${raw}"`);
  }
  return { negative, numeric: s };
}

function parseTaka(input) {
  if (typeof input === "boolean" || input === null || input === undefined) {
    throw new TypeError("Invalid Taka input type");
  }
  let negative = false;
  let numeric = "";
  if (typeof input === "bigint") {
    negative = input < 0n;
    const abs = negative ? -input : input;
    const totalPaisa = negative ? -(abs * 100n) : abs * 100n;
    return { negative: totalPaisa < 0n, taka: abs, paisa: 0, totalPaisa };
  }
  if (typeof input === "number") {
    if (!Number.isFinite(input)) {
      throw new RangeError("Taka amount must be a finite number");
    }
    if (Math.abs(input) > Number.MAX_SAFE_INTEGER) {
      throw new RangeError("Number exceeds MAX_SAFE_INTEGER; pass a string or BigInt for exact precision");
    }
    negative = input < 0;
    numeric = Math.abs(input).toFixed(8);
  } else if (typeof input === "string") {
    const cleaned = cleanNumericString(input);
    negative = cleaned.negative;
    numeric = cleaned.numeric;
  } else {
    throw new TypeError("Unsupported Taka input type");
  }
  const [intPartRaw, fracPartRaw = ""] = numeric.split(".");
  const intBig = BigInt(intPartRaw);
  const padded3 = (fracPartRaw + "000").slice(0, 3);
  const firstTwo = BigInt(padded3.slice(0, 2));
  const thirdDigit = Number(padded3[2]);
  const absTotalPaisa = intBig * 100n + firstTwo + (thirdDigit >= 5 ? 1n : 0n);
  if (absTotalPaisa === 0n) negative = false;
  const taka = absTotalPaisa / 100n;
  const paisa = Number(absTotalPaisa % 100n);
  const totalPaisa = negative ? -absTotalPaisa : absTotalPaisa;
  return { negative, taka, paisa, totalPaisa };
}

function groupSouthAsian(intStr) {
  if (intStr.length <= 3) return intStr;
  const last3 = intStr.slice(-3);
  let rest = intStr.slice(0, -3);
  const pairs = [];
  while (rest.length > 2) {
    pairs.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest.length > 0) pairs.unshift(rest);
  return `${pairs.join(",")},${last3}`;
}

function finishFormat(numStr, negative, locale, symbol, spaceAfterSymbol) {
  const localized = locale === "bn" ? toBanglaDigits(numStr) : numStr;
  const sep = symbol && spaceAfterSymbol ? " " : "";
  const sign = negative ? "-" : "";
  return `${sign}${symbol}${sep}${localized}`.normalize("NFC");
}

function formatTaka(amount, options = {}) {
  const { locale = "bn", symbol = "৳", decimals = 2, trimZeroPaisa = false, spaceAfterSymbol = false } = options;
  if (locale !== "bn" && locale !== "en") {
    throw new RangeError('locale must be "bn" or "en"');
  }
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 6) {
    throw new RangeError("decimals must be an integer between 0 and 6");
  }
  const parsed = parseTaka(amount);
  const absPaisa = parsed.totalPaisa < 0n ? -parsed.totalPaisa : parsed.totalPaisa;
  if (decimals === 0) {
    const roundedTaka = (absPaisa + 50n) / 100n;
    return finishFormat(groupSouthAsian(roundedTaka.toString()), parsed.negative && roundedTaka > 0n, locale, symbol, spaceAfterSymbol);
  }
  if (trimZeroPaisa && parsed.paisa === 0) {
    return finishFormat(groupSouthAsian(parsed.taka.toString()), parsed.negative, locale, symbol, spaceAfterSymbol);
  }
  if (decimals === 1) {
    const roundedTenths = (absPaisa + 5n) / 10n;
    const isNeg = parsed.negative && roundedTenths > 0n;
    const t = roundedTenths / 10n;
    const f = roundedTenths % 10n;
    return finishFormat(`${groupSouthAsian(t.toString())}.${f}`, isNeg, locale, symbol, spaceAfterSymbol);
  }
  const intGrouped = groupSouthAsian(parsed.taka.toString());
  const paisaStr = String(parsed.paisa).padStart(2, "0");
  const fracStr = decimals === 2 ? paisaStr : paisaStr.padEnd(decimals, "0");
  return finishFormat(`${intGrouped}.${fracStr}`, parsed.negative, locale, symbol, spaceAfterSymbol);
}

function convertPositiveBn(n, lakhWord) {
  if (n === 0n) return "";
  const parts = [];
  if (n >= 10000000n) { parts.push(`${convertPositiveBn(n / 10000000n, lakhWord)} কোটি`); n %= 10000000n; }
  if (n >= 100000n) { parts.push(`${BN_UNDER_100[Number(n / 100000n)]} ${lakhWord}`); n %= 100000n; }
  if (n >= 1000n) { parts.push(`${BN_UNDER_100[Number(n / 1000n)]} হাজার`); n %= 1000n; }
  if (n >= 100n) { parts.push(`${BN_UNDER_100[Number(n / 100n)]}শত`); n %= 100n; }
  if (n > 0n) parts.push(BN_UNDER_100[Number(n)]);
  return parts.join(" ");
}

function convertUnder100En(n) {
  if (n < 20) return EN_UNDER_20[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one === 0 ? EN_TENS[ten] : `${EN_TENS[ten]}-${EN_UNDER_20[one]}`;
}

function convertPositiveEn(n) {
  if (n === 0n) return "";
  const parts = [];
  if (n >= 10000000n) { parts.push(`${convertPositiveEn(n / 10000000n)} Crore`); n %= 10000000n; }
  if (n >= 100000n) { parts.push(`${convertUnder100En(Number(n / 100000n))} Lakh`); n %= 100000n; }
  if (n >= 1000n) { parts.push(`${convertUnder100En(Number(n / 1000n))} Thousand`); n %= 1000n; }
  if (n >= 100n) { parts.push(`${EN_UNDER_20[Number(n / 100n)]} Hundred`); n %= 100n; }
  if (n > 0n) parts.push(convertUnder100En(Number(n)));
  return parts.join(" ");
}

function validateLakhWord(lakhWord) {
  const norm = String(lakhWord).normalize("NFC");
  if (!VALID_LAKH_WORDS.has(norm)) {
    throw new RangeError('lakhWord must be "লক্ষ" or "লাখ"');
  }
  return norm;
}

function toBanglaWords(value, options = {}) {
  const lakhWord = validateLakhWord(options.lakhWord || "লক্ষ");
  let n;
  if (typeof value === "bigint") n = value;
  else if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError("toBanglaWords expects a safe integer; pass BigInt or string for larger numbers");
    }
    n = BigInt(value);
  } else if (typeof value === "string") {
    const cleaned = toAsciiDigits(value).replace(/[,_\s]/g, "");
    if (!/^-?\d+$/.test(cleaned)) throw new TypeError(`Invalid integer for toBanglaWords: "${value}"`);
    n = BigInt(cleaned);
  } else throw new TypeError("Unsupported type for toBanglaWords");
  if (n === 0n) return BN_UNDER_100[0];
  const neg = n < 0n;
  const words = convertPositiveBn(neg ? -n : n, lakhWord);
  return (neg ? `ঋণাত্মক ${words}` : words).normalize("NFC");
}

function toTakaWords(amount, options = {}) {
  const { lang = "bn", only = true, lakhWord = "লক্ষ" } = options;
  if (lang !== "bn" && lang !== "en") {
    throw new RangeError('lang must be "bn" or "en"');
  }
  const { negative, taka, paisa, totalPaisa } = parseTaka(amount);
  if (lang === "en") {
    if (totalPaisa === 0n) return only ? "Zero Taka Only" : "Zero Taka";
    const chunks = [];
    if (taka > 0n) chunks.push(`${convertPositiveEn(taka)} Taka`);
    if (paisa > 0) chunks.push(`${convertUnder100En(paisa)} Paisa`);
    let sentence = chunks.join(" and ");
    if (negative) sentence = `Minus ${sentence}`;
    if (only) sentence = `${sentence} Only`;
    return sentence;
  }
  const normLakh = validateLakhWord(lakhWord);
  if (totalPaisa === 0n) return (only ? "শূন্য টাকা মাত্র" : "শূন্য টাকা").normalize("NFC");
  const chunks = [];
  if (taka > 0n) chunks.push(`${convertPositiveBn(taka, normLakh)} টাকা`);
  if (paisa > 0) chunks.push(`${BN_UNDER_100[paisa]} পয়সা`);
  let sentence = chunks.join(" ");
  if (negative) sentence = `ঋণাত্মক ${sentence}`;
  if (only) sentence = `${sentence} মাত্র`;
  return sentence.normalize("NFC");
}

module.exports = {
  toBanglaDigits,
  toAsciiDigits,
  parseTaka,
  formatTaka,
  toBanglaWords,
  toTakaWords,
};
