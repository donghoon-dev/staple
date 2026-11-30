"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Segmented } from "@/components/segmented";
import { colorName } from "@/data/essentials-matrix.ko";
import { effectiveSlotText, findEffectiveSlot } from "@/domain/matrix";
import {
  categoryHasFitAndWeight,
  type FinalAction,
  type Gender,
  type MatrixOverlay,
  type PurchaseCheck,
  type PurchaseVerdict,
} from "@/domain/schemas";
import { useLocale, useT } from "@/i18n/client";
import { deleteCheckAction, saveCheckToClosetAction, setCheckActionAction } from "@/server/check-actions";

export interface ClosetThumb {
  id: string;
  title: string;
  imageUrl: string | null;
}

export interface CheckWithUrl {
  check: PurchaseCheck;
  imageUrl: string | null;
  provider?: string;
}

export const VERDICT_CARD_STYLES: Record<PurchaseVerdict, string> = {
  strong_buy: "border-emerald-600/30 bg-emerald-600/10 text-emerald-900 dark:text-emerald-200",
  conditional_buy: "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200",
  pass: "border-rose-600/30 bg-rose-600/10 text-rose-900 dark:text-rose-200",
};

export const VERDICT_BADGE_STYLES: Record<PurchaseVerdict, string> = {
  strong_buy: "bg-emerald-700 text-white",
  conditional_buy: "bg-amber-600 text-white",
  pass: "bg-rose-700 text-white",
};

