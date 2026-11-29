/**
 * Pure gap-scoring, recommendation ranking & duplicate rules from
 * docs/product/essentials-matrix.md §4 and ADR 0014.
 */
import {
  DUPLICATE_EXEMPT_SLOT_IDS,
  SEASONS,
  type Gender,
  type Season,
  type SlotCategory,
} from "@/data/essentials-matrix";
import {
  normalizeMatrixOverlay,
  resolveEffectiveMatrix,
  type EffectiveSlot,
} from "@/domain/matrix";
import type { Garment, Lifestyle, MatrixOverlay, Profile, SlotId } from "@/domain/schemas";
import type { Locale } from "@/i18n/locales";

type GarmentLike = Pick<Garment, "essentialSlotId" | "archivedAt" | "colors">;
type RankableGarment = Pick<
  Garment,
  "essentialSlotId" | "archivedAt" | "categoryMajor" | "seasons"
>;

/** Northern-hemisphere meteorological seasons. */
export function seasonForDate(date: Date): Season {
  const m = date.getMonth(); // 0 = Jan
  if (m >= 2 && m <= 4) return "spring";
  if (m >= 5 && m <= 7) return "summer";
  if (m >= 8 && m <= 10) return "fall";
  return "winter";
}

function nextSeason(season: Season): Season {
  const idx = SEASONS.indexOf(season);
  return SEASONS[(idx + 1) % SEASONS.length];
}

export interface SlotStatus {
  slot: EffectiveSlot;
  ownedCount: number;
  inSeason: boolean;
}

export interface GapReport {
  gender: Gender;
  season: Season;
  /** Tier 1 slots, ordered: missing in-season → missing off-season → owned. */
  tier1: SlotStatus[];
  tier1Filled: number;
  tier1Total: number;
  inSeasonFilled: number;
  inSeasonTotal: number;
  /** Tier 2 slots, ordered: missing in-season → missing off-season → owned. */
  tier2: SlotStatus[];
  tier2Filled: number;
  tier2Total: number;
}

function activeGarments<T extends { archivedAt: string | null }>(garments: readonly T[]): T[] {
  return garments.filter((g) => g.archivedAt === null);
}

function buildTierStatuses(
  gender: Gender,
  tier: 1 | 2,
  counts: ReadonlyMap<string, number>,
  season: Season,
  overlay?: MatrixOverlay | null,
): SlotStatus[] {
  const list: SlotStatus[] = resolveEffectiveMatrix(gender, overlay, tier).map((slot) => ({
    slot,
    ownedCount: counts.get(slot.id) ?? 0,
    inSeason: (slot.seasons as readonly Season[]).includes(season),
  }));
  const rank = (s: SlotStatus) => (s.ownedCount > 0 ? 2 : s.inSeason ? 0 : 1);
  list.sort((a, b) => rank(a) - rank(b)); // stable: preserves matrix order within groups
  return list;
}

export function buildGapReport(
  gender: Gender,
  garments: readonly GarmentLike[],
  season: Season,
  overlay?: MatrixOverlay | null,
): GapReport {
  const counts = new Map<string, number>();
  for (const g of activeGarments(garments)) {
    if (g.essentialSlotId) counts.set(g.essentialSlotId, (counts.get(g.essentialSlotId) ?? 0) + 1);
  }

  const tier1 = buildTierStatuses(gender, 1, counts, season, overlay);
  const tier2 = buildTierStatuses(gender, 2, counts, season, overlay);

  const inSeason = tier1.filter((s) => s.inSeason);
  return {
    gender,
    season,
    tier1,
    tier1Filled: tier1.filter((s) => s.ownedCount > 0).length,
    tier1Total: tier1.length,
    inSeasonFilled: inSeason.filter((s) => s.ownedCount > 0).length,
    inSeasonTotal: inSeason.length,
    tier2,
    tier2Filled: tier2.filter((s) => s.ownedCount > 0).length,
    tier2Total: tier2.length,
  };
}

// ───────────── Personalized Recommendation Ranking (ADR 0014) ─────────────

export type RecommendationReasonTag =
  | "in_season"
  | "tier1_foundation"
  | "tier2_expansion"
  | "category_gap"
  | "lifestyle_match"
  | "versatile_pairings";

export interface RankedCandidate {
  slot: EffectiveSlot;
  score: number;
  inSeason: boolean;
  reasons: RecommendationReasonTag[];
  /** Number of active garments in complementary categories with overlapping season. */
  compatibleOwnedCount: number;
}

