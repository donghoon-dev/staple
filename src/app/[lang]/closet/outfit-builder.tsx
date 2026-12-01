"use client";

import { useState, useTransition } from "react";
import { OutfitBoard } from "@/components/outfit-board";
import { showToast } from "@/components/toast";
import { SEASONS, type Season } from "@/data/essentials-matrix";
import { OUTFIT_OCCASIONS, type OutfitBoardGarment } from "@/domain/outfits";
import {
  CategoryMajorSchema,
  type CategoryMajor,
  type Outfit,
  type OutfitInput,
  type OutfitOccasion,
} from "@/domain/schemas";
import { useT } from "@/i18n/client";
import {
  createOutfitAction,
  deleteOutfitAction,
  updateOutfitAction,
} from "@/server/outfit-actions";

const inputCls =
  "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base focus:border-foreground focus:outline-none";

const CATEGORIES: readonly CategoryMajor[] = CategoryMajorSchema.options;

export function OutfitBuilder({
  garments,
  initialOutfit,
  prefill,
  defaultSeason,
  onSaved,
  onDeleted,
  onCancel,
}: {
  garments: readonly OutfitBoardGarment[];
  initialOutfit?: Outfit | null;
  /** Optional prefilled values for creating a new outfit (e.g. customizing an AI suggestion). */
  prefill?: OutfitInput | null;
  defaultSeason: Season;
  onSaved: (outfit: Outfit) => void;
  onDeleted?: (id: string) => void;
  onCancel: () => void;
}) {
  const t = useT();
  const L = t.looks;
  const e = t.enums;

  const garmentById = new Map(garments.map((g) => [g.id, g]));
  const availableCats = CATEGORIES.filter((cat) => garments.some((g) => g.categoryMajor === cat));
  const seed = initialOutfit ?? prefill ?? null;

  const [activeCat, setActiveCat] = useState<CategoryMajor>(availableCats[0] ?? "tops");
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    seed ? seed.garmentIds.filter((id) => garmentById.has(id)) : [],
  );
  const [name, setName] = useState(seed?.name ?? "");
  const [seasons, setSeasons] = useState<Season[]>(() =>
    seed && seed.seasons.length > 0 ? [...seed.seasons] : [defaultSeason],
  );
  const [occasion, setOccasion] = useState<OutfitOccasion>(seed?.occasion ?? "daily");
  const [memo, setMemo] = useState(seed?.memo ?? "");
  const [error, setError] = useState<string | null>(null);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();

  const selectedGarments = selectedIds
    .map((id) => garmentById.get(id))
    .filter((g): g is OutfitBoardGarment => Boolean(g));
  const visibleGarments = garments.filter((g) => g.categoryMajor === activeCat);
  const valid = name.trim().length > 0 && selectedIds.length >= 1 && seasons.length >= 1;

  function toggleGarment(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 8) return prev;
      return [...prev, id];
    });
  }

  function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!valid || saving) return;
    setError(null);
    startSave(async () => {
      const payload = {
        name: name.trim(),
        garmentIds: selectedIds,
        seasons: SEASONS.filter((s) => seasons.includes(s)),
        occasion,
        memo: memo.trim() || null,
        source: initialOutfit?.source ?? prefill?.source ?? ("manual" as const),
      };
      const res = initialOutfit
        ? await updateOutfitAction(initialOutfit.id, payload)
        : await createOutfitAction(payload);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      showToast({ message: initialOutfit ? L.builderUpdatedToast : L.builderSavedToast });
      onSaved(res.outfit);
    });
  }

  function handleDelete() {
    if (!initialOutfit || deleting) return;
    setError(null);
    startDelete(async () => {
      const res = await deleteOutfitAction(initialOutfit.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      showToast({ message: L.builderDeletedToast });
      onDeleted?.(initialOutfit.id);
    });
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted active:text-foreground"
        >
          <span aria-hidden>←</span>
          <span>{L.builderBack}</span>
        </button>
        <h2 className="text-lg font-semibold tracking-tight">
          {initialOutfit ? L.builderTitleEdit : L.builderTitleNew}
        </h2>
        <p className="text-xs leading-relaxed text-muted">{L.builderSubtitle}</p>
      </div>

      {/* Live vertical flat-lay preview */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="bg-background/70 p-3">
          <OutfitBoard garments={selectedGarments} interactive={false} emptyMessage={L.builderEmptyPreview} />
        </div>
        <div className="flex items-center justify-between border-t border-border px-3.5 py-2.5 text-xs text-muted">
          <span className="font-medium text-foreground">{L.builderSelected(selectedGarments.length)}</span>
          <span>{selectedGarments.map((g) => g.title).slice(0, 2).join(" · ")}</span>
        </div>
      </section>

      {/* Category tabs + selectable garment grid */}
      <section className="space-y-3">
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1">
          {availableCats.map((cat) => {
            const on = cat === activeCat;
            const selectedInCat = selectedGarments.filter((g) => g.categoryMajor === cat).length;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={on}
                onClick={() => setActiveCat(cat)}
                className={`min-h-9 shrink-0 rounded-full border px-3 text-xs font-medium whitespace-nowrap ${
                  on ? "border-foreground bg-foreground text-background" : "border-border bg-surface text-muted"
                }`}
              >
                {e.category[cat]}
                {selectedInCat > 0 && <span className="ml-1 opacity-75">· {selectedInCat}</span>}
              </button>
            );
          })}
        </div>

        <ul className="grid grid-cols-3 gap-2">
          {visibleGarments.map((g) => {
            const picked = selectedIds.includes(g.id);
            return (
              <li key={g.id}>
                <button
                  type="button"
                  aria-pressed={picked}
                  onClick={() => toggleGarment(g.id)}
                  className={`relative flex w-full flex-col overflow-hidden rounded-xl border bg-surface p-1.5 text-left transition-colors active:opacity-80 ${
                    picked ? "border-accent ring-1 ring-accent" : "border-border"
                  }`}
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-background">
                    {g.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                      <img src={g.imageUrl} alt={g.title} loading="lazy" className="size-full object-contain p-0.5" />
                    ) : (
                      <div className="flex size-full items-center justify-center text-[10px] text-muted">
                        {t.common.noPhoto}
                      </div>
                    )}
                    {picked && (
                      <span className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground">
                        ✓
                      </span>
                    )}
                  </div>
                  <span className="mt-1.5 truncate text-[11px] font-medium leading-tight">{g.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Metadata form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">{L.builderNameLabel}</span>
          <input
            type="text"
            maxLength={80}
            value={name}
            onChange={(ev) => setName(ev.target.value)}
            placeholder={L.builderNamePlaceholder}
            className={inputCls}
          />
        </label>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-muted">{L.builderOccasionLabel}</span>
          <div className="flex flex-wrap gap-1.5">
            {OUTFIT_OCCASIONS.map((occ) => {
              const on = occasion === occ;
              return (
                <button
                  key={occ}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setOccasion(occ)}
                  className={`min-h-9 rounded-full border px-3 text-xs font-medium ${
                    on ? "border-foreground bg-foreground text-background" : "border-border bg-surface text-muted"
                  }`}
                >
                  {e.occasion[occ]}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-muted">{L.builderSeasonsLabel}</span>
          <div className="flex flex-wrap gap-1.5">
            {SEASONS.map((s) => {
              const on = seasons.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    const next = on ? seasons.filter((x) => x !== s) : [...seasons, s];
                    if (next.length > 0) setSeasons(SEASONS.filter((x) => next.includes(x)));
                  }}
                  className={`min-h-9 rounded-full border px-3 text-xs font-medium ${
                    on ? "border-foreground bg-foreground text-background" : "border-border bg-surface text-muted"
                  }`}
                >
                  {e.season[s]}
                </button>
              );
            })}
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">{L.builderMemoLabel}</span>
          <textarea
            rows={2}
            maxLength={500}
            value={memo}
            onChange={(ev) => setMemo(ev.target.value)}
            placeholder={L.builderMemoPlaceholder}
            className={`${inputCls} resize-none text-sm`}
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-300">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={saving || deleting}
            onClick={onCancel}
            className="min-h-12 rounded-xl border border-border bg-surface text-sm font-semibold active:opacity-80 disabled:opacity-40"
          >
            {L.builderCancel}
          </button>
          <button
            type="submit"
            disabled={!valid || saving || deleting}
            className="min-h-12 rounded-xl bg-foreground text-sm font-semibold text-background active:opacity-90 disabled:opacity-40"
          >
            {saving ? t.common.saving : initialOutfit ? L.builderSaveChanges : L.builderSave}
          </button>
        </div>
      </form>

      {/* Two-step delete for existing saved looks */}
      {initialOutfit && (
        <div className="border-t border-border pt-4">
          {deleteArmed ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteArmed(false)}
                className="min-h-11 rounded-xl border border-border bg-surface text-sm font-semibold"
              >
                {t.garment.keep}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="min-h-11 rounded-xl bg-red-700 text-sm font-semibold text-white disabled:opacity-50"
              >
                {deleting ? t.garment.deleting : t.garment.deleteForGood}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => setDeleteArmed(true)}
              className="min-h-11 w-full rounded-xl border border-border text-sm font-medium text-red-700 dark:text-red-300"
            >
              {L.builderDelete}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
