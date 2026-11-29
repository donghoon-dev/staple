"use client";

import { useState, useTransition } from "react";
import { PhotoCapture } from "@/components/photo-capture";
import type { FinalAction, Gender } from "@/domain/schemas";
import { useT } from "@/i18n/client";
import { downscaleForAI } from "@/lib/downscale-image";
import { analyzePurchaseAction } from "@/server/check-actions";
import {
  CheckResultView,
  VERDICT_BADGE_STYLES,
  type CheckWithUrl,
  type ClosetThumb,
} from "./check-result";

const VERDICT_PREVIEW_STYLES = [
  "bg-emerald-600/10 text-emerald-800 dark:text-emerald-300",
  "bg-amber-500/10 text-amber-800 dark:text-amber-300",
  "bg-rose-600/10 text-rose-800 dark:text-rose-300",
];

export function BuyOrPass({
  gender,
  closetCount,
  closetIndex,
  ownedSlotCounts,
  initialChecks,
}: {
  gender: Gender;
  closetCount: number;
  closetIndex: Record<string, ClosetThumb>;
  ownedSlotCounts: Record<string, number>;
  initialChecks: CheckWithUrl[];
}) {
  const t = useT();
  const C = t.check;
  const [checks, setChecks] = useState<CheckWithUrl[]>(initialChecks);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [memo, setMemo] = useState("");
  const [captureKey, setCaptureKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [analyzing, startTransition] = useTransition();

  const selected = selectedId ? (checks.find((c) => c.check.id === selectedId) ?? null) : null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError(t.actions.photoEmpty);
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const downscaled = await downscaleForAI(file);
        const fd = new FormData();
        fd.set("image", downscaled, "candidate.jpg");
        if (memo.trim()) fd.set("memo", memo.trim());
        const res = await analyzePurchaseAction(fd);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        const created: CheckWithUrl = {
          check: res.check,
          imageUrl: res.imageUrl,
          provider: res.provider,
        };
        setChecks((prev) => [created, ...prev.filter((c) => c.check.id !== res.check.id)]);
        setSelectedId(res.check.id);
        setFile(null);
        setMemo("");
        setCaptureKey((k) => k + 1);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        setError(err instanceof Error ? err.message : C.analysisFailed);
      }
    });
  }

  function handleActionUpdated(id: string, finalAction: FinalAction) {
    setChecks((prev) =>
      prev.map((item) => (item.check.id === id ? { ...item, check: { ...item.check, finalAction } } : item)),
    );
  }

  function handleDeleted(id: string) {
    setChecks((prev) => prev.filter((item) => item.check.id !== id));
    setSelectedId(null);
  }

  if (selected) {
    return (
      <CheckResultView
        key={selected.check.id}
        item={selected}
        gender={gender}
        closetIndex={closetIndex}
        ownedSlotCounts={ownedSlotCounts}
        onBack={() => setSelectedId(null)}
        onActionUpdated={handleActionUpdated}
        onDeleted={handleDeleted}
      />
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <PhotoCapture
          key={captureKey}
          hint={C.hint}
          enableCrop
          onChange={(next) => {
            setFile(next);
            if (next) setError(null);
          }}
        />

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">{C.note}</span>
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            maxLength={500}
            placeholder={C.notePlaceholder}
            disabled={analyzing}
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base focus:border-foreground focus:outline-none disabled:opacity-50"
          />
        </label>

        <p className="text-xs text-muted">
          {closetCount === 0 ? C.emptyClosetHint : C.closetCount(closetCount)}
        </p>

        {error && (
          <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!file || analyzing}
          className="min-h-12 w-full rounded-xl bg-foreground text-sm font-semibold text-background active:opacity-90 disabled:opacity-40"
        >
          {analyzing ? C.analyzing : C.submit}
        </button>
      </form>

      {checks.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted">{C.recentTitle}</h2>
          <ul className="space-y-2">
            {checks.map(({ check, imageUrl }) => (
              <li key={check.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(check.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface p-2.5 text-left active:opacity-80"
                >
                  <div className="size-14 shrink-0 overflow-hidden rounded-xl border border-border bg-background">
                    {imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
                      <img src={imageUrl} alt={check.candidateSummary} className="size-full object-cover" />
                    ) : (
                      <div className="flex size-full items-center justify-center text-[10px] text-muted">
                        {t.common.noPhoto}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{check.candidateSummary}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${VERDICT_BADGE_STYLES[check.verdict]}`}
                      >
                        {C.verdictLabel[check.verdict]}
                      </span>
                      {check.finalAction !== "undecided" && (
                        <span className="rounded-full bg-background px-2 py-0.5 text-[11px] text-muted">
                          {C.finalAction[check.finalAction]}
                        </span>
                      )}
                      <span className="text-[11px] text-muted">{check.createdAt.slice(0, 10)}</span>
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section>
          <h2 className="mb-3 text-sm font-medium text-muted">{C.youGet}</h2>
          <div className="grid grid-cols-3 gap-2">
            {C.verdicts.map((v, i) => (
              <div key={v.label} className={`rounded-xl px-3 py-3 ${VERDICT_PREVIEW_STYLES[i]}`}>
                <p className="text-sm font-semibold">{v.label}</p>
                <p className="mt-0.5 text-[11px] leading-snug opacity-80">{v.note}</p>
              </div>
            ))}
          </div>
          <ul className="mt-4 space-y-1.5 text-sm text-muted">
            {C.bullets.map((b) => (
              <li key={b}>• {b}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
