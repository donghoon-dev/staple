"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * Back link for pages reachable from multiple entry points (e.g. `/privacy` from `/sign-in` or `/profile`).
 * Uses browser history for in-app transitions, falling back to `fallbackHref` on direct/external visits.
 */
export function HistoryBackLink({ fallbackHref, label }: { fallbackHref: string; label: string }) {
  const router = useRouter();

  function handleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (typeof window === "undefined" || window.history.length <= 1) return;
    const hasExternalReferrer = (() => {
      if (!document.referrer) return false;
      try {
        return new URL(document.referrer).origin !== window.location.origin;
      } catch {
        return true;
      }
    })();
    if (!hasExternalReferrer) {
      e.preventDefault();
      router.back();
    }
  }

  return (
    <Link
      href={fallbackHref}
      onClick={handleClick}
      className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-muted active:bg-surface"
    >
      <span aria-hidden>←</span>
      <span>{label}</span>
    </Link>
  );
}
