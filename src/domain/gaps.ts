/**
 * Pure gap-scoring & duplicate rules from docs/product/essentials-matrix.md §4.
 */
import {
  DUPLICATE_EXEMPT_SLOT_IDS,
  getSlotsFor,
  type EssentialSlot,
  type EssentialSlotId,
  type Gender,
  type Season,
} from "@/data/essentials-matrix";
import type { Garment } from "@/domain/schemas";

type GarmentLike = Pick<Garment, "essentialSlotId" | "archivedAt" | "colors">;

/** Northern-hemisphere meteorological seasons. */
export function seasonForDate(date: Date): Season {
  const m = date.getMonth(); // 0 = Jan
  if (m >= 2 && m <= 4) return "spring";
  if (m >= 5 && m <= 7) return "summer";
  if (m >= 8 && m <= 10) return "fall";
  return "winter";
}

export interface SlotStatus {
  slot: EssentialSlot;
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
}

function activeGarments<T extends GarmentLike>(garments: readonly T[]): T[] {
  return garments.filter((g) => g.archivedAt === null);
}

export function buildGapReport(
  gender: Gender,
  garments: readonly GarmentLike[],
  season: Season,
): GapReport {
  const counts = new Map<string, number>();
  for (const g of activeGarments(garments)) {
    if (g.essentialSlotId) counts.set(g.essentialSlotId, (counts.get(g.essentialSlotId) ?? 0) + 1);
  }

  const tier1: SlotStatus[] = getSlotsFor(gender, 1).map((slot) => ({
    slot,
    ownedCount: counts.get(slot.id) ?? 0,
    inSeason: (slot.seasons as readonly Season[]).includes(season),
  }));

  const rank = (s: SlotStatus) => (s.ownedCount > 0 ? 2 : s.inSeason ? 0 : 1);
  tier1.sort((a, b) => rank(a) - rank(b)); // stable: preserves matrix order within groups

  const inSeason = tier1.filter((s) => s.inSeason);
  return {
    gender,
    season,
    tier1,
    tier1Filled: tier1.filter((s) => s.ownedCount > 0).length,
    tier1Total: tier1.length,
    inSeasonFilled: inSeason.filter((s) => s.ownedCount > 0).length,
    inSeasonTotal: inSeason.length,
  };
}

/**
 * Duplicate Warning (§4.2): user already owns 2+ active garments in the same slot
 * and the same primary color family. Base tees are exempt.
 */
export function isDuplicateRisk(
  candidate: { essentialSlotId: EssentialSlotId | null; colors: { primary: string } },
  garments: readonly GarmentLike[],
): boolean {
  const slotId = candidate.essentialSlotId;
  if (!slotId || DUPLICATE_EXEMPT_SLOT_IDS.includes(slotId)) return false;
  const color = normalizeColor(candidate.colors.primary);
  const matches = activeGarments(garments).filter(
    (g) => g.essentialSlotId === slotId && normalizeColor(g.colors.primary) === color,
  );
  return matches.length >= 2;
}

function normalizeColor(c: string): string {
  return c.trim().toLowerCase().replace(/\s+/g, " ").replace("gray", "grey");
}
