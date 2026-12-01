"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { OutfitBoard } from "@/components/outfit-board";
import { SEASONS, type Season } from "@/data/essentials-matrix";
import { seasonForDate } from "@/domain/gaps";
import {
  OUTFIT_OCCASIONS,
  pickNextOutfit,
  type OutfitBoardGarment,
} from "@/domain/outfits";
import type { Garment, Outfit, OutfitInput, OutfitOccasion, Profile } from "@/domain/schemas";
import { useT } from "@/i18n/client";
import { AiOutfitsPanel } from "./ai-outfits-panel";
import { OutfitBuilder } from "./outfit-builder";

type ViewMode = "large" | "grid";
type PanelMode =
  | { kind: "list" }
  | { kind: "builder"; editing: Outfit | null; prefill?: OutfitInput | null; returnToAi?: { anchorId: string | null } }
  | { kind: "ai"; anchorId: string | null };

const noopSubscribe = () => () => {};

function useCurrentSeason(): Season {
  return useSyncExternalStore(
    noopSubscribe,
    () => seasonForDate(new Date()),
    () => "fall",
  );
}

export function LooksView({
  userId,
  profile,
  garments,
  boardGarments,
  outfits,
  onOutfitsChange,
  initialOpenAi = false,
  initialAnchorId = null,
  initialEditOutfitId = null,
}: {
  userId: string;
  profile: Profile | null;
  garments: readonly Garment[];
  boardGarments: readonly OutfitBoardGarment[];
  outfits: readonly Outfit[];
  onOutfitsChange: (next: Outfit[]) => void;
  initialOpenAi?: boolean;
  initialAnchorId?: string | null;
  initialEditOutfitId?: string | null;
}) {
  const t = useT();
  const L = t.looks;
  const e = t.enums;
  const currentSeason = useCurrentSeason();

  const [panel, setPanel] = useState<PanelMode>(() => {
    if (initialEditOutfitId) {
      const target = outfits.find((o) => o.id === initialEditOutfitId) ?? null;
      if (target) return { kind: "builder", editing: target };
    }
    return initialOpenAi ? { kind: "ai", anchorId: initialAnchorId } : { kind: "list" };
  });
  const [seasonFilter, setSeasonFilter] = useState<Season | "all">("all");
  const [occasionFilter, setOccasionFilter] = useState<OutfitOccasion | "all">("all");
  const [viewMode, setViewMode] = useState<ViewMode>("large");
  const [pickedId, setPickedId] = useState<string | null>(null);

  const boardById = new Map(boardGarments.map((g) => [g.id, g]));

  if (panel.kind === "builder") {
    return (
      <OutfitBuilder
        garments={boardGarments}
        initialOutfit={panel.editing}
        prefill={panel.prefill}
        defaultSeason={seasonFilter === "all" ? currentSeason : seasonFilter}
        onSaved={(saved) => {
          const exists = outfits.some((o) => o.id === saved.id);
          const next = exists
            ? outfits.map((o) => (o.id === saved.id ? saved : o))
            : [saved, ...outfits];
          onOutfitsChange(next);
          setPickedId(saved.id);
          setPanel({ kind: "list" });
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onDeleted={(id) => {
          onOutfitsChange(outfits.filter((o) => o.id !== id));
          if (pickedId === id) setPickedId(null);
          setPanel({ kind: "list" });
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onCancel={() => {
          setPanel(panel.returnToAi ? { kind: "ai", anchorId: panel.returnToAi.anchorId } : { kind: "list" });
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    );
  }

  if (panel.kind === "ai") {
    return (
      <AiOutfitsPanel
        userId={userId}
        profile={profile}
        garments={garments}
        boardById={boardById}
        initialSeason={seasonFilter === "all" ? currentSeason : seasonFilter}
        initialOccasion={occasionFilter === "all" ? "daily" : occasionFilter}
        initialAnchorId={panel.anchorId}
        onSavedToLooks={(saved) => {
          onOutfitsChange([saved, ...outfits.filter((o) => o.id !== saved.id)]);
          setPickedId(saved.id);
        }}
        onCustomize={(suggestion, currentAnchorId) => {
          setPanel({
            kind: "builder",
            editing: null,
            prefill: {
              name: suggestion.name,
              garmentIds: suggestion.garmentIds,
              seasons: suggestion.seasons,
              occasion: suggestion.occasion,
              memo: suggestion.stylingTip,
              source: "ai",
            },
            returnToAi: { anchorId: currentAnchorId },
          });
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onBack={() => {
          setPanel({ kind: "list" });
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    );
  }

  const filtered = outfits.filter((o) => {
    if (seasonFilter !== "all" && !o.seasons.includes(seasonFilter)) return false;
    if (occasionFilter !== "all" && o.occasion !== occasionFilter) return false;
    return true;
  });

  const pickedOutfit = pickedId ? (filtered.find((o) => o.id === pickedId) ?? null) : null;

  function handleQuickPick() {
    const next = pickNextOutfit(filtered, pickedId);
    if (!next) return;
    setPickedId(next.id);
  }

  return (
    <div className="space-y-4">
      {/* Season & occasion filters */}
      <div className="space-y-2">
        <div className="no-scrollbar -mx-5 flex items-center gap-1 overflow-x-auto px-5">
          <button
            type="button"
            aria-pressed={seasonFilter === "all"}
            onClick={() => {
              setSeasonFilter("all");
              setPickedId(null);
            }}
            className={`min-h-8 shrink-0 rounded-full px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
              seasonFilter === "all" ? "bg-foreground text-background" : "text-muted active:text-foreground"
            }`}
          >
            {L.allSeasons}
          </button>
          {SEASONS.map((s) => {
            const active = seasonFilter === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSeasonFilter(s);
                  setPickedId(null);
                }}
                className={`min-h-8 shrink-0 rounded-full px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active ? "bg-foreground text-background" : "text-muted active:text-foreground"
                }`}
              >
                {e.season[s]}
              </button>
            );
          })}
        </div>

        <div className="no-scrollbar -mx-5 flex items-center gap-1.5 overflow-x-auto px-5">
          {(["all", ...OUTFIT_OCCASIONS] as const).map((occ) => {
            const active = occasionFilter === occ;
            return (
              <button
                key={occ}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setOccasionFilter(occ);
                  setPickedId(null);
                }}
                className={`min-h-8 shrink-0 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-foreground text-background"
                    : "border border-border bg-surface text-muted active:text-foreground"
                }`}
              >
                {occ === "all" ? L.allOccasions : e.occasion[occ]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Calm, emoji-free quick pick banner when saved looks exist */}
      {filtered.length > 0 && (
        <section className="flex items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-surface px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-wide text-accent">{L.quickPickEyebrow}</p>
            <p className="mt-0.5 truncate text-xs text-muted">
              {pickedOutfit ? L.quickPickChosen(pickedOutfit.name) : L.quickPickHint}
            </p>
          </div>
          <button
            type="button"
            onClick={handleQuickPick}
            className="min-h-9 shrink-0 rounded-xl bg-accent px-3.5 text-xs font-semibold text-accent-foreground active:opacity-90"
          >
            {L.quickPickCta}
          </button>
        </section>
      )}

      {/* Primary action buttons */}
      {boardGarments.length >= 2 ? (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setPanel({ kind: "builder", editing: null });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="min-h-11 rounded-xl border border-border bg-surface px-3 text-sm font-semibold active:opacity-80"
          >
            {L.newLook}
          </button>
          <button
            type="button"
            onClick={() => {
              setPanel({ kind: "ai", anchorId: null });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="min-h-11 rounded-xl bg-foreground px-3 text-sm font-semibold text-background active:opacity-90"
          >
            {L.aiSuggest}
          </button>
        </div>
      ) : (
        <section className="rounded-2xl border border-dashed border-border bg-surface px-5 py-8 text-center">
          <p className="text-sm text-muted">{L.needMoreGarments}</p>
          <Link
            href="/add"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground"
          >
            {t.closet.addFirst}
          </Link>
        </section>
      )}

      {/* Saved looks list */}
      {outfits.length === 0 ? (
        boardGarments.length >= 2 ? (
          <section className="rounded-2xl border border-dashed border-border bg-surface px-5 py-8 text-center">
            <p className="text-sm font-medium">{L.emptyTitle}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{L.emptyBody}</p>
          </section>
        ) : null
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-muted">
              {L.savedTitle} <span className="tabular-nums">{filtered.length}</span>
            </h2>
            <div className="inline-flex rounded-full border border-border bg-surface p-0.5">
              <button
                type="button"
                aria-pressed={viewMode === "large"}
                onClick={() => setViewMode("large")}
                className={`min-h-7 rounded-full px-2.5 text-[11px] font-medium transition-colors ${
                  viewMode === "large" ? "bg-foreground text-background" : "text-muted"
                }`}
              >
                {L.viewLarge}
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                className={`min-h-7 rounded-full px-2.5 text-[11px] font-medium transition-colors ${
                  viewMode === "grid" ? "bg-foreground text-background" : "text-muted"
                }`}
              >
                {L.viewGrid}
              </button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="rounded-2xl border border-border bg-surface px-4 py-6 text-center text-xs text-muted">
              {L.emptyFilter}
            </p>
          ) : (
            <ul className={viewMode === "grid" ? "grid grid-cols-2 gap-2.5" : "space-y-3"}>
              {filtered.map((outfit) => {
                const boardItems = outfit.garmentIds
                  .map((id) => boardById.get(id))
                  .filter((g): g is OutfitBoardGarment => Boolean(g));
                const isPicked = pickedId === outfit.id;

                const openEditor = () => {
                  setPanel({ kind: "builder", editing: outfit });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                };

                if (viewMode === "grid") {
                  return (
                    <li
                      key={outfit.id}
                      className={`overflow-hidden rounded-2xl border bg-surface transition-shadow ${
                        isPicked ? "border-accent ring-2 ring-accent/20" : "border-border"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={openEditor}
                        className="flex size-full flex-col text-left active:opacity-80"
                      >
                        <div className="w-full border-b border-border bg-background/70 p-2">
                          <OutfitBoard garments={boardItems} compact interactive={false} />
                        </div>
                        <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                          <div>
                            <h3 className="line-clamp-2 text-xs font-semibold leading-snug">{outfit.name}</h3>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1">
                              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-foreground">
                                {e.occasion[outfit.occasion]}
                              </span>
                              {outfit.seasons.map((s) => (
                                <span key={s} className="rounded-full bg-background px-2 py-0.5 text-[10px] text-muted">
                                  {e.season[s]}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-1 border-t border-border pt-1.5 text-[10px] text-muted">
                            <span>{L.itemCount(boardItems.length)}</span>
                            <span className="font-medium text-foreground">{L.edit}</span>
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                }

                return (
                  <li
                    key={outfit.id}
                    className={`overflow-hidden rounded-2xl border bg-surface transition-shadow ${
                      isPicked ? "border-accent ring-2 ring-accent/20" : "border-border"
                    }`}
                  >
                    <div className="relative border-b border-border bg-background/70 p-3">
                      {outfit.source === "ai" && (
                        <span className="absolute top-2.5 right-2.5 z-10 rounded-full bg-accent/90 px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
                          {L.sourceAi}
                        </span>
                      )}
                      <OutfitBoard garments={boardItems} />
                    </div>

                    <div className="space-y-2 p-3.5">
                      <h3 className="text-sm font-semibold leading-snug">{outfit.name}</h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-foreground">
                          {e.occasion[outfit.occasion]}
                        </span>
                        {outfit.seasons.map((s) => (
                          <span key={s} className="rounded-full bg-background px-2 py-0.5 text-[10px] text-muted">
                            {e.season[s]}
                          </span>
                        ))}
                      </div>

                      {outfit.memo && <p className="text-xs leading-relaxed text-muted">{outfit.memo}</p>}

                      <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                        <span className="text-[11px] text-muted">{L.itemCount(boardItems.length)}</span>
                        <button
                          type="button"
                          onClick={openEditor}
                          className="min-h-8 rounded-lg border border-border bg-background px-3 text-xs font-medium active:opacity-80"
                        >
                          {L.edit}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
