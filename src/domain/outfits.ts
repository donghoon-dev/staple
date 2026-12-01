/**
 * Pure domain helpers for saved outfits & AI look suggestions (v0.9.0, ADR 0016):
 * - Vertical flat-lay board arrangement (`arrangeOutfitSlots`)
 * - Minimum closet readiness check (`canSuggestOutfits`)
 * - Deterministic client/server cache key (`outfitSuggestionStateKey`)
 * - Non-repeating quick-pick selector (`pickNextOutfit`)
 */
import type { Season } from "@/data/essentials-matrix";
import type { CategoryMajor, Garment, OutfitOccasion, Profile } from "./schemas";

export const OUTFIT_OCCASIONS: readonly OutfitOccasion[] = ["daily", "work", "weekend", "smart"] as const;

export interface OutfitBoardGarment {
  id: string;
  title: string;
  categoryMajor: CategoryMajor;
  imageUrl: string | null;
}

export interface ArrangedOutfitBoard<T extends OutfitBoardGarment = OutfitBoardGarment> {
  outerwear: T[];
  tops: T[];
  bottoms: T[];
  dresses: T[];
  footwear: T[];
  accessories: T[];
  /** True when outerwear or accessories exist, triggering the 2-column flat-lay layout. */
  hasSideColumn: boolean;
}

/**
 * Group an outfit's garments into vertical body-order slots for the flat-lay board:
 * - Main column: tops -> bottoms (or skirts_dresses) -> footwear
 * - Side column (only when non-empty): outerwear + accessories
 */
export function arrangeOutfitSlots<T extends OutfitBoardGarment>(items: readonly T[]): ArrangedOutfitBoard<T> {
  const outerwear: T[] = [];
  const tops: T[] = [];
  const bottoms: T[] = [];
  const dresses: T[] = [];
  const footwear: T[] = [];
  const accessories: T[] = [];

  for (const item of items) {
    switch (item.categoryMajor) {
      case "outerwear":
        outerwear.push(item);
        break;
      case "tops":
        tops.push(item);
        break;
      case "bottoms":
        bottoms.push(item);
        break;
      case "skirts_dresses":
        dresses.push(item);
        break;
      case "footwear":
        footwear.push(item);
        break;
      case "accessories":
        accessories.push(item);
        break;
    }
  }

  return {
    outerwear,
    tops,
    bottoms,
    dresses,
    footwear,
    accessories,
    hasSideColumn: outerwear.length > 0 || accessories.length > 0,
  };
}

/** At least 2 active garments spanning either (top + bottom/skirt_dress) or >=2 distinct categories. */
export function canSuggestOutfits(garments: readonly Pick<Garment, "categoryMajor" | "archivedAt">[]): boolean {
  const active = garments.filter((g) => g.archivedAt === null);
  if (active.length < 2) return false;
  const cats = new Set(active.map((g) => g.categoryMajor));
  return cats.size >= 2;
}

/**
 * Pick the next look from a non-empty pool without immediately repeating `excludeId`
 * (when the pool has >= 2 entries). Pure when `random` is injected for tests.
 */
export function pickNextOutfit<T extends { id: string }>(
  pool: readonly T[],
  excludeId: string | null,
  random: () => number = Math.random,
): T | null {
  if (pool.length === 0) return null;
  if (pool.length === 1) return pool[0];
  const candidates = excludeId ? pool.filter((item) => item.id !== excludeId) : pool;
  const source = candidates.length > 0 ? candidates : pool;
  const idx = Math.min(source.length - 1, Math.max(0, Math.floor(random() * source.length)));
  return source[idx];
}

/** Deterministic fingerprint for caching AI outfit suggestions in localStorage without DB tables. */
export function outfitSuggestionStateKey(params: {
  profile: Pick<Profile, "gender" | "heightCm" | "weightKg" | "lifestyle" | "bodyTraits" | "avoidNotes">;
  garments: readonly Garment[];
  season: Season;
  occasion: OutfitOccasion;
  anchorGarmentId: string | null;
  locale: string;
}): string {
  const activeGarments = params.garments
    .filter((g) => g.archivedAt === null)
    .map(
      (g) =>
        `${g.id}:${g.categoryMajor}:${g.essentialSlotId ?? ""}:${g.colors.primary}:${g.colors.tone}:${g.weightLevel ?? ""}:${g.fit ?? ""}:${g.seasons.join(",")}`,
    )
    .sort();

  const payload = JSON.stringify({
    v: 1,
    locale: params.locale,
    season: params.season,
    occasion: params.occasion,
    anchor: params.anchorGarmentId,
    p: {
      g: params.profile.gender,
      h: params.profile.heightCm,
      w: params.profile.weightKg,
      l: params.profile.lifestyle,
      t: params.profile.bodyTraits,
      a: params.profile.avoidNotes,
    },
    c: activeGarments,
  });

  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `out1-${(hash >>> 0).toString(36)}`;
}

/**
 * Compute how saved outfits should be updated when a garment is permanently deleted:
 * - Outfits that become empty are marked for deletion.
 * - Outfits that still have remaining garments keep the filtered ID list.
 */
export function planOutfitCleanupForDeletedGarment(
  outfits: readonly { id: string; garmentIds: readonly string[] }[],
  deletedGarmentId: string,
): { toDelete: string[]; toUpdate: { id: string; garmentIds: string[] }[] } {
  const toDelete: string[] = [];
  const toUpdate: { id: string; garmentIds: string[] }[] = [];

  for (const outfit of outfits) {
    if (!outfit.garmentIds.includes(deletedGarmentId)) continue;
    const remaining = outfit.garmentIds.filter((gid) => gid !== deletedGarmentId);
    if (remaining.length === 0) toDelete.push(outfit.id);
    else toUpdate.push({ id: outfit.id, garmentIds: remaining });
  }

  return { toDelete, toUpdate };
}