const COMPLEMENTARY_CATEGORIES: Record<SlotCategory, readonly Garment["categoryMajor"][]> = {
  outerwear: ["tops", "bottoms", "skirts_dresses"],
  tops: ["bottoms", "skirts_dresses", "outerwear"],
  bottoms: ["tops", "outerwear", "footwear"],
  skirts_dresses: ["tops", "outerwear", "footwear"],
  footwear: ["bottoms", "skirts_dresses", "outerwear"],
};

const LIFESTYLE_AFFINITY: Record<Lifestyle, ReadonlySet<string>> = {
  business_formal: new Set<string>([
    "M-OUT-01", "M-OUT-03", "M-OUT-06", "M-TOP-03", "M-TOP-04", "M-BOT-04", "M-SHO-02",
    "W-OUT-01", "W-OUT-02", "W-OUT-03", "W-OUT-06", "W-TOP-03", "W-TOP-05", "W-BOT-03", "W-DRS-01", "W-DRS-02", "W-SHO-01", "W-SHO-02",
  ]),
  business_casual: new Set<string>([
    "M-OUT-01", "M-OUT-03", "M-OUT-05", "M-TOP-03", "M-TOP-04", "M-BOT-01", "M-BOT-03", "M-BOT-04", "M-SHO-02",
    "W-OUT-01", "W-OUT-02", "W-OUT-03", "W-OUT-05", "W-TOP-03", "W-TOP-04", "W-TOP-05", "W-BOT-02", "W-BOT-03", "W-BOT-04", "W-DRS-01", "W-SHO-01",
  ]),
  smart_casual: new Set<string>([
    "M-OUT-01", "M-OUT-02", "M-OUT-03", "M-TOP-01", "M-TOP-03", "M-TOP-04", "M-BOT-01", "M-BOT-03", "M-BOT-04", "M-SHO-01",
    "W-OUT-01", "W-OUT-02", "W-OUT-03", "W-OUT-05", "W-TOP-01", "W-TOP-03", "W-TOP-04", "W-BOT-01", "W-BOT-02", "W-BOT-03", "W-BOT-04", "W-SHO-01",
  ]),
  relaxed_casual: new Set<string>([
    "M-OUT-02", "M-OUT-04", "M-OUT-05", "M-TOP-01", "M-TOP-02", "M-TOP-05", "M-BOT-02", "M-BOT-03", "M-BOT-05", "M-SHO-01",
    "W-OUT-04", "W-OUT-05", "W-TOP-01", "W-TOP-02", "W-TOP-04", "W-TOP-08", "W-BOT-01", "W-BOT-04", "W-BOT-05", "W-SHO-01",
  ]),
};

/**
 * Deterministically rank missing essentials slots by tier, season relevance,
 * category balance, user lifestyle, and complementary closet pairings.
 * Caps single-category saturation so top recommendations stay balanced across categories.
 */
