"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, dictFor, stripLocale, type Locale } from "./index";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

export function useT() {
  return dictFor(useLocale());
}

/**
 * Pathname without the internal locale prefix. The server renders `/ko/closet` (proxy rewrite)
 * while the browser shows `/closet`; stripping keeps both sides equal (no hydration mismatch).
 */
export function useAppPathname(): string {
  return stripLocale(usePathname());
}
