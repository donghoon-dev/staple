import { describe, expect, it } from "vitest";
import { getSlotsFor } from "@/data/essentials-matrix";
import {
  buildGapReport,
  isDuplicateRisk,
  rankRecommendationCandidates,
  recommendationStateKey,
  seasonForDate,
} from "./gaps";
import { GarmentLabelSchema } from "./schemas";

const g = (
  essentialSlotId: string | null,
  primary: string,
  archivedAt: string | null = null,
  extra: Record<string, unknown> = {},
) =>
  ({
    id: `00000000-0000-4000-8000-${String(Math.random()).slice(2, 14).padEnd(12, "0")}`,
    title: `${primary} piece`,
    categoryMajor: "tops",
    essentialSlotId,
    archivedAt,
    colors: { primary, secondary: [], tone: "dark_neutral" },
    material: "cotton",
    weightLevel: "mid",
    seasons: ["spring", "fall", "winter"],
    fit: "regular",
    role: "staple",
    ...extra,
  }) as never;

describe("seasonForDate", () => {
  it("maps months to northern-hemisphere seasons", () => {
    expect(seasonForDate(new Date(2026, 10, 29))).toBe("fall");
    expect(seasonForDate(new Date(2026, 0, 5))).toBe("winter");
    expect(seasonForDate(new Date(2026, 3, 1))).toBe("spring");
    expect(seasonForDate(new Date(2026, 6, 1))).toBe("summer");
  });
});

describe("buildGapReport", () => {
  it("orders missing in-season slots first and owned slots last", () => {
    const report = buildGapReport("male", [g("M-OUT-01", "navy"), g("M-TOP-01", "white")], "winter");
    expect(report.tier1Total).toBe(14);
    expect(report.tier1Filled).toBe(2);
    const ranks = report.tier1.map((s) => (s.ownedCount > 0 ? 2 : s.inSeason ? 0 : 1));
    expect([...ranks].sort()).toEqual(ranks);
    expect(report.tier1.at(-1)?.ownedCount).toBeGreaterThan(0);
  });

  it("ignores archived garments", () => {
    const report = buildGapReport("female", [g("W-OUT-03", "camel", "2026-01-01T00:00:00Z")], "winter");
    expect(report.tier1Filled).toBe(0);
    expect(report.tier2Total).toBe(9);
  });

  it("applies personal matrix overlay (hide, promote, custom slots)", () => {
    const overlay = {
      hide: ["M-OUT-01" as const],
      promote: ["M-OUT-05" as const],
      custom: [
        {
          id: "U-k3m9p2",
          tier: 1 as const,
          category: "outerwear" as const,
          item: "Zip Hoodie",
          colors: ["charcoal"],
          fabric: "French terry",
          seasons: ["winter" as const],
          tip: "",
        },
      ],
    };
    const report = buildGapReport("male", [g("U-k3m9p2", "charcoal")], "winter", overlay);
    expect(report.tier1Total).toBe(15);
    expect(report.tier1Filled).toBe(1);
    expect(report.tier2Total).toBe(7);
    expect(report.tier1.some((s) => s.slot.id === "M-OUT-01")).toBe(false);
    expect(report.tier1.some((s) => s.slot.id === "M-OUT-05" && s.slot.promoted)).toBe(true);
  });
});

describe("rankRecommendationCandidates", () => {
  it("prioritizes missing bottoms when closet is tops-heavy", () => {
    const topsOnly = [
      g("M-TOP-01", "white", null, { categoryMajor: "tops" }),
      g("M-TOP-02", "charcoal", null, { categoryMajor: "tops" }),
      g("M-TOP-03", "light blue", null, { categoryMajor: "tops" }),
      g("M-TOP-04", "navy", null, { categoryMajor: "tops" }),
      g("M-TOP-05", "grey", null, { categoryMajor: "tops" }),
    ];
    const ranked = rankRecommendationCandidates({
      gender: "male",
      lifestyle: "smart_casual",
      garments: topsOnly,
      season: "winter",
      limit: 4,
    });
    expect(ranked).toHaveLength(4);
    expect(ranked.some((c) => c.slot.category === "bottoms")).toBe(true);
    expect(ranked[0].reasons).toContain("in_season");
    expect(ranked[0].reasons).toContain("category_gap");
    expect(ranked[0].compatibleOwnedCount).toBeGreaterThan(0);
  });

  it("applies lifestyle affinity and caps single-category saturation", () => {
    const formal = rankRecommendationCandidates({
      gender: "male",
      lifestyle: "business_formal",
      garments: [],
      season: "winter",
      limit: 4,
    });
    const catCounts = new Map<string, number>();
    for (const c of formal) catCounts.set(c.slot.category, (catCounts.get(c.slot.category) ?? 0) + 1);
    expect(Math.max(...catCounts.values())).toBeLessThanOrEqual(2);
    expect(formal.some((c) => c.slot.id === "M-BOT-04" || c.slot.id === "M-OUT-03")).toBe(true);
  });

  it("returns empty list when all Tier 1 and Tier 2 slots are owned", () => {
    const allOwned = getSlotsFor("male").map((s) =>
      g(s.id, "navy", null, { categoryMajor: s.category }),
    );
    const ranked = rankRecommendationCandidates({
      gender: "male",
      lifestyle: "smart_casual",
      garments: allOwned,
      season: "winter",
    });
    expect(ranked).toEqual([]);
  });
});

