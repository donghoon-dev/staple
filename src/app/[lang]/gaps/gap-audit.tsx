"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { ClosetThumb } from "@/app/[lang]/check/check-result";
import { Segmented } from "@/components/segmented";
import { SEASONS, type Season } from "@/data/essentials-matrix";
import { colorName } from "@/data/essentials-matrix.ko";
import {
  buildGapReport,
  rankRecommendationCandidates,
  recommendationStateKey,
  seasonForDate,
  type SlotStatus,
} from "@/domain/gaps";
import { countOverlayChanges, effectiveSlotText } from "@/domain/matrix";
import type { Garment, MatrixOverlay, Profile } from "@/domain/schemas";
import { useLocale, useT } from "@/i18n/client";
import { MatrixEditor } from "./matrix-editor";
import { RecommendationsSection } from "./recommendations-section";

type GapsTab = "rec" | "checklist";
type ChecklistFilter = "missing" | "owned" | "all";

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
  const G = t.gaps;
  const [tab, setTab] = useState<GapsTab>("rec");
  const [seasonOverride, setSeasonOverride] = useState<Season | null>(null);
  const [filter, setFilter] = useState<ChecklistFilter>("missing");
  const [openSlotId, setOpenSlotId] = useState<string | null>(null);
  const [showTier2, setShowTier2] = useState(false);
  const [overlay, setOverlay] = useState<MatrixOverlay>(profile.matrixOverlay);
  const [editingMatrix, setEditingMatrix] = useState(false);
  const currentSeason = useCurrentSeason();
  const season = seasonOverride ?? currentSeason;

  if (editingMatrix) {
    return (
      <MatrixEditor
        gender={profile.gender}
        overlay={overlay}
        onOverlayChange={setOverlay}
        onDone={() => {
          setEditingMatrix(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    );
  }

  if (!season) {
    return <div className="h-64 animate-pulse rounded-2xl bg-surface" />;
  }

  const effectiveProfile: Profile = { ...profile, matrixOverlay: overlay };
  const report = buildGapReport(profile.gender, garments, season, overlay);
  const candidates = rankRecommendationCandidates({
    gender: profile.gender,
    lifestyle: profile.lifestyle,
    garments,
    season,
    overlay,
    limit: 4,
  });
  const stateKey = recommendationStateKey({ profile: effectiveProfile, garments, season, locale });
  const pct = report.tier1Total > 0 ? Math.round((report.tier1Filled / report.tier1Total) * 100) : 100;
  const changes = countOverlayChanges(profile.gender, overlay);

  // Map active garments to their assigned slot ID so checklist rows can show owned thumbnails.
  const ownedBySlot = new Map<string, ClosetThumb[]>();
  for (const g of garments) {
    if (g.archivedAt !== null || !g.essentialSlotId) continue;
    const thumb = closetIndex[g.id];
    if (!thumb) continue;
    const list = ownedBySlot.get(g.essentialSlotId);
    if (list) list.push(thumb);
    else ownedBySlot.set(g.essentialSlotId, [thumb]);
  }

  const tier1MissingCount = report.tier1Total - report.tier1Filled;
  const effectiveFilter: ChecklistFilter =
    filter === "missing" && tier1MissingCount === 0 && report.tier2Total === report.tier2Filled
      ? "all"
      : filter;

  const filterItems = (items: SlotStatus[]) =>
    items.filter((s) =>
      effectiveFilter === "missing"
        ? s.ownedCount === 0
        : effectiveFilter === "owned"
          ? s.ownedCount > 0
          : true,
    );

  const visibleTier1 = filterItems(report.tier1);
  const visibleTier2 = filterItems(report.tier2);

  return (
    <div className="space-y-4">
      {/* Main view tabs: Next buys vs Checklist */}
      <Segmented
        value={tab}
        options={[
          { value: "rec", label: G.tabRec },
          { value: "checklist", label: G.tabChecklist(report.tier1Filled, report.tier1Total) },
        ]}
        onChange={setTab}
      />

      {/* Compact season pills + customize button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {SEASONS.map((s) => {
            const active = s === season;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => setSeasonOverride(s)}
                className={`min-h-8 rounded-full px-2.5 text-xs font-medium transition-colors ${
                  active ? "bg-foreground text-background" : "text-muted active:text-foreground"
                }`}
              >
                {t.enums.season[s]}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingMatrix(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold active:opacity-80"
        >
          <span>{G.customizeButton}</span>
          {changes.total > 0 && (
            <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold">
              {changes.total}
            </span>
          )}
        </button>
      </div>

      {tab === "rec" ? (
        <RecommendationsSection
          key={`${season}:${locale}:${candidates[0]?.slot.id ?? "none"}`}
          userId={userId}
          season={season}
          stateKey={stateKey}
          candidates={candidates}
          closetIndex={closetIndex}
        />
      ) : (
        <div className="space-y-4">
          {/* Compact Tier 1 progress bar */}
          <section className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold">
                {G.tier1} · {pct}%
              </p>
              <p className="text-xs tabular-nums text-muted">
                {report.tier1Filled}/{report.tier1Total} ·{" "}
                {G.inSeason(t.enums.season[season], report.inSeasonFilled, report.inSeasonTotal)}
              </p>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
            </div>
          </section>

          {/* Filter pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["missing", G.filterMissing(tier1MissingCount)],
                ["owned", G.filterOwned(report.tier1Filled)],
                ["all", G.filterAll(report.tier1Total)],
              ] as const
            ).map(([value, label]) => {
              const active = effectiveFilter === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFilter(value);
                    setOpenSlotId(null);
                  }}
                  className={`min-h-8 rounded-full px-3 text-xs font-medium transition-colors ${
                    active
                      ? "bg-foreground text-background"
                      : "border border-border bg-surface text-muted active:text-foreground"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {visibleTier1.length > 0 ? (
            <CompactSlotList
              items={visibleTier1}
              ownedBySlot={ownedBySlot}
              openSlotId={openSlotId}
              onToggle={(id) => setOpenSlotId((prev) => (prev === id ? null : id))}
            />
          ) : (
            <p className="rounded-2xl border border-border bg-surface px-4 py-4 text-center text-xs text-muted">
              {G.checklistEmptyFilter}
            </p>
          )}

          {report.tier2Total > 0 && (
            <section className="space-y-2.5 pt-1">
              <button
                type="button"
                aria-expanded={showTier2}
                onClick={() => setShowTier2((prev) => !prev)}
                className="flex min-h-11 w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 py-2.5 text-left active:opacity-80"
              >
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold">{G.tier2}</span>
                  <span className="text-xs tabular-nums text-muted">
                    {G.tier2Summary(report.tier2Filled, report.tier2Total)}
                  </span>
                </div>
                <span className="text-xs font-medium text-muted">
                  {showTier2 ? `${G.hideTier2} ▴` : `${G.showTier2} ▾`}
                </span>
              </button>
              {showTier2 &&
                (visibleTier2.length > 0 ? (
                  <CompactSlotList
                    items={visibleTier2}
                    ownedBySlot={ownedBySlot}
                    openSlotId={openSlotId}
                    onToggle={(id) => setOpenSlotId((prev) => (prev === id ? null : id))}
                  />
                ) : (
                  <p className="rounded-2xl border border-border bg-surface px-4 py-3 text-center text-xs text-muted">
                    {G.checklistEmptyFilter}
                  </p>
                ))}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function CompactSlotList({
  items,
  ownedBySlot,
  openSlotId,
  onToggle,
}: {
  items: SlotStatus[];
  ownedBySlot: ReadonlyMap<string, ClosetThumb[]>;
  openSlotId: string | null;
  onToggle: (slotId: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const G = t.gaps;

  return (
    <ol className="space-y-1.5">
      {items.map(({ slot, ownedCount, inSeason }) => {
        const text = effectiveSlotText(slot, locale);
        const ownedThumbs = ownedBySlot.get(slot.id) ?? [];
        const leadThumb = ownedThumbs[0];
        const open = openSlotId === slot.id;
        const colorsDisplay = [...slot.colors, ...slot.altColors]
          .map((c) => colorName(c, locale))
          .join(" · ");
        const checkNote = `${text.item} (${colorsDisplay}, ${text.fabric})`;
        const checkHref = `/check?slot=${encodeURIComponent(slot.id)}&note=${encodeURIComponent(checkNote)}`;

        return (
          <li key={slot.id} className="overflow-hidden rounded-xl border border-border bg-surface">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => onToggle(slot.id)}
              className="flex min-h-12 w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-left active:opacity-80"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                {ownedCount > 0 ? (
                  leadThumb?.imageUrl ? (
                    <span className="size-7 shrink-0 overflow-hidden rounded-lg border border-border bg-background">
                      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                      <img src={leadThumb.imageUrl} alt={leadThumb.title} className="size-full object-cover" />
                    </span>
                  ) : (
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600/15 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      ✓
                    </span>
                  )
                ) : (
                  <span
                    aria-hidden
                    className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-background"
                  />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`truncate text-sm font-medium ${ownedCount > 0 ? "text-muted" : "text-foreground"}`}
                    >
                      {text.item}
                    </span>
                    {slot.isCustom && (
                      <span className="shrink-0 rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold">
                        {G.customBadge}
                      </span>
                    )}
                    {slot.promoted && (
                      <span className="shrink-0 rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold">
                        {G.promotedBadge}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {ownedCount > 0 ? (
                  <span className="text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {G.owned(ownedCount)}
                  </span>
                ) : inSeason ? (
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
                    {G.missingNow}
                  </span>
                ) : (
                  <span className="text-[11px] text-muted">{G.missing}</span>
                )}
                <span aria-hidden className="text-[10px] text-muted">
                  {open ? "▴" : "▾"}
                </span>
              </div>
            </button>

            {open && (
              <div className="space-y-2.5 border-t border-border bg-background/60 px-3.5 py-3 text-xs">
                <p className="leading-relaxed">
                  <span className="font-medium text-muted">{G.slotSpecLabel}: </span>
                  {colorsDisplay} · {text.fabric}
                </p>
                {text.tip && <p className="leading-relaxed text-muted">{text.tip}</p>}

                {ownedThumbs.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-muted">{G.slotOwnedLabel}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {ownedThumbs.map((g) => (
                        <Link
                          key={g.id}
                          href={`/closet/${g.id}`}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-border bg-surface py-1 pr-2.5 pl-1 text-xs font-medium active:opacity-80"
                        >
                          <span className="size-5 shrink-0 overflow-hidden rounded bg-background">
                            {g.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                              <img src={g.imageUrl} alt={g.title} className="size-full object-cover" />
                            ) : null}
                          </span>
                          <span className="truncate">{g.title}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="font-mono text-[10px] text-muted">
                    {slot.id} · {t.enums.category[slot.category]}
                  </span>
                  {ownedCount === 0 && (
                    <Link
                      href={checkHref}
                      className="inline-flex min-h-8 items-center gap-1 font-semibold text-foreground underline underline-offset-4 active:opacity-75"
                    >
                      <span>{G.slotCheckCta}</span>
                      <span aria-hidden>→</span>
                    </Link>
                  )}
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
