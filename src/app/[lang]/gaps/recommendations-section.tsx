"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { ClosetThumb } from "@/app/[lang]/check/check-result";
import type { Season } from "@/data/essentials-matrix";
import { colorName } from "@/data/essentials-matrix.ko";
import type { RankedCandidate, RecommendationReasonTag } from "@/domain/gaps";
import { effectiveSlotText } from "@/domain/matrix";
import { RecommendationPlanSchema, type RecommendationPlan } from "@/domain/schemas";
import { useLocale, useT } from "@/i18n/client";
import { generateRecommendationsAction } from "@/server/recommendation-actions";

interface CachedRecommendation {
  stateKey: string;
  plan: RecommendationPlan;
  provider: string;
}

function cacheStorageKey(userId: string, season: Season, locale: string): string {
  return `staple:rec:v1:${userId}:${season}:${locale}`;
}

function readCached(key: string): CachedRecommendation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedRecommendation>;
    if (typeof parsed.stateKey !== "string" || typeof parsed.provider !== "string") return null;
    const plan = RecommendationPlanSchema.safeParse(parsed.plan);
    if (!plan.success) return null;
    return { stateKey: parsed.stateKey, plan: plan.data, provider: parsed.provider };
  } catch {
    return null;
  }
}

function writeCached(key: string, value: CachedRecommendation): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

