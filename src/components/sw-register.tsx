"use client";

import { useEffect } from "react";

/** Registers the minimal offline-shell Service Worker (`/sw.js`) once on supported browsers. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Ignore registration failures in unsupported contexts (e.g. private browsing).
    });
  }, []);

  return null;
}
