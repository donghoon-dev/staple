/**
 * Compact closet/profile serializers for prompts (ADR 0004: full snapshot, no RAG).
 * Strips URLs, image paths, timestamps and user IDs to keep tokens lean; archived garments
 * are excluded. Output is deterministic (stable key order) so prompts are cache-friendly.
 */
import { categoryHasFitAndWeight, type Garment, type Profile } from "@/domain/schemas";

const MEMO_MAX = 140;

export interface ClosetSnapshotItem {
  id: string;
  title: string;
  cat: string; // `${categoryMajor}/${categoryMinor}`
  slot: string | null;
  color: string; // primary[+secondary] · tone
  material: string;
  weight?: NonNullable<Garment["weightLevel"]>;
  seasons: Garment["seasons"];
  fit?: NonNullable<Garment["fit"]>;
  role: Garment["role"];
  price?: string;
  memo?: string;
}

export type ClosetSnapshot = ClosetSnapshotItem[];

export interface ProfileSnapshot {
  gender: Profile["gender"];
  heightCm: number;
  weightKg: number;
  bodyTraits: Profile["bodyTraits"];
  lifestyle: Profile["lifestyle"];
  avoid?: string;
}

export function toClosetSnapshot(garments: readonly Garment[]): ClosetSnapshot {
  return garments
    .filter((g) => g.archivedAt === null)
    .map((g) => {
      const colors = [g.colors.primary, ...g.colors.secondary].join("+");
      const item: ClosetSnapshotItem = {
        id: g.id,
        title: g.title,
        cat: `${g.categoryMajor}/${g.categoryMinor}`,
        slot: g.essentialSlotId,
        color: `${colors} · ${g.colors.tone}`,
        material: g.material,
        seasons: g.seasons,
        role: g.role,
      };
      if (categoryHasFitAndWeight(g.categoryMajor)) {
        if (g.weightLevel) item.weight = g.weightLevel;
        if (g.fit) item.fit = g.fit;
      }
      const price = g.price?.trim();
      if (price) item.price = price;
      const memo = g.memo?.trim();
      if (memo) item.memo = memo.length > MEMO_MAX ? `${memo.slice(0, MEMO_MAX - 1)}…` : memo;
      return item;
    });
}

export function toProfileSnapshot(profile: Profile): ProfileSnapshot {
  const snap: ProfileSnapshot = {
    gender: profile.gender,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    bodyTraits: profile.bodyTraits,
    lifestyle: profile.lifestyle,
  };
  const avoid = profile.avoidNotes.trim();
  if (avoid) snap.avoid = avoid;
  return snap;
}
