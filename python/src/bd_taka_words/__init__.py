"""Bangladeshi Taka (BDT / ৳) formatter and number-to-words converter.

Zero-dependency utility for Bangladeshi cheques, NGOAB FD-6/FD-7 vouchers,
NBR Mushak-6.3 VAT invoices, ERP ledgers, and POS receipts.
Built and maintained by Top System (https://topsystem.bd).
"""

from __future__ import annotations

import math
import re
import unicodedata
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Literal, Union

__version__ = "1.0.0"
__all__ = [
    "ParsedTaka",
    "to_bangla_digits",
    "to_ascii_digits",
    "parse_taka",
    "format_taka",
    "to_bangla_words",
    "to_taka_words",
]

TakaInput = Union[str, int, float, Decimal]

_BANGLA_DIGITS = "০১২৩৪৫৬৭৮৯"
_ASCII_DIGITS = "0123456789"
_TO_BANGLA_TABLE = str.maketrans(_ASCII_DIGITS, _BANGLA_DIGITS)
_TO_ASCII_TABLE = str.maketrans(_BANGLA_DIGITS, _ASCII_DIGITS)
_VALID_LAKH_WORDS = frozenset({
    unicodedata.normalize("NFC", "লক্ষ"),
    unicodedata.normalize("NFC", "লাখ"),
})

_BN_UNDER_100: tuple[str, ...] = tuple(
    unicodedata.normalize("NFC", w)
    for w in (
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
    )
)

_EN_UNDER_20: tuple[str, ...] = (
    "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
)
_EN_TENS: tuple[str, ...] = (
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
)

_ZW_RE = re.compile(r"[\u200b\ufeff]")
_PREFIX_RE = re.compile(r"^(?:[-−]\s*)?(?:৳|BDT|Tk\.?|টাকা)?\s*([-−])?", re.IGNORECASE)
_SUFFIX_RE = re.compile(
    r"\s*(?:\/[-=]|=\/=)?\s*(?:৳|BDT|Tk\.?|টাকা|মাত্র|only)?\s*(?:\/[-=]|=\/=)?\s*$",
    re.IGNORECASE,
)
_NUMERIC_RE = re.compile(r"^[0-9]+(?:\.[0-9]+)?$")
_INT_RE = re.compile(r"^-[0-9]+$|^[0-9]+$")


@dataclass(frozen=True, slots=True)
class ParsedTaka:
    """Exact integer representation of a Bangladeshi Taka amount."""

    negative: bool
    taka: int
    paisa: int
    total_paisa: int


def to_bangla_digits(value: Union[str, int, float, Decimal]) -> str:
    """Convert ASCII digits (0-9) to Bangla digits (০-৯) in NFC form."""
    if value is None or isinstance(value, bool):
        raise TypeError("Expected str, int, float, or Decimal")
    return unicodedata.normalize("NFC", str(value)).translate(_TO_BANGLA_TABLE)


def to_ascii_digits(value: Union[str, int, float, Decimal]) -> str:
    """Convert Bangla digits (০-৯) to ASCII digits (0-9) in NFC form."""
    if value is None or isinstance(value, bool):
        raise TypeError("Expected str, int, float, or Decimal")
    return unicodedata.normalize("NFC", str(value)).translate(_TO_ASCII_TABLE)


def _clean_numeric_string(raw: str) -> tuple[bool, str]:
    s = _ZW_RE.sub("", unicodedata.normalize("NFC", raw)).strip()
    if not s:
        raise ValueError("Amount string cannot be empty")
    s = s.translate(_TO_ASCII_TABLE)

    negative = False
    match = _PREFIX_RE.match(s)
    if match:
        prefix_text = match.group(0)
        if "-" in prefix_text or "−" in prefix_text:
            negative = True
        s = s[match.end() :]

    s = _SUFFIX_RE.sub("", s).strip()
    s = s.replace(",", "").replace("_", "")

    if not _NUMERIC_RE.fullmatch(s):
        raise ValueError(f"Invalid Bangladeshi Taka amount: {raw!r}")
    return negative, s


