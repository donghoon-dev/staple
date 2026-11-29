/**
 * Locale for Server Components (from the internal `[lang]` root segment, ADR 0012).
 * Server Actions can't read root params: use `getActionLocale()` from ./action-locale instead.
 */
import { lang } from "next/root-params";
import { DEFAULT_LOCALE, dictFor, isLocale, type Locale } from "./index";

export async function getLocale(): Promise<Locale> {
  const l = await lang();
  return isLocale(l) ? l : DEFAULT_LOCALE;
}

export async function getT() {
  return dictFor(await getLocale());
}
