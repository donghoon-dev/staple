"use client";

import { useState, useSyncExternalStore } from "react";
import type { Gender, Season } from "@/data/essentials-matrix";
import type { Garment } from "@/domain/schemas";
import { SEASONS } from "@/data/essentials-matrix";
import { buildGapReport, seasonForDate } from "@/domain/gaps";
import { Segmented } from "@/components/segmented";
import { colorName, slotText } from "@/data/essentials-matrix.ko";
import { useLocale, useT } from "@/i18n/client";

const noopSubscribe = () => () => {};

/** Current season is read on the client only (avoids prerendering a stale date). */
function useCurrentSeason(): Season | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => seasonForDate(new Date()),
    () => null,
  );
}

export function GapAudit({ gender, garments }: { gender: Gender; garments: Garment[] }) {
  const t = useT();
  const locale = useLocale();
  const [seasonOverride, setSeasonOverride] = useState<Season | null>(null);
  const currentSeason = useCurrentSeason();
  const season = seasonOverride ?? currentSeason;

  if (!season) {
    return <div className="h-64 animate-pulse rounded-2xl bg-surface" />;
  }

  const report = buildGapReport(gender, garments, season);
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

      <ol className="space-y-2">
        {report.tier1.map(({ slot, ownedCount, inSeason }) => {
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
    </div>
  );
}