export function CheckResultView({
  item,
  gender,
  overlay,
  closetIndex,
  ownedSlotCounts,
  onBack,
  onActionUpdated,
  onDeleted,
}: {
  item: CheckWithUrl;
  gender: Gender;
  overlay?: MatrixOverlay;
  closetIndex: Record<string, ClosetThumb>;
  ownedSlotCounts: Record<string, number>;
  onBack: () => void;
  onActionUpdated: (id: string, action: FinalAction) => void;
  onDeleted: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const C = t.check;
  const { check, imageUrl, provider } = item;
  const { analysis } = check;
  const { candidate } = analysis;

  const [finalAction, setFinalAction] = useState<FinalAction>(check.finalAction);
  const [error, setError] = useState<string | null>(null);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [updatingAction, startActionTransition] = useTransition();
  const [addingToCloset, startAddTransition] = useTransition();
  const [deleting, startDeleteTransition] = useTransition();

  const slot = candidate.essentialSlotId
    ? findEffectiveSlot(candidate.essentialSlotId, gender, overlay)
    : null;
  const ownedInSlot = candidate.essentialSlotId ? (ownedSlotCounts[candidate.essentialSlotId] ?? 0) : 0;

  function handleDecision(next: FinalAction) {
    if (next === finalAction) return;
    setError(null);
    const prev = finalAction;
    setFinalAction(next);
    startActionTransition(async () => {
      const res = await setCheckActionAction(check.id, next);
      if (!res.ok) {
        setFinalAction(prev);
        setError(res.error);
        return;
      }
      onActionUpdated(check.id, res.finalAction);
    });
  }

  function handleAddToCloset() {
    setError(null);
    startAddTransition(async () => {
      const res = await saveCheckToClosetAction(check.id);
      if (res && !res.ok) setError(res.error);
    });
  }

  function handleDelete() {
    setError(null);
    startDeleteTransition(async () => {
      const res = await deleteCheckAction(check.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onDeleted(check.id);
    });
  }

  const colorsText = [candidate.colors.primary, ...candidate.colors.secondary]
    .map((c) => colorName(c, locale))
    .join(", ");

  return (
    <article className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted active:text-foreground"
      >
        <span aria-hidden>←</span>
        <span>{C.backToNew}</span>
      </button>

      {provider === "mock" && (
        <p className="rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          {C.mock}
        </p>
      )}

      {/* Verdict hero */}
      <section className={`rounded-2xl border p-4 ${VERDICT_CARD_STYLES[analysis.verdict]}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${VERDICT_BADGE_STYLES[analysis.verdict]}`}
          >
            {C.verdictLabel[analysis.verdict]}
          </span>
          {analysis.duplicateWarning && (
            <span className="inline-flex items-center rounded-full bg-rose-600/15 px-2.5 py-1 text-xs font-semibold text-rose-800 dark:text-rose-200">
              {C.duplicateBadge}
            </span>
          )}
          {slot && ownedInSlot === 0 && (
            <span className="inline-flex items-center rounded-full bg-emerald-600/15 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              {C.fillsGapBadge}
            </span>
          )}
          {slot && ownedInSlot > 0 && (
            <span className="inline-flex items-center rounded-full bg-black/10 px-2.5 py-1 text-xs font-medium dark:bg-white/10">
              {C.alreadyOwnedSlot(ownedInSlot)}
            </span>
          )}
        </div>
        <p className="mt-3 text-sm leading-relaxed">{analysis.verdictReason}</p>
      </section>

      {/* Candidate summary */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface p-4">
        <div className="flex gap-3.5">
          <div className="size-24 shrink-0 overflow-hidden rounded-xl border border-border bg-background">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
              <img src={imageUrl} alt={candidate.title} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center px-2 text-center text-[11px] text-muted">
                {t.common.noPhoto}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[11px] font-medium text-muted">{C.detectedItem}</p>
            <h2 className="text-base font-semibold leading-snug">{candidate.title}</h2>
            <p className="text-xs text-muted">
              {t.enums.category[candidate.categoryMajor]} · {candidate.categoryMinor}
            </p>
            {slot && (
              <p className="text-xs text-muted">
                {slot.id} · {effectiveSlotText(slot, locale).item}
              </p>
            )}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3 text-xs text-muted">
          <Tag>{colorsText}</Tag>
          <Tag>{candidate.material}</Tag>
          {categoryHasFitAndWeight(candidate.categoryMajor) && candidate.weightLevel && (
            <Tag>{t.enums.weight[candidate.weightLevel]}</Tag>
          )}
          {categoryHasFitAndWeight(candidate.categoryMajor) && candidate.fit && (
            <Tag>{t.enums.fit[candidate.fit]}</Tag>
          )}
          <Tag>{candidate.seasons.map((s) => t.enums.season[s]).join("·")}</Tag>
          <Tag>{t.enums.role[candidate.role]}</Tag>
        </div>
      </section>

      {/* Overlap check */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-semibold">{C.overlapsTitle}</h3>
        {analysis.overlaps.length === 0 ? (
          <p className="rounded-2xl border border-emerald-600/20 bg-emerald-600/5 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
            {C.noOverlaps}
          </p>
        ) : (
          <ul className="space-y-2">
            {analysis.overlaps.map((o) => {
              const g = closetIndex[o.garmentId];
              return (
                <li key={o.garmentId} className="rounded-2xl border border-border bg-surface p-3">
                  <div className="flex items-center gap-3">
                    <GarmentMiniThumb garment={g} fallbackLabel={C.removedGarment} />
                    <div className="min-w-0 flex-1">
                      {g ? (
                        <Link
                          href={`/closet/${g.id}`}
                          className="block truncate text-sm font-medium underline-offset-4 hover:underline"
                        >
                          {g.title}
                        </Link>
                      ) : (
                        <p className="truncate text-sm font-medium text-muted">{C.removedGarment}</p>
                      )}
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">{o.reason}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Outfit pairings */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-semibold">{C.pairingsTitle}</h3>
        {analysis.outfitPairings.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-muted">{C.noPairings}</p>
        ) : (
          <ul className="space-y-2.5">
            {analysis.outfitPairings.map((p, idx) => (
              <li key={idx} className="space-y-2.5 rounded-2xl border border-border bg-surface p-3.5">
                <div className="flex flex-wrap gap-2">
                  {p.garmentIds.map((gid) => {
                    const g = closetIndex[gid];
                    if (!g) {
                      return (
                        <span
                          key={gid}
                          className="inline-flex items-center rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs text-muted"
                        >
                          {C.removedGarment}
                        </span>
                      );
                    }
                    return (
                      <Link
                        key={gid}
                        href={`/closet/${g.id}`}
                        className="inline-flex max-w-full items-center gap-2 rounded-xl border border-border bg-background p-1 pr-2.5 text-xs font-medium active:opacity-80"
                      >
                        <GarmentMiniThumb garment={g} fallbackLabel={C.removedGarment} small />
                        <span className="truncate">{g.title}</span>
                      </Link>
                    );
                  })}
                </div>
                <p className="text-sm leading-relaxed text-muted">{p.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Body & fabric fit */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold">{C.bodyTitle}</h3>
        <p className="rounded-2xl border border-border bg-surface px-4 py-3.5 text-sm leading-relaxed">
          {analysis.bodyFabricAssessment}
        </p>
      </section>

      {/* Decision & actions */}
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">{C.decisionTitle}</h3>
          {updatingAction && <span className="text-xs text-muted">{t.common.saving}</span>}
        </div>
        <Segmented
          value={finalAction}
          options={[
            { value: "undecided", label: C.finalAction.undecided },
            { value: "bought", label: C.finalAction.bought },
            { value: "skipped", label: C.finalAction.skipped },
          ]}
          onChange={handleDecision}
        />

        {error && (
          <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-2.5 text-sm text-red-800 dark:text-red-300">
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={addingToCloset}
          onClick={handleAddToCloset}
          className="min-h-12 w-full rounded-xl bg-foreground text-sm font-semibold text-background active:opacity-90 disabled:opacity-50"
        >
          {addingToCloset ? C.addingToCloset : C.addToCloset}
        </button>

        <button
          type="button"
          onClick={onBack}
          className="min-h-12 w-full rounded-xl border border-border bg-background text-sm font-semibold active:opacity-90"
        >
          {C.checkAnother}
        </button>
      </section>

      {/* Two-step delete */}
      {deleteArmed ? (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDeleteArmed(false)}
            className="min-h-12 rounded-xl border border-border bg-surface text-sm font-semibold"
          >
            {t.garment.keep}
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="min-h-12 rounded-xl bg-red-700 text-sm font-semibold text-white disabled:opacity-50"
          >
            {deleting ? t.garment.deleting : t.garment.deleteForGood}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setDeleteArmed(true)}
          className="min-h-12 w-full rounded-xl border border-border text-sm font-medium text-red-700 dark:text-red-300"
        >
          {C.deleteCheck}
        </button>
      )}
    </article>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-background px-2.5 py-1">{children}</span>;
}

function GarmentMiniThumb({
  garment,
  fallbackLabel,
  small = false,
}: {
  garment: ClosetThumb | undefined;
  fallbackLabel: string;
  small?: boolean;
}) {
  const sizeCls = small ? "size-8 rounded-lg" : "size-12 rounded-xl";
  if (!garment?.imageUrl) {
    return (
      <div
        aria-label={garment?.title ?? fallbackLabel}
        className={`${sizeCls} shrink-0 border border-border bg-background`}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
    <img src={garment.imageUrl} alt={garment.title} className={`${sizeCls} shrink-0 border border-border object-cover`} />
  );
}
