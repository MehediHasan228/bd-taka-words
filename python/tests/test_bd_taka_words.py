import unittest
import unicodedata
from decimal import Decimal

from bd_taka_words import (
    format_taka,
    parse_taka,
    to_ascii_digits,
    to_bangla_digits,
    to_bangla_words,
    to_taka_words,
)


class TestBdTakaWords(unittest.TestCase):
    def test_digit_helpers(self) -> None:
        self.assertEqual(to_bangla_digits("125,500.75"), "১২৫,৫০০.৭৫")
        self.assertEqual(to_ascii_digits("৳ ১,২৫,৫০০.৭৫"), "৳ 1,25,500.75")

    def test_parse_taka_valid_inputs(self) -> None:
        parsed = parse_taka("৳ ১,২৫,৫০০.৫০")
        self.assertEqual((parsed.negative, parsed.taka, parsed.paisa, parsed.total_paisa), (False, 125500, 50, 12550050))

        cheque = parse_taka("Tk. 50,000/-")
        self.assertEqual((cheque.negative, cheque.taka, cheque.paisa), (False, 50000, 0))

        neg_zero = parse_taka("-0.00")
        self.assertEqual((neg_zero.negative, neg_zero.total_paisa), (False, 0))

        rollover = parse_taka("99.995")
        self.assertEqual((rollover.taka, rollover.paisa), (100, 0))

        neg = parse_taka("-BDT 19.99")
        self.assertEqual((neg.negative, neg.taka, neg.paisa, neg.total_paisa), (True, 19, 99, -1999))

        rounded = parse_taka(Decimal("10.555"))
        self.assertEqual((rounded.taka, rounded.paisa), (10, 56))

        fp = parse_taka(0.1 + 0.2)
        self.assertEqual((fp.taka, fp.paisa, fp.total_paisa), (0, 30, 30))

    def test_parse_taka_rejects_invalid_inputs(self) -> None:
        for bad in ["", "   ", "abc", "12.34.56", "١٢٣", "12²", float("nan"), float("inf"), float("-inf"), None, True, False]:
            with self.assertRaises((ValueError, TypeError)):
                parse_taka(bad)  # type: ignore[arg-type]

    def test_format_taka_lakh_crore_grouping(self) -> None:
        self.assertEqual(format_taka(0), "৳০.০০")
        self.assertEqual(format_taka("-0.00"), "৳০.০০")
        self.assertEqual(format_taka(999), "৳৯৯৯.০০")
        self.assertEqual(format_taka(125500), "৳১,২৫,৫০০.০০")
        self.assertEqual(format_taka(12345678.5), "৳১,২৩,৪৫,৬৭৮.৫০")
        self.assertEqual(format_taka("10.56", decimals=1), "৳১০.৬")
        self.assertEqual(format_taka("1234567890", locale="en", decimals=0), "৳1,23,45,67,890")
        self.assertEqual(format_taka(125500, trim_zero_paisa=True), "৳১,২৫,৫০০")
        self.assertEqual(format_taka(125500.5, trim_zero_paisa=True), "৳১,২৫,৫০০.৫০")
        self.assertEqual(format_taka(-2500.75, space_after_symbol=True), "-৳ ২,৫০০.৭৫")
        with self.assertRaises(ValueError):
            format_taka(100, locale="fr")  # type: ignore[arg-type]

    def test_to_bangla_words_nfc_spellings(self) -> None:
        cases = [
            (0, "শূন্য"),
            (6, "ছয়"),
            (19, "উনিশ"),
            (29, "ঊনত্রিশ"),
            (35, "পঁয়ত্রিশ"),
            (37, "সাঁইত্রিশ"),
            (45, "পঁয়তাল্লিশ"),
            (53, "তিপ্পান্ন"),
            (54, "চুয়ান্ন"),
            (55, "পঞ্চান্ন"),
            (56, "ছাপ্পান্ন"),
            (59, "ঊনষাট"),
            (65, "পঁয়ষট্টি"),
            (69, "ঊনসত্তর"),
            (75, "পঁচাত্তর"),
            (79, "ঊনআশি"),
            (83, "তিরাশি"),
            (85, "পঁচাশি"),
            (89, "ঊননব্বই"),
            (95, "পঁচানব্বই"),
            (99, "নিরানব্বই"),
            (100, "একশত"),
            (605, "ছয়শত পাঁচ"),
        ]
        for num, expected in cases:
            actual = to_bangla_words(num)
            self.assertEqual(actual, unicodedata.normalize("NFC", expected))
            self.assertEqual(actual, unicodedata.normalize("NFC", actual))

    def test_to_taka_words_bangla_and_english(self) -> None:
        self.assertEqual(to_taka_words(0), "শূন্য টাকা মাত্র")
        self.assertEqual(to_taka_words("-0.00"), "শূন্য টাকা মাত্র")
        self.assertEqual(to_taka_words("৳ ১,২৫,৫০০/-"), "এক লক্ষ পঁচিশ হাজার পাঁচশত টাকা মাত্র")
        self.assertEqual(to_taka_words(125500, lakh_word="লাখ", only=False), "এক লাখ পঁচিশ হাজার পাঁচশত টাকা")
        self.assertEqual(
            to_taka_words("1,52,34,567.50"),
            "এক কোটি বাহান্ন লক্ষ চৌত্রিশ হাজার পাঁচশত সাতষট্টি টাকা পঞ্চাশ পয়সা মাত্র",
        )
        self.assertEqual(to_taka_words("0.75"), "পঁচাত্তর পয়সা মাত্র")
        self.assertEqual(to_taka_words("1500000000"), "একশত পঞ্চাশ কোটি টাকা মাত্র")
        self.assertEqual(to_taka_words("1000000000000"), "এক লক্ষ কোটি টাকা মাত্র")
        self.assertEqual(to_taka_words(-500), "ঋণাত্মক পাঁচশত টাকা মাত্র")
        self.assertEqual(to_taka_words(0, lang="en"), "Zero Taka Only")
        self.assertEqual(
            to_taka_words(125500.5, lang="en"),
            "One Lakh Twenty-Five Thousand Five Hundred Taka and Fifty Paisa Only",
        )
        self.assertEqual(
            to_taka_words("1500000000", lang="en", only=False),
            "One Hundred Fifty Crore Taka",
        )
        self.assertEqual(to_taka_words(-1050, lang="en"), "Minus One Thousand Fifty Taka Only")
        with self.assertRaises(ValueError):
            to_taka_words(100, lang="hi")  # type: ignore[arg-type]
        with self.assertRaises(ValueError):
            to_taka_words(100, lakh_word="হাজার")  # type: ignore[arg-type]


if __name__ == "__main__":
    unittest.main()
