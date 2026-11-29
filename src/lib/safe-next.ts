/** Only allow same-origin relative paths as post-login destinations (no open redirects). */
export function safeNext(next: string | null | undefined, fallback = "/closet"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
