"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { OutfitBoard } from "@/components/outfit-board";
import { showToast } from "@/components/toast";
import { SEASONS, type Season } from "@/data/essentials-matrix";
import {
  canSuggestOutfits,
  OUTFIT_OCCASIONS,
  outfitSuggestionStateKey,
  type OutfitBoardGarment,
} from "@/domain/outfits";
import {
  OutfitSuggestionPlanSchema,
  type Garment,
  type Outfit,
  type OutfitOccasion,
  type OutfitSuggestion,
  type OutfitSuggestionPlan,
  type Profile,
} from "@/domain/schemas";
import { useLocale, useT } from "@/i18n/client";
import { createOutfitAction, suggestOutfitsAction } from "@/server/outfit-actions";

interface CachedSuggestion {
  stateKey: string;
  plan: OutfitSuggestionPlan;
  provider: string;
}

function cacheKey(userId: string, season: Season, occasion: OutfitOccasion, anchor: string | null, locale: string) {
  return `staple:outfits:v1:${userId}:${season}:${occasion}:${anchor ?? "any"}:${locale}`;
}

function readCached(key: string): CachedSuggestion | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedSuggestion>;
    if (typeof parsed.stateKey !== "string" || typeof parsed.provider !== "string") return null;
    const plan = OutfitSuggestionPlanSchema.safeParse(parsed.plan);
    if (!plan.success) return null;
    return { stateKey: parsed.stateKey, plan: plan.data, provider: parsed.provider };
  } catch {
    return null;
  }
}

function writeCached(key: string, value: CachedSuggestion): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

