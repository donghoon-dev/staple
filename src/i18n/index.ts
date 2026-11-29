import { en, type Dict } from "./dictionaries/en";
import { ko } from "./dictionaries/ko";
import type { Locale } from "./locales";

export type { Dict };
export * from "./locales";

const DICTS: Record<Locale, Dict> = { en, ko };

export function dictFor(locale: Locale): Dict {
  return DICTS[locale];
}
