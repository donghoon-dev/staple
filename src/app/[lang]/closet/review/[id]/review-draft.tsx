"use client";

import { useState, useTransition } from "react";
import { LabelReview } from "@/components/label-review";
import { notifyDraftsChanged } from "@/components/draft-watcher";
import { GarmentLabelSchema, type Gender, type GarmentLabel } from "@/domain/schemas";
import type { DraftStatus } from "@/server/rows";
import { useT } from "@/i18n/client";
import type { Dict } from "@/i18n";
import { confirmDraftAction, discardDraftAction, relabelDraftAction } from "@/server/draft-actions";

export function ReviewDraft(props: {
  id: string;
  status: DraftStatus;
  label: GarmentLabel | null;
  provider: string | null;
  error: string | null;
  memo: string;
  gender: Gender;
  imageUrl: string | null;
}) {
  const t = useT();
  const [label, setLabel] = useState(props.label);
  const [memo, setMemo] = useState(props.memo);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const valid = label ? GarmentLabelSchema.safeParse(label).success : false;
  const busy = props.status === "queued" || props.status === "labeling";

  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      setError(null);
      const res = (await fn()) as { ok: false; error: string } | undefined;
      if (res && !res.ok) setError(res.error);
    });

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        {props.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
          <img src={props.imageUrl} alt={t.review.photoAlt} className="max-h-[45dvh] w-full object-contain" />
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center text-sm text-muted">{t.common.photoUnavailable}</div>
        )}
      </div>

      {busy && (
        <p className="rounded-xl bg-surface px-3.5 py-3 text-sm text-muted">
          {t.review.stillLabeling}
        </p>
      )}
      {props.status === "failed" && (
        <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
          {labelErrorText(props.error, t)}
        </p>
      )}

      {label && props.status === "ready" && (
        <LabelReview label={label} gender={props.gender} provider={props.provider ?? "ai"} onChange={setLabel} />
      )}

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{t.review.note}</span>
        <textarea
          rows={2}
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          maxLength={1000}
          placeholder={t.review.notePlaceholder}
          className="w-full resize-none rounded-xl border border-border bg-surface px-3.5 py-3 text-base placeholder:text-muted focus:border-foreground focus:outline-none"
        />
        <span className="mt-1 block text-xs text-muted">{t.review.noteHelp}</span>
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
          {error}
        </p>
      )}

      {props.status === "ready" && (
        <button
          type="button"
          disabled={!valid || pending}
          onClick={() => run(() => confirmDraftAction(props.id, JSON.stringify(label), memo))}
          className="min-h-12 w-full rounded-xl bg-foreground text-sm font-semibold text-background disabled:opacity-40"
        >
          {pending ? t.common.saving : valid ? t.review.save : t.review.fixToSave}
        </button>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={pending || busy}
          onClick={() =>
            run(async () => {
              notifyDraftsChanged();
              return relabelDraftAction(props.id, memo);
            })
          }
          className="min-h-12 rounded-xl border border-border bg-surface text-sm font-semibold disabled:opacity-40"
        >
          {props.status === "failed" ? t.review.tryAgain : t.review.relabel}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => discardDraftAction(props.id))}
          className="min-h-12 rounded-xl border border-border text-sm font-medium text-red-700 disabled:opacity-40 dark:text-red-300"
        >
          {t.review.discard}
        </button>
      </div>
    </div>
  );
}

/** Draft errors are stored as AI error codes (ADR 0012); older rows may hold English text. */
function labelErrorText(error: string | null, t: Dict): string {
  if (!error) return t.review.failedFallback;
  return error in t.labelErrors ? t.labelErrors[error as keyof Dict["labelErrors"]] : error;
}
