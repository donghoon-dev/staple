"use client";

import { useState, useSyncExternalStore } from "react";
import type { Gender, Season } from "@/data/essentials-matrix";
import { SEASONS } from "@/data/essentials-matrix";
import { buildGapReport, seasonForDate } from "@/domain/gaps";

const noopSubscribe = () => () => {};

/** Current season is read on the client only (avoids prerendering a stale date). */
function useCurrentSeason(): Season | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => seasonForDate(new Date()),
    () => null,
  );
}

export function GapAudit() {
  // TODO(Step 4): read gender from profile and garments from the repository.
  const [gender, setGender] = useState<Gender>("male");
  const [seasonOverride, setSeasonOverride] = useState<Season | null>(null);
  const currentSeason = useCurrentSeason();
  const season = seasonOverride ?? currentSeason;

  if (!season) {
    return <div className="h-64 animate-pulse rounded-2xl bg-surface" />;
  }

  const report = buildGapReport(gender, [], season);
  const pct = Math.round((report.tier1Filled / report.tier1Total) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          value={gender}
          options={[
            { value: "male", label: "Men's" },
            { value: "female", label: "Women's" },
          ]}
          onChange={setGender}
        />
        <Segmented
          value={season}
          options={SEASONS.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
          onChange={setSeasonOverride}
        />
      </div>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium">Tier 1 foundation</p>
          <p className="text-sm tabular-nums text-muted">
            {report.tier1Filled} / {report.tier1Total}
          </p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-border">
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-3 text-xs text-muted">
          In season ({season}): {report.inSeasonFilled} / {report.inSeasonTotal} filled
        </p>
      </section>

      <ol className="space-y-2">
        {report.tier1.map(({ slot, ownedCount, inSeason }) => (
          <li key={slot.id} className="rounded-xl border border-border bg-surface px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium leading-snug">{slot.item}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {[...slot.colors, ...slot.altColors].join(" · ")} — {slot.fabric}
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
                {ownedCount > 0 ? `Owned ×${ownedCount}` : inSeason ? "Missing · now" : "Missing"}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-[10px] text-muted">{slot.id}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-full border border-border bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={`min-h-9 rounded-full px-3 text-xs font-medium transition-colors ${
            o.value === value ? "bg-foreground text-background" : "text-muted"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
