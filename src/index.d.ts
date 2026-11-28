export type TakaInput = string | number | bigint;

export interface ParsedTaka {
  negative: boolean;
  taka: bigint;
  paisa: number;
  totalPaisa: bigint;
}

export interface FormatTakaOptions {
  /** Digit locale: 'bn' (০-৯, default) or 'en' (0-9). */
  locale?: "bn" | "en";
  /** Currency symbol prefix (default: '৳'). */
  symbol?: string;
  /** Number of decimal digits from 0 to 6 (default: 2). */
  decimals?: number;
  /** Omit '.০০' / '.00' when paisa is zero (default: false). */
  trimZeroPaisa?: boolean;
  /** Insert a space between symbol and digits (default: false). */
  spaceAfterSymbol?: boolean;
}

export interface BanglaWordsOptions {
  /** Formal 'লক্ষ' (default) or colloquial 'লাখ'. */
  lakhWord?: "লক্ষ" | "লাখ";
}

export interface TakaWordsOptions {
  /** Output language: 'bn' (default) or 'en'. */
  lang?: "bn" | "en";
  /** Append 'মাত্র' / 'Only' for cheques and vouchers (default: true). */
  only?: boolean;
  /** Formal 'লক্ষ' (default) or colloquial 'লাখ' when lang is 'bn'. */
  lakhWord?: "লক্ষ" | "লাখ";
}

export declare function toBanglaDigits(value: TakaInput): string;
export declare function toAsciiDigits(value: TakaInput): string;
export declare function parseTaka(input: TakaInput): ParsedTaka;
export declare function formatTaka(amount: TakaInput, options?: FormatTakaOptions): string;
export declare function toBanglaWords(value: TakaInput, options?: BanglaWordsOptions): string;
export declare function toTakaWords(amount: TakaInput, options?: TakaWordsOptions): string;
