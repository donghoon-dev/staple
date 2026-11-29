/** Supported UI languages (ADR 0012). Korean is the default for everyone. */
export const LOCALES = ["ko", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ko";
/** Cookie set by Profile → Language; read by the proxy (rewrite) and server actions. */
export const LOCALE_COOKIE = "staple-locale";

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

/** `/ko/closet` → `/closet`; unprefixed paths are returned unchanged. */
export function stripLocale(pathname: string): string {
  const seg = pathname.split("/")[1];
  if (!isLocale(seg)) return pathname;
  return pathname.slice(seg.length + 1) || "/";
}

/**
 * Where to render an unprefixed page path: `/closet` → `/<locale>/closet` (ADR 0012).
 * Route handlers (`/auth/*`), Next internals, files and already-prefixed paths are left alone.
 */
export function localeRewritePath(pathname: string, cookieLocale: string | undefined): string | null {
  if (pathname === "/" || pathname === "/auth" || pathname.startsWith("/auth/")) return null;
  if (pathname.startsWith("/_next") || pathname.startsWith("/__next")) return null;
  if (pathname.split("/").pop()?.includes(".")) return null;
  if (stripLocale(pathname) !== pathname) return null;
  const locale = isLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;
  return `/${locale}${pathname}`;
}
