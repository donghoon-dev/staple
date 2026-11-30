"use client";

import { useRouter } from "next/navigation";
import { useAppPathname, useT } from "@/i18n/client";
import { useEffect, useRef } from "react";
import { getDraftStatusAction, type DraftStatusSummary } from "@/server/draft-actions";
import { showToast } from "./toast";

/** Fired by Add or active draft lists so polling starts right away. */
export const DRAFTS_CHANGED_EVENT = "staple:drafts-changed";
export function notifyDraftsChanged() {
  window.dispatchEvent(new Event(DRAFTS_CHANGED_EVENT));
}

const POLL_MS = 3_000;
const SKIP_PATHS = ["/sign-in", "/auth", "/privacy", "/changelog"];

function shouldSkipPath(pathname: string): boolean {
  return SKIP_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Polls draft status only while something is queued or labeling (ADR 0011), toasts when new
 * labels are ready or fail, and refreshes the Closet only when draft state actually changed.
 */
export function DraftWatcher() {
  const pathname = useAppPathname();
  const t = useT();
  const router = useRouter();
  const isSkipped = shouldSkipPath(pathname);

  const pathnameRef = useRef(pathname);
  const tRef = useRef(t);
  const seenReady = useRef<Set<string> | null>(null);
  const seenFailed = useRef<Set<string> | null>(null);
  const wasActive = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    pathnameRef.current = pathname;
    tRef.current = t;
  }, [pathname, t]);

  useEffect(() => {
    if (isSkipped) return;
    let cancelled = false;

    const check = async () => {
      if (inFlight.current) return;
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      inFlight.current = true;
      let s: DraftStatusSummary | null = null;
      try {
        s = await getDraftStatusAction();
      } catch {
        // Offline or deploy in progress: try again on the next event.
      } finally {
        inFlight.current = false;
      }
      if (cancelled || !s) return;

      const prevReady = seenReady.current;
      const freshReady = prevReady ? s.readyIds.filter((id) => !prevReady.has(id)) : [];
      seenReady.current = new Set(s.readyIds);

      const prevFailed = seenFailed.current;
      const freshFailed = prevFailed ? s.failedIds.filter((id) => !prevFailed.has(id)) : [];
      seenFailed.current = new Set(s.failedIds);

      const active = s.queued + s.labeling;
      const justFinished = wasActive.current && active === 0;
      wasActive.current = active > 0;

      const onCloset = pathnameRef.current === "/closet";
      const dict = tRef.current;

      if (freshReady.length > 0) {
        if (onCloset) router.refresh();
        showToast({
          message:
            active > 0
              ? dict.watcher.readyMixed(s.readyIds.length, active)
              : dict.watcher.readyOnly(s.readyIds.length),
          href: `/closet/review/${freshReady[0]}`,
          actionLabel: dict.common.review,
        });
      } else if (freshFailed.length > 0) {
        if (onCloset) router.refresh();
        showToast({
          message: dict.watcher.failedOnly(freshFailed.length),
          href: `/closet/review/${freshFailed[0]}`,
          actionLabel: dict.common.review,
        });
      } else if (justFinished && onCloset) {
        router.refresh();
      }

      if (active > 0) {
        timer.current = setTimeout(check, POLL_MS);
      }
    };

    check();
    window.addEventListener(DRAFTS_CHANGED_EVENT, check);
    return () => {
      cancelled = true;
      window.removeEventListener(DRAFTS_CHANGED_EVENT, check);
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };
  }, [isSkipped, router]);

  return null;
}
