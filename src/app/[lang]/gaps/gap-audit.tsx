"use client";

import { useState, useSyncExternalStore } from "react";
import type { ClosetThumb } from "@/app/[lang]/check/check-result";
import { Segmented } from "@/components/segmented";
import { SEASONS, type Season } from "@/data/essentials-matrix";
import { colorName, slotText } from "@/data/essentials-matrix.ko";
import {
  buildGapReport,
  rankRecommendationCandidates,
  recommendationStateKey,
  seasonForDate,
  type SlotStatus,
} from "@/domain/gaps";
import type { Garment, Profile } from "@/domain/schemas";
import { useLocale, useT } from "@/i18n/client";
import { RecommendationsSection } from "./recommendations-section";

const noopSubscribe = () => () => {};

/** Current season is read on the client only (avoids prerendering a stale date). */
function useCurrentSeason(): Season | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => seasonForDate(new Date()),
    () => null,
  );
}

export function GapAudit({
  userId,
  profile,
  garments,
  closetIndex,
}: {
  userId: string;
  profile: Profile;
  garments: Garment[];
  closetIndex: Record<string, ClosetThumb>;
}) {
  const t = useT();
  const locale = useLocale();
  const [seasonOverride, setSeasonOverride] = useState<Season | null>(null);
  const [showTier2, setShowTier2] = useState(false);
  const currentSeason = useCurrentSeason();
  const season = seasonOverride ?? currentSeason;

  if (!season) {
    return <div className="h-64 animate-pulse rounded-2xl bg-surface" />;
  }

  const report = buildGapReport(profile.gender, garments, season);
  const candidates = rankRecommendationCandidates({
    gender: profile.gender,
    lifestyle: profile.lifestyle,
    garments,
    season,
    limit: 4,
  });
  const stateKey = recommendationStateKey({ profile, garments, season, locale });
  const pct = Math.round((report.tier1Filled / report.tier1Total) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          value={season}
          options={SEASONS.map((s) => ({ value: s, label: t.enums.season[s] }))}
          onChange={setSeasonOverride}
        />
      </div>

      <RecommendationsSection
        key={`${season}:${locale}`}
        userId={userId}
        season={season}
        stateKey={stateKey}
        candidates={candidates}
        closetIndex={closetIndex}
      />

      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium">{t.gaps.tier1}</p>
          <p className="text-sm tabular-nums text-muted">
            {report.tier1Filled} / {report.tier1Total}
          </p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-border">
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-3 text-xs text-muted">
          {t.gaps.inSeason(t.enums.season[season], report.inSeasonFilled, report.inSeasonTotal)}
        </p>
      </section>

      <SlotChecklist items={report.tier1} />

      <section className="space-y-3">
        <button
          type="button"
          onClick={() => setShowTier2((prev) => !prev)}
          className="flex min-h-11 w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3 text-left active:opacity-80"
        >
          <div>
            <p className="text-sm font-medium">{t.gaps.tier2}</p>
            <p className="text-xs text-muted">{t.gaps.tier2Summary(report.tier2Filled, report.tier2Total)}</p>
          </div>
          <span className="text-xs font-medium text-muted">
            {showTier2 ? t.gaps.hideTier2 : t.gaps.showTier2}
          </span>
        </button>
        {showTier2 && <SlotChecklist items={report.tier2} />}
      </section>
    </div>
  );
}

function SlotChecklist({ items }: { items: SlotStatus[] }) {
  const t = useT();
  const locale = useLocale();
  return (
    <ol className="space-y-2">
      {items.map(({ slot, ownedCount, inSeason }) => {
        const text = slotText(slot, locale);
        return (
          <li key={slot.id} className="rounded-xl border border-border bg-surface px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium leading-snug">{text.item}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {[...slot.colors, ...slot.altColors].map((c) => colorName(c, locale)).join(" · ")} — {text.fabric}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  ownedCount > 0
                    ? "bg-emerald-600/10 text-emerald-800 dark:text-emerald-300"
                    : inSeason
                      ? "bg-accent text-accent-foreground"
                      : "bg-border text-muted"
                }`}
              >
                {ownedCount > 0 ? t.gaps.owned(ownedCount) : inSeason ? t.gaps.missingNow : t.gaps.missing}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-[10px] text-muted">{slot.id}</p>
          </li>
        );
      })}
    </ol>
  );
}