describe("recommendationStateKey", () => {
  const baseProfile = {
    gender: "male" as const,
    heightCm: 178,
    weightKg: 72,
    bodyTraits: {},
    lifestyle: "smart_casual" as const,
    avoidNotes: "",
  };

  it("is deterministic across garment order and changes on state updates", () => {
    const a = g("M-TOP-01", "white", null, { id: "11111111-1111-4111-8111-111111111111" });
    const b = g("M-BOT-04", "black", null, { id: "22222222-2222-4222-8222-222222222222", categoryMajor: "bottoms" });
    const archived = g("M-OUT-03", "navy", "2026-01-01T00:00:00Z", { id: "33333333-3333-4333-8333-333333333333" });

    const k1 = recommendationStateKey({ profile: baseProfile, garments: [a, b], season: "winter", locale: "ko" });
    const k2 = recommendationStateKey({ profile: baseProfile, garments: [b, a, archived], season: "winter", locale: "ko" });
    const kSeason = recommendationStateKey({ profile: baseProfile, garments: [a, b], season: "summer", locale: "ko" });
    const kLocale = recommendationStateKey({ profile: baseProfile, garments: [a, b], season: "winter", locale: "en" });
    const kProfile = recommendationStateKey({
      profile: { ...baseProfile, avoidNotes: "wool" },
      garments: [a, b],
      season: "winter",
      locale: "ko",
    });
    const kOverlay = recommendationStateKey({
      profile: { ...baseProfile, matrixOverlay: { hide: ["M-OUT-01"], promote: [], custom: [] } },
      garments: [a, b],
      season: "winter",
      locale: "ko",
    });

    expect(k1).toBe(k2);
    expect(k1).not.toBe(kSeason);
    expect(k1).not.toBe(kLocale);
    expect(k1).not.toBe(kProfile);
    expect(k1).not.toBe(kOverlay);
  });
});

describe("isDuplicateRisk", () => {
  const closet = [g("M-BOT-03", "beige"), g("M-BOT-03", "Beige "), g("M-BOT-03", "navy")];

  it("flags a 3rd same-slot same-color item", () => {
    expect(isDuplicateRisk({ essentialSlotId: "M-BOT-03", colors: { primary: "beige" } }, closet)).toBe(true);
  });

  it("does not flag a different color", () => {
    expect(isDuplicateRisk({ essentialSlotId: "M-BOT-03", colors: { primary: "navy" } }, closet)).toBe(false);
  });

  it("exempts base tees", () => {
    const tees = [g("M-TOP-01", "white"), g("M-TOP-01", "white")];
    expect(isDuplicateRisk({ essentialSlotId: "M-TOP-01", colors: { primary: "white" } }, tees)).toBe(false);
  });
});

describe("GarmentLabelSchema", () => {
  it("rejects unknown slot IDs", () => {
    const base = {
      title: "Navy melton coat",
      categoryMajor: "outerwear",
      categoryMinor: "balmacaan_coat",
      colors: { primary: "navy", tone: "dark_neutral" },
      material: "wool melton",
      weightLevel: "heavy",
      seasons: ["winter"],
      fit: "regular",
      role: "staple",
    };
    expect(GarmentLabelSchema.safeParse({ ...base, essentialSlotId: "M-OUT-03" }).success).toBe(true);
    expect(GarmentLabelSchema.safeParse({ ...base, essentialSlotId: "U-k3m9p2" }).success).toBe(true);
    expect(GarmentLabelSchema.safeParse({ ...base, essentialSlotId: null }).success).toBe(true);
    expect(GarmentLabelSchema.safeParse({ ...base, essentialSlotId: "M-OUT-99" }).success).toBe(false);
    expect(GarmentLabelSchema.safeParse({ ...base, essentialSlotId: "U-01" }).success).toBe(false);
  });
});
