"use client";

import { useState, useTransition } from "react";
import { useT } from "@/i18n/client";
import { deleteAccountAction } from "./actions";

/** Two-step irreversible account & data deletion with explicit acknowledgement checkbox (ADR 0015). */
export function DeleteAccount() {
  const t = useT();
  const P = t.profile;
  const [armed, setArmed] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, startTransition] = useTransition();

  function handleDelete() {
    if (!acknowledged || deleting) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteAccountAction();
      if (res && !res.ok) setError(res.error);
    });
  }

  return (
    <section className="mt-8">
      <h2 className="mb-2 text-sm font-medium text-muted">{P.dangerTitle}</h2>
      <div className="rounded-2xl border border-border bg-surface p-4">
        {armed ? (
          <div className="space-y-3.5">
            <p className="text-xs leading-relaxed text-red-800 dark:text-red-300">{P.deleteWarning}</p>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-background p-3">
              <input
                type="checkbox"
                checked={acknowledged}
                disabled={deleting}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-red-700"
              />
              <span className="text-xs leading-snug text-foreground">{P.deleteAcknowledge}</span>
            </label>

            {error && (
              <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-300">
                {error}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setArmed(false);
                  setAcknowledged(false);
                  setError(null);
                }}
                className="min-h-12 rounded-xl border border-border bg-background text-sm font-semibold disabled:opacity-40"
              >
                {t.garment.cancel}
              </button>
              <button
                type="button"
                disabled={!acknowledged || deleting}
                onClick={handleDelete}
                className="min-h-12 rounded-xl bg-red-700 text-sm font-semibold text-white active:opacity-90 disabled:opacity-40"
              >
                {deleting ? P.deletingAccount : P.deleteConfirm}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setArmed(true)}
            className="min-h-11 w-full rounded-xl border border-red-700/30 text-sm font-medium text-red-700 active:bg-red-700/5 dark:border-red-400/30 dark:text-red-300"
          >
            {P.deleteAccount}
          </button>
        )}
      </div>
    </section>
  );
}