def parse_taka(input_value: TakaInput) -> ParsedTaka:
    """Parse any BDT representation into exact integer Taka and Paisa (ROUND_HALF_UP)."""
    if isinstance(input_value, bool) or input_value is None:
        raise TypeError("Invalid Taka input type")

    negative = False
    if isinstance(input_value, int):
        negative = input_value < 0
        abs_taka = abs(input_value)
        total = -abs_taka * 100 if negative else abs_taka * 100
        return ParsedTaka(negative=total < 0, taka=abs_taka, paisa=0, total_paisa=total)

    if isinstance(input_value, float):
        if not math.isfinite(input_value):
            raise ValueError("Taka amount must be finite")
        negative = input_value < 0
        dec = Decimal(f"{abs(input_value):.8f}")
    elif isinstance(input_value, Decimal):
        if not input_value.is_finite():
            raise ValueError("Taka Decimal must be finite")
        negative = input_value.is_signed() and input_value != 0
        dec = abs(input_value)
    elif isinstance(input_value, str):
        negative, num_str = _clean_numeric_string(input_value)
        try:
            dec = Decimal(num_str)
        except InvalidOperation as exc:
            raise ValueError(f"Invalid Bangladeshi Taka amount: {input_value!r}") from exc
    else:
        raise TypeError(f"Unsupported Taka input type: {type(input_value).__name__}")

    rounded_paisa = int((dec * Decimal(100)).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    if rounded_paisa == 0:
        negative = False

    taka, paisa = divmod(rounded_paisa, 100)
    total_paisa = -rounded_paisa if negative else rounded_paisa
    return ParsedTaka(negative=negative, taka=taka, paisa=paisa, total_paisa=total_paisa)


def _group_south_asian(int_str: str) -> str:
    if len(int_str) <= 3:
        return int_str
    last3 = int_str[-3:]
    rest = int_str[:-3]
    pairs: list[str] = []
    while len(rest) > 2:
        pairs.append(rest[-2:])
        rest = rest[:-2]
    if rest:
        pairs.append(rest)
    pairs.reverse()
    return f"{','.join(pairs)},{last3}"


def _finish_format(
    num_str: str,
    negative: bool,
    locale: Literal["bn", "en"],
    symbol: str,
    space_after_symbol: bool,
) -> str:
    localized = to_bangla_digits(num_str) if locale == "bn" else num_str
    sep = " " if (symbol and space_after_symbol) else ""
    sign = "-" if negative else ""
    return unicodedata.normalize("NFC", f"{sign}{symbol}{sep}{localized}")


def format_taka(
    amount: TakaInput,
    *,
    locale: Literal["bn", "en"] = "bn",
    symbol: str = "৳",
    decimals: int = 2,
    trim_zero_paisa: bool = False,
    space_after_symbol: bool = False,
) -> str:
    """Format an amount using Bangladeshi South Asian Lakh-Crore (2-2-3) grouping."""
    if locale not in ("bn", "en"):
        raise ValueError('locale must be "bn" or "en"')
    if isinstance(decimals, bool) or not isinstance(decimals, int) or not (0 <= decimals <= 6):
        raise ValueError("decimals must be an integer between 0 and 6")

    parsed = parse_taka(amount)
    abs_paisa = abs(parsed.total_paisa)

    if decimals == 0:
        rounded_taka = (abs_paisa + 50) // 100
        return _finish_format(
            _group_south_asian(str(rounded_taka)),
            parsed.negative and rounded_taka > 0,
            locale,
            symbol,
            space_after_symbol,
        )

    if trim_zero_paisa and parsed.paisa == 0:
        return _finish_format(
            _group_south_asian(str(parsed.taka)),
            parsed.negative,
            locale,
            symbol,
            space_after_symbol,
        )

    if decimals == 1:
        rounded_tenths = (abs_paisa + 5) // 10
        t, f = divmod(rounded_tenths, 10)
        return _finish_format(
            f"{_group_south_asian(str(t))}.{f}",
            parsed.negative and rounded_tenths > 0,
            locale,
            symbol,
            space_after_symbol,
        )

    int_grouped = _group_south_asian(str(parsed.taka))
    paisa_str = f"{parsed.paisa:02d}"
    frac_str = paisa_str if decimals == 2 else paisa_str.ljust(decimals, "0")
    return _finish_format(
        f"{int_grouped}.{frac_str}",
        parsed.negative,
        locale,
        symbol,
        space_after_symbol,
    )


def _validate_lakh_word(lakh_word: str) -> str:
    norm = unicodedata.normalize("NFC", lakh_word)
    if norm not in _VALID_LAKH_WORDS:
        raise ValueError('lakh_word must be "লক্ষ" or "লাখ"')
    return norm


def _convert_positive_bn(n: int, lakh_word: str = "লক্ষ") -> str:
    if n == 0:
        return ""
    parts: list[str] = []
    if n >= 10_000_000:
        crore, n = divmod(n, 10_000_000)
        parts.append(f"{_convert_positive_bn(crore, lakh_word)} কোটি")
    if n >= 100_000:
        lakh, n = divmod(n, 100_000)
        parts.append(f"{_BN_UNDER_100[lakh]} {lakh_word}")
    if n >= 1_000:
        thousand, n = divmod(n, 1_000)
        parts.append(f"{_BN_UNDER_100[thousand]} হাজার")
    if n >= 100:
        hundred, n = divmod(n, 100)
        parts.append(f"{_BN_UNDER_100[hundred]}শত")
    if n > 0:
        parts.append(_BN_UNDER_100[n])
    return " ".join(parts)


def _convert_under_100_en(n: int) -> str:
    if n < 20:
        return _EN_UNDER_20[n]
    ten, one = divmod(n, 10)
    return _EN_TENS[ten] if one == 0 else f"{_EN_TENS[ten]}-{_EN_UNDER_20[one]}"


def _convert_positive_en(n: int) -> str:
    if n == 0:
        return ""
    parts: list[str] = []
    if n >= 10_000_000:
        crore, n = divmod(n, 10_000_000)
        parts.append(f"{_convert_positive_en(crore)} Crore")
    if n >= 100_000:
        lakh, n = divmod(n, 100_000)
        parts.append(f"{_convert_under_100_en(lakh)} Lakh")
    if n >= 1_000:
        thousand, n = divmod(n, 1_000)
        parts.append(f"{_convert_under_100_en(thousand)} Thousand")
    if n >= 100:
        hundred, n = divmod(n, 100)
        parts.append(f"{_EN_UNDER_20[hundred]} Hundred")
    if n > 0:
        parts.append(_convert_under_100_en(n))
    return " ".join(parts)


def to_bangla_words(
    value: Union[int, str],
    *,
    lakh_word: Literal["লক্ষ", "লাখ"] = "লক্ষ",
) -> str:
    """Convert an integer into Bangla Academy standard cardinal words (NFC)."""
    if isinstance(value, bool):
        raise TypeError("Boolean is not a valid integer")
    norm_lakh = _validate_lakh_word(lakh_word)

    if isinstance(value, int):
        n = value
    elif isinstance(value, str):
        cleaned = re.sub(r"[,_\s]", "", to_ascii_digits(value))
        if not _INT_RE.fullmatch(cleaned):
            raise ValueError(f"Invalid integer for to_bangla_words: {value!r}")
        n = int(cleaned)
    else:
        raise TypeError(f"Unsupported type for to_bangla_words: {type(value).__name__}")

    if n == 0:
        return _BN_UNDER_100[0]
    neg = n < 0
    words = _convert_positive_bn(abs(n), norm_lakh)
    return unicodedata.normalize("NFC", f"ঋণাত্মক {words}" if neg else words)


def to_taka_words(
    amount: TakaInput,
    *,
    lang: Literal["bn", "en"] = "bn",
    only: bool = True,
    lakh_word: Literal["লক্ষ", "লাখ"] = "লক্ষ",
) -> str:
    """Convert a BDT amount into cheque, NGOAB voucher, or VAT invoice words."""
    if lang not in ("bn", "en"):
        raise ValueError('lang must be "bn" or "en"')
    parsed = parse_taka(amount)

    if lang == "en":
        if parsed.total_paisa == 0:
            return "Zero Taka Only" if only else "Zero Taka"
        chunks: list[str] = []
        if parsed.taka > 0:
            chunks.append(f"{_convert_positive_en(parsed.taka)} Taka")
        if parsed.paisa > 0:
            chunks.append(f"{_convert_under_100_en(parsed.paisa)} Paisa")
        sentence = " and ".join(chunks)
        if parsed.negative:
            sentence = f"Minus {sentence}"
        if only:
            sentence = f"{sentence} Only"
        return sentence

    norm_lakh = _validate_lakh_word(lakh_word)
    if parsed.total_paisa == 0:
        return unicodedata.normalize("NFC", "শূন্য টাকা মাত্র" if only else "শূন্য টাকা")

    bn_chunks: list[str] = []
    if parsed.taka > 0:
        bn_chunks.append(f"{_convert_positive_bn(parsed.taka, norm_lakh)} টাকা")
    if parsed.paisa > 0:
        bn_chunks.append(f"{_BN_UNDER_100[parsed.paisa]} পয়সা")

    bn_sentence = " ".join(bn_chunks)
    if parsed.negative:
        bn_sentence = f"ঋণাত্মক {bn_sentence}"
    if only:
        bn_sentence = f"{bn_sentence} মাত্র"
    return unicodedata.normalize("NFC", bn_sentence)
