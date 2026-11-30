"use client";

import { useEffect } from "react";
import { notifyDraftsChanged } from "./draft-watcher";

/**
 * Tiny client trigger mounted only when server-rendered drafts include `queued`/`labeling` work,
 * ensuring DraftWatcher starts polling after server redirects (e.g. `relabelDraftAction`).
 */
export function ActiveDraftsPing({ activeCount }: { activeCount: number }) {
  useEffect(() => {
    if (activeCount > 0) notifyDraftsChanged();
  }, [activeCount]);
  return null;
}