export function rankRecommendationCandidates(input: {
  gender: Gender;
  lifestyle: Lifestyle;
  garments: readonly RankableGarment[];
  season: Season;
  overlay?: MatrixOverlay | null;
  limit?: number;
}): RankedCandidate[] {
  const { gender, lifestyle, garments, season, overlay, limit = 4 } = input;
  const active = activeGarments(garments);
  const ownedSlots = new Set<string>();
  const categoryCounts = new Map<string, number>();

  for (const g of active) {
    if (g.essentialSlotId) ownedSlots.add(g.essentialSlotId);
    categoryCounts.set(g.categoryMajor, (categoryCounts.get(g.categoryMajor) ?? 0) + 1);
  }

  const maxCategoryCount = Math.max(0, ...categoryCounts.values());
  const upcoming = nextSeason(season);
  const affinity = LIFESTYLE_AFFINITY[lifestyle];

  const scored: RankedCandidate[] = [];
  for (const slot of resolveEffectiveMatrix(gender, overlay)) {
    if (ownedSlots.has(slot.id)) continue;

    const reasons: RecommendationReasonTag[] = [];
    let score = 0;

    if (slot.tier === 1) {
      score += 40;
      reasons.push("tier1_foundation");
    } else {
      score += 10;
      reasons.push("tier2_expansion");
    }

    const inSeason = (slot.seasons as readonly Season[]).includes(season);
    if (inSeason) {
      score += 30;
      reasons.push("in_season");
    } else if ((slot.seasons as readonly Season[]).includes(upcoming)) {
      score += 8;
    }

    const catCount = categoryCounts.get(slot.category) ?? 0;
    if (catCount === 0) {
      score += 18;
      reasons.push("category_gap");
    } else if (active.length >= 3 && catCount === 1 && maxCategoryCount >= 3) {
      score += 8;
      reasons.push("category_gap");
    }

    if (affinity.has(slot.id)) {
      score += 10;
      reasons.push("lifestyle_match");
    }

    const complements = COMPLEMENTARY_CATEGORIES[slot.category];
    const compatibleOwnedCount = active.filter(
      (g) =>
        complements.includes(g.categoryMajor) &&
        g.seasons.some((s) => (slot.seasons as readonly Season[]).includes(s)),
    ).length;

    if (compatibleOwnedCount > 0) {
      score += Math.min(compatibleOwnedCount, 6) * 2;
      if (compatibleOwnedCount >= 2) reasons.push("versatile_pairings");
    }

    scored.push({ slot, score, inSeason, reasons, compatibleOwnedCount });
  }

  // Stable sort: higher score first, then preserve matrix order on ties.
  scored.sort((a, b) => b.score - a.score);

  if (scored.length <= limit) return scored;

  // Gentle category diversity: allow at most 2 items from the same category in the first pass,
  // then backfill from remaining candidates if needed.
  const picked: RankedCandidate[] = [];
  const pickedCats = new Map<SlotCategory, number>();
  const deferred: RankedCandidate[] = [];

  for (const cand of scored) {
    const c = pickedCats.get(cand.slot.category) ?? 0;
    if (c < 2) {
      picked.push(cand);
      pickedCats.set(cand.slot.category, c + 1);
      if (picked.length === limit) break;
    } else {
      deferred.push(cand);
    }
  }
  for (const cand of deferred) {
    if (picked.length >= limit) break;
    picked.push(cand);
  }
  return picked;
}

/** Deterministic state fingerprint for caching AI recommendations per profile + overlay + closet + season + locale. */
export function recommendationStateKey(input: {
  profile: Pick<Profile, "gender" | "heightCm" | "weightKg" | "bodyTraits" | "lifestyle" | "avoidNotes"> & {
    matrixOverlay?: MatrixOverlay | null;
  };
  garments: readonly Pick<
    Garment,
    | "id"
    | "title"
    | "categoryMajor"
    | "essentialSlotId"
    | "colors"
    | "material"
    | "weightLevel"
    | "seasons"
    | "fit"
    | "role"
    | "archivedAt"
  >[];
  season: Season;
  locale: Locale;
}): string {
  const active = activeGarments(input.garments)
    .map((g) => ({
      id: g.id,
      t: g.title,
      c: g.categoryMajor,
      s: g.essentialSlotId,
      col: [g.colors.primary, ...g.colors.secondary].join(","),
      m: g.material,
      w: g.weightLevel,
      se: [...g.seasons].sort().join(","),
      f: g.fit,
      r: g.role,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const overlay = normalizeMatrixOverlay(input.profile.matrixOverlay);
  const payload = JSON.stringify({
    v: 2,
    season: input.season,
    locale: input.locale,
    p: {
      g: input.profile.gender,
      h: input.profile.heightCm,
      w: input.profile.weightKg,
      l: input.profile.lifestyle,
      bt: input.profile.bodyTraits,
      av: input.profile.avoidNotes.trim(),
      mo: {
        h: [...overlay.hide].sort(),
        p: [...overlay.promote].sort(),
        c: [...overlay.custom].sort((a, b) => a.id.localeCompare(b.id)),
      },
    },
    closet: active,
  });

  // Two independent 32-bit FNV-1a hashes (fast, runtime-agnostic across browser & Node).
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

/**
 * Duplicate Warning (§4.2): user already owns 2+ active garments in the same slot
 * and the same primary color family. Base tees are exempt.
 */
export function isDuplicateRisk(
  candidate: { essentialSlotId: SlotId | null; colors: { primary: string } },
  garments: readonly GarmentLike[],
): boolean {
  const slotId = candidate.essentialSlotId;
  if (!slotId || (DUPLICATE_EXEMPT_SLOT_IDS as readonly string[]).includes(slotId)) return false;
  const color = normalizeColor(candidate.colors.primary);
  const matches = activeGarments(garments).filter(
    (g) => g.essentialSlotId === slotId && normalizeColor(g.colors.primary) === color,
  );
  return matches.length >= 2;
}

function normalizeColor(c: string): string {
  return c.trim().toLowerCase().replace(/\s+/g, " ").replace("gray", "grey");
}
