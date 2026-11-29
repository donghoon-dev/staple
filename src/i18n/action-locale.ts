import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, dictFor, isLocale, LOCALE_COOKIE, type Locale } from "./index";

/** Locale inside Server Actions (root params are unavailable there), from the cookie the proxy uses. */
export async function getActionLocale(): Promise<Locale> {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

export async function getActionT() {
  return dictFor(await getActionLocale());
}