export function RecommendationsSection({
  userId,
  season,
  stateKey,
  candidates,
  closetIndex,
}: {
  userId: string;
  season: Season;
  stateKey: string;
  candidates: RankedCandidate[];
  closetIndex: Record<string, ClosetThumb>;
}) {
  const t = useT();
  const locale = useLocale();
  const G = t.gaps;
  const storageKey = cacheStorageKey(userId, season, locale);

  const [cached, setCached] = useState<CachedRecommendation | null>(() => readCached(storageKey));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (candidates.length === 0) {
    return (
      <section className="rounded-2xl border border-emerald-600/25 bg-emerald-600/5 p-5">
        <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">{G.recAllDoneTitle}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{G.recAllDoneBody}</p>
      </section>
    );
  }

  const isStale = cached !== null && cached.stateKey !== stateKey;
  const itemBySlot = new Map(cached?.plan.items.map((item) => [item.slotId, item]) ?? []);

  function handleGenerate() {
    setError(null);
    startTransition(async () => {
      const res = await generateRecommendationsAction(season);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (!res.plan) {
        setCached(null);
        return;
      }
      const next: CachedRecommendation = {
        stateKey: res.stateKey,
        plan: res.plan,
        provider: res.provider,
      };
      writeCached(storageKey, next);
      setCached(next);
    });
  }

  return (
    <section className="space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">{G.recTitle}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{G.recSubtitle}</p>
        </div>
        {cached && !isStale && (
          <button
            type="button"
            onClick={handleGenerate}
            disabled={pending}
            className="min-h-9 shrink-0 rounded-full border border-border bg-surface px-3 text-xs font-medium text-muted active:opacity-80 disabled:opacity-50"
          >
            {pending ? G.recGenerating : G.recRefresh}
          </button>
        )}
      </div>

      {(!cached || isStale) && (
        <div className="rounded-2xl border border-border bg-surface p-3.5">
          {isStale && <p className="mb-2.5 text-xs text-amber-800 dark:text-amber-300">{G.recStale}</p>}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={pending}
            className="min-h-11 w-full rounded-xl bg-foreground px-4 text-sm font-semibold text-background active:opacity-90 disabled:opacity-50"
          >
            {pending ? G.recGenerating : isStale ? G.recRefresh : G.recGenerate}
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-300">
          {error}
        </p>
      )}

      {cached?.provider === "mock" && (
        <p className="rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          {G.recMock}
        </p>
      )}

      {cached?.plan.summary && (
        <p className="rounded-2xl border border-border bg-surface px-4 py-3 text-sm leading-relaxed">
          {cached.plan.summary}
        </p>
      )}

      <ol className="space-y-3">
        {candidates.map((cand, index) => {
          const { slot, reasons, compatibleOwnedCount } = cand;
          const text = effectiveSlotText(slot, locale);
          const ai = itemBySlot.get(slot.id);
          const colorsDisplay = [...slot.colors, ...slot.altColors]
            .map((c) => colorName(c, locale))
            .join(" · ");
          const checkNote = ai?.checkHint ?? `${text.item} (${colorsDisplay}, ${text.fabric})`;
          const checkHref = `/check?slot=${encodeURIComponent(slot.id)}&note=${encodeURIComponent(checkNote)}`;

          return (
            <li key={slot.id} className="rounded-2xl border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground">
                      {index + 1}
                    </span>
                    <span className="font-mono text-[10px] text-muted">{slot.id}</span>
                    <span className="text-[11px] text-muted">{t.enums.category[slot.category]}</span>
                    {slot.isCustom && (
                      <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold">
                        {G.customBadge}
                      </span>
                    )}
                    {slot.promoted && (
                      <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold">
                        {G.promotedBadge}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold leading-snug">{ai ? ai.headline : text.item}</h3>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {reasons.map((tag: RecommendationReasonTag) => (
                  <span
                    key={tag}
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      tag === "in_season"
                        ? "bg-accent/15 text-foreground"
                        : "bg-background text-muted"
                    }`}
                  >
                    {tag === "versatile_pairings" && compatibleOwnedCount > 0
                      ? G.recCompatible(compatibleOwnedCount)
                      : G.reasonTag[tag]}
                  </span>
                ))}
              </div>

              {ai ? (
                <div className="mt-3 space-y-3">
                  <p className="text-xs leading-relaxed text-muted">{ai.whyNow}</p>
                  <dl className="space-y-1.5 rounded-xl bg-background p-3 text-xs">
                    <SpecRow label={G.recFit} value={ai.fitSpec} />
                    <SpecRow label={G.recFabric} value={ai.fabricSpec} />
                    <SpecRow label={G.recColor} value={ai.colorSpec} />
                  </dl>

                  {ai.outfitPairings.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold text-muted">{G.recPairings}</p>
                      <ul className="space-y-2">
                        {ai.outfitPairings.map((pairing, pIdx) => (
                          <li key={pIdx} className="space-y-1.5 rounded-xl border border-border bg-background p-2.5">
                            <div className="flex flex-wrap gap-1.5">
                              {pairing.garmentIds.map((gid) => {
                                const g = closetIndex[gid];
                                if (!g) return null;
                                return (
                                  <Link
                                    key={gid}
                                    href={`/closet/${g.id}`}
                                    className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-border bg-surface py-1 pr-2.5 pl-1 text-xs active:opacity-80"
                                  >
                                    <span className="size-6 shrink-0 overflow-hidden rounded-md bg-background">
                                      {g.imageUrl ? (
                                        // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                                        <img src={g.imageUrl} alt={g.title} className="size-full object-cover" />
                                      ) : null}
                                    </span>
                                    <span className="truncate font-medium">{g.title}</span>
                                  </Link>
                                );
                              })}
                            </div>
                            <p className="text-xs leading-relaxed text-muted">{pairing.description}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-2.5 space-y-1 text-xs text-muted">
                  <p>
                    {colorsDisplay} — {text.fabric}
                  </p>
                  <p className="leading-relaxed opacity-90">{text.tip}</p>
                </div>
              )}

              <div className="mt-3.5 border-t border-border pt-3">
                <Link
                  href={checkHref}
                  className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-foreground underline-offset-4 hover:underline active:opacity-75"
                >
                  <span>{G.recCheckCta}</span>
                  <span aria-hidden>→</span>
                </Link>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[4.25rem_1fr] gap-2">
      <dt className="font-medium text-muted">{label}</dt>
      <dd className="leading-snug text-foreground">{value}</dd>
    </div>
  );
}