export function AiOutfitsPanel({
  userId,
  profile,
  garments,
  boardById,
  initialSeason,
  initialOccasion,
  initialAnchorId,
  onSavedToLooks,
  onCustomize,
  onBack,
}: {
  userId: string;
  profile: Profile | null;
  garments: readonly Garment[];
  boardById: ReadonlyMap<string, OutfitBoardGarment>;
  initialSeason: Season;
  initialOccasion: OutfitOccasion;
  initialAnchorId: string | null;
  onSavedToLooks: (outfit: Outfit) => void;
  onCustomize: (suggestion: OutfitSuggestion, currentAnchorId: string | null) => void;
  onBack: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const L = t.looks;
  const e = t.enums;

  const [season, setSeason] = useState<Season>(initialSeason);
  const [occasion, setOccasion] = useState<OutfitOccasion>(initialOccasion);
  const [anchorId, setAnchorId] = useState<string | null>(
    initialAnchorId && boardById.has(initialAnchorId) ? initialAnchorId : null,
  );
  const [cachedByKey, setCachedByKey] = useState<Record<string, CachedSuggestion | null>>({});
  const [savedIndexes, setSavedIndexes] = useState<Set<string>>(() => new Set());
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const ready = canSuggestOutfits(garments);
  const storageKey = cacheKey(userId, season, occasion, anchorId, locale);
  const cached =
    storageKey in cachedByKey ? cachedByKey[storageKey] : readCached(storageKey);

  const currentStateKey = profile
    ? outfitSuggestionStateKey({
        profile,
        garments,
        season,
        occasion,
        anchorGarmentId: anchorId,
        locale,
      })
    : "";
  const isStale = cached !== null && currentStateKey !== "" && cached.stateKey !== currentStateKey;

  function handleGenerate() {
    if (!profile || !ready || pending) return;
    setError(null);
    startTransition(async () => {
      const res = await suggestOutfitsAction({
        season,
        occasion,
        anchorGarmentId: anchorId,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const next: CachedSuggestion = {
        stateKey: res.stateKey,
        plan: res.plan,
        provider: res.provider,
      };
      writeCached(storageKey, next);
      setCachedByKey((prev) => ({ ...prev, [storageKey]: next }));
    });
  }

  async function handleSaveSuggestion(suggestion: OutfitSuggestion, idx: number) {
    const itemKey = `${storageKey}:${idx}`;
    if (savedIndexes.has(itemKey) || savingKey) return;
    setSavingKey(itemKey);
    setError(null);
    try {
      const res = await createOutfitAction({
        name: suggestion.name,
        garmentIds: suggestion.garmentIds,
        seasons: suggestion.seasons,
        occasion: suggestion.occasion,
        memo: suggestion.stylingTip,
        source: "ai",
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSavedIndexes((prev) => new Set(prev).add(itemKey));
      onSavedToLooks(res.outfit);
      showToast({ message: L.builderSavedToast });
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted active:text-foreground"
        >
          <span aria-hidden>←</span>
          <span>{L.aiBack}</span>
        </button>
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">{L.aiEyebrow}</p>
        <h2 className="text-xl font-semibold tracking-tight">{L.aiTitle}</h2>
        <p className="text-xs leading-relaxed text-muted">{L.aiSubtitle}</p>
      </div>

      {!profile ? (
        <section className="rounded-2xl border border-border bg-surface p-5 text-center">
          <p className="text-sm text-muted">{L.aiProfileNeeded}</p>
          <Link
            href="/profile?next=/closet?tab=looks"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-foreground px-5 text-sm font-semibold text-background"
          >
            {t.profileRequired.cta}
          </Link>
        </section>
      ) : !ready ? (
        <section className="rounded-2xl border border-dashed border-border bg-surface p-5 text-center">
          <p className="text-sm text-muted">{L.needMoreGarments}</p>
          <Link
            href="/add"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground"
          >
            {t.nav.add}
          </Link>
        </section>
      ) : (
        <>
          {/* Season & occasion filters */}
          <div className="space-y-2">
            <div className="flex items-center gap-1">
              {SEASONS.map((s) => {
                const active = s === season;
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSeason(s)}
                    className={`min-h-8 rounded-full px-2.5 text-xs font-medium transition-colors ${
                      active ? "bg-foreground text-background" : "text-muted active:text-foreground"
                    }`}
                  >
                    {e.season[s]}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {OUTFIT_OCCASIONS.map((occ) => {
                const active = occ === occasion;
                return (
                  <button
                    key={occ}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setOccasion(occ)}
                    className={`min-h-8 rounded-full px-3 text-xs font-medium transition-colors ${
                      active
                        ? "bg-foreground text-background"
                        : "border border-border bg-surface text-muted active:text-foreground"
                    }`}
                  >
                    {e.occasion[occ]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional anchor garment picker */}
          <section className="space-y-2 rounded-2xl border border-border bg-surface p-3.5">
            <p className="text-[11px] font-semibold text-muted">{L.aiAnchorLabel}</p>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                aria-pressed={anchorId === null}
                onClick={() => setAnchorId(null)}
                className={`min-h-8 shrink-0 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap ${
                  anchorId === null
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-background text-muted"
                }`}
              >
                {L.aiAnchorNone}
              </button>
              {garments.map((g) => {
                const active = anchorId === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAnchorId(g.id)}
                    className={`min-h-8 max-w-44 shrink-0 truncate rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap ${
                      active
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border bg-background text-foreground"
                    }`}
                  >
                    {g.title}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Generate / refresh CTA */}
          <div className="space-y-2">
            {isStale && <p className="text-xs text-amber-800 dark:text-amber-300">{L.aiStale}</p>}
            <button
              type="button"
              disabled={pending}
              onClick={handleGenerate}
              className="min-h-12 w-full rounded-xl bg-foreground px-4 text-sm font-semibold text-background active:opacity-90 disabled:opacity-50"
            >
              {pending ? L.aiGenerating : cached ? L.aiRefresh : L.aiGenerate}
            </button>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-300">
              {error}
            </p>
          )}

          {cached?.provider === "mock" && (
            <p className="rounded-xl bg-amber-500/10 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-300">
              {L.aiMock}
            </p>
          )}

          {cached?.plan.summary && (
            <p className="rounded-2xl border border-border bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-muted">
              {cached.plan.summary}
            </p>
          )}

          {cached && (
            <ol className="space-y-3">
              {cached.plan.outfits.map((outfit, idx) => {
                const boardItems = outfit.garmentIds
                  .map((id) => boardById.get(id))
                  .filter((g): g is OutfitBoardGarment => Boolean(g));
                const itemKey = `${storageKey}:${idx}`;
                const isSaved = savedIndexes.has(itemKey);
                const isSaving = savingKey === itemKey;

                return (
                  <li key={`${outfit.name}-${idx}`} className="overflow-hidden rounded-2xl border border-border bg-surface">
                    <div className="border-b border-border bg-background/70 p-3">
                      <OutfitBoard garments={boardItems} />
                    </div>
                    <div className="space-y-2.5 p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold leading-snug">{outfit.name}</h3>
                        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-foreground">
                          {e.occasion[outfit.occasion]}
                        </span>
                      </div>

                      <p className="text-xs leading-relaxed text-muted">{outfit.reason}</p>

                      <p className="rounded-xl bg-background px-3 py-2 text-xs leading-relaxed">
                        <span className="font-semibold text-foreground">{L.aiTipLabel} · </span>
                        <span className="text-muted">{outfit.stylingTip}</span>
                      </p>

                      {outfit.missingHint && (
                        <p className="rounded-xl border border-border/80 px-3 py-2 text-[11px] leading-relaxed text-muted">
                          <span className="font-semibold text-foreground">{L.aiMissingLabel} · </span>
                          {outfit.missingHint}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                        <span className="text-[11px] text-muted">{L.itemCount(boardItems.length)}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={Boolean(savingKey)}
                            onClick={() => onCustomize(outfit, anchorId)}
                            className="min-h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium active:opacity-80 disabled:opacity-40"
                          >
                            {L.aiCustomize}
                          </button>
                          <button
                            type="button"
                            disabled={isSaved || Boolean(savingKey)}
                            onClick={() => handleSaveSuggestion(outfit, idx)}
                            className={`min-h-9 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                              isSaved
                                ? "bg-emerald-600/15 text-emerald-800 dark:text-emerald-300"
                                : "bg-foreground text-background active:opacity-90 disabled:opacity-40"
                            }`}
                          >
                            {isSaved ? L.aiSaved : isSaving ? L.aiSaving : L.aiSave}
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </>
      )}
    </div>
  );
}
