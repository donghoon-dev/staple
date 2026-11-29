import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, localeRewritePath, stripLocale } from "@/i18n/locales";
import { supabaseEnv } from "./env";

/** Paths reachable without signing in (ADR 0008: everything else requires login). */
const PUBLIC_PATHS = ["/sign-in", "/auth", "/privacy", "/changelog"];

export function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Refreshes the Supabase session cookie, redirects signed-out visitors to /sign-in, and rewrites
 * page paths into the internal `[lang]` segment.
 */
export async function updateSession(request: NextRequest) {
  const rewritePath = localeRewritePath(request.nextUrl.pathname, request.cookies.get(LOCALE_COOKIE)?.value);
  const rewriteUrl = rewritePath ? new URL(rewritePath + request.nextUrl.search, request.url) : null;
  const pass = () => (rewriteUrl ? NextResponse.rewrite(rewriteUrl, { request }) : NextResponse.next({ request }));
  let response = pass();
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(toSet, headers) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = pass();
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Do not run code between createServerClient and getClaims (session refresh happens here).
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { search } = request.nextUrl;
  const pathname = stripLocale(request.nextUrl.pathname);

  if (!signedIn && !isPublicPath(pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = "/sign-in";
    target.search = "";
    if (pathname !== "/" && pathname !== "/closet") target.searchParams.set("next", pathname + search);
    return redirectWithCookies(target, response);
  }
  if (signedIn && pathname === "/sign-in") {
    const target = request.nextUrl.clone();
    target.pathname = "/closet";
    target.search = "";
    return redirectWithCookies(target, response);
  }
  return response;
}

function redirectWithCookies(target: URL, from: NextResponse) {
  const res = NextResponse.redirect(target);
  from.cookies.getAll().forEach((c) => res.cookies.set(c));
  return res;
}
