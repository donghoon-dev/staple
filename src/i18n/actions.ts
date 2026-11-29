"use server";

import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE } from "./index";

/** Profile → Language. The client reloads afterwards so no cached page shows the old language. */
export async function setLocaleAction(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
