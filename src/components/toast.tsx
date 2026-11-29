"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { useT } from "@/i18n/client";

export interface ToastInput {
  message: string;
  href?: string;
  actionLabel?: string;
}
interface Toast extends ToastInput {
  id: number;
}

// Tiny module-level store: any client component can call showToast(); <ToastHost/> renders it.
let current: Toast | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function showToast(t: ToastInput) {
  current = { ...t, id: ++seq };
  emit();
}
function dismiss(id: number) {
  if (current?.id === id) {
    current = null;
    emit();
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const TOAST_MS = 5_000;

export function ToastHost() {
  const t = useT();
  const toast = useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => dismiss(toast.id), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast]);

  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-50 mx-auto flex w-[calc(100%-2.5rem)] max-w-sm items-center justify-between gap-3 rounded-2xl bg-foreground px-4 py-3 text-sm text-background shadow-lg"
    >
      <span className="min-w-0">{toast.message}</span>
      {toast.href ? (
        <Link
          href={toast.href}
          onClick={() => dismiss(toast.id)}
          className="shrink-0 rounded-full bg-background/15 px-3 py-1.5 text-xs font-semibold"
        >
          {toast.actionLabel ?? t.common.open}
        </Link>
      ) : (
        <button type="button" onClick={() => dismiss(toast.id)} className="shrink-0 text-xs opacity-70">
          {t.common.dismiss}
        </button>
      )}
    </div>
  );
}
