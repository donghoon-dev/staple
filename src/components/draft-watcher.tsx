"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { getDraftStatusAction, type DraftStatusSummary } from "@/app/drafts/actions";
import { showToast } from "./toast";

/** Fired by the Add screen after an upload so polling starts right away. */
export const DRAFTS_CHANGED_EVENT = "staple:drafts-changed";
export function notifyDraftsChanged() {
  window.dispatchEvent(new Event(DRAFTS_CHANGED_EVENT));
}

const POLL_MS = 3_000;

/**
 * Polls draft status only while something is queued or labeling (ADR 0011), toasts when new
 * labels are ready, and refreshes the Closet so its "Needs review" row stays current.
 */
export function DraftWatcher() {
  const pathname = usePathname();
  const router = useRouter();
  const seenReady = useRef<Set<string> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (pathname === "/sign-in" || pathname.startsWith("/auth/")) return;
    let cancelled = false;

    const check = async () => {
      if (timer.current) clearTimeout(timer.current);
      let s: DraftStatusSummary | null = null;
      try {
        s = await getDraftStatusAction();
      } catch {
        // Offline or deploy in progress: try again on the next event.
      }
      if (cancelled || !s) return;

      const prev = seenReady.current;
      const fresh = prev ? s.readyIds.filter((id) => !prev.has(id)) : [];
      seenReady.current = new Set(s.readyIds);
      const active = s.queued + s.labeling;

      if (fresh.length > 0) {
        const onCloset = pathname === "/closet";
        if (onCloset) router.refresh();
        showToast({
          message:
            active > 0
              ? `${s.readyIds.length} ready to review · ${active} still labeling`
              : `${s.readyIds.length === 1 ? "1 garment" : `${s.readyIds.length} garments`} ready to review`,
          href: `/closet/review/${fresh[0]}`,
          actionLabel: "Review",
        });
      }
      if (active > 0) timer.current = setTimeout(check, POLL_MS);
      else if (prev && pathname === "/closet") router.refresh();
    };

    check();
    window.addEventListener(DRAFTS_CHANGED_EVENT, check);
    return () => {
      cancelled = true;
      window.removeEventListener(DRAFTS_CHANGED_EVENT, check);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [pathname, router]);

  return null;
}
