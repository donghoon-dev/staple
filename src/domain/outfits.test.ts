import { describe, expect, it } from "vitest";
import type { Garment, Profile } from "./schemas";
import {
  arrangeOutfitSlots,
  canSuggestOutfits,
  outfitSuggestionStateKey,
  pickNextOutfit,
  planOutfitCleanupForDeletedGarment,
  type OutfitBoardGarment,
} from "./outfits";

const USER = "11111111-1111-4111-8111-111111111111";

function boardItem(id: string, categoryMajor: OutfitBoardGarment["categoryMajor"]): OutfitBoardGarment {
  return { id, title: id, categoryMajor, imageUrl: `https://example.com/${id}.jpg` };
}

function makeGarment(id: string, categoryMajor: Garment["categoryMajor"]): Garment {
  return {
    id,
    userId: USER,
    imagePath: `${USER}/${id}.jpg`,
    title: id,
    categoryMajor,
    categoryMinor: categoryMajor,
    essentialSlotId: null,
    colors: { primary: "navy", secondary: [], tone: "dark_neutral" },
    material: "cotton",
    weightLevel: categoryMajor === "footwear" || categoryMajor === "accessories" ? null : "mid",
    seasons: ["spring", "fall"],
    fit: categoryMajor === "footwear" || categoryMajor === "accessories" ? null : "regular",
    role: "staple",
    memo: null,
    price: null,
    purchasedOn: null,
    archivedAt: null,
    createdAt: "2026-11-30T00:00:00Z",
  };
}

describe("arrangeOutfitSlots", () => {
  it("uses centered single column when only tops, bottoms, and footwear are present", () => {
    const arranged = arrangeOutfitSlots([
      boardItem("s1", "footwear"),
      boardItem("b1", "bottoms"),
      boardItem("t1", "tops"),
    ]);
    expect(arranged.hasSideColumn).toBe(false);
    expect(arranged.tops.map((g) => g.id)).toEqual(["t1"]);
    expect(arranged.bottoms.map((g) => g.id)).toEqual(["b1"]);
    expect(arranged.footwear.map((g) => g.id)).toEqual(["s1"]);
  });

  it("enables side column when outerwear or accessories are included", () => {
    const arranged = arrangeOutfitSlots([
      boardItem("t1", "tops"),
      boardItem("b1", "bottoms"),
      boardItem("o1", "outerwear"),
      boardItem("a1", "accessories"),
    ]);
    expect(arranged.hasSideColumn).toBe(true);
    expect(arranged.outerwear.map((g) => g.id)).toEqual(["o1"]);
    expect(arranged.accessories.map((g) => g.id)).toEqual(["a1"]);
  });
});

describe("canSuggestOutfits", () => {
  it("requires at least two active garments across two categories", () => {
    expect(canSuggestOutfits([makeGarment("1", "tops")])).toBe(false);
    expect(canSuggestOutfits([makeGarment("1", "tops"), makeGarment("2", "tops")])).toBe(false);
    expect(canSuggestOutfits([makeGarment("1", "tops"), makeGarment("2", "bottoms")])).toBe(true);
  });
});

describe("pickNextOutfit", () => {
  it("avoids repeating the last picked outfit when multiple options exist", () => {
    const pool = [{ id: "a" }, { id: "b" }];
    expect(pickNextOutfit(pool, "a", () => 0)).toEqual({ id: "b" });
    expect(pickNextOutfit(pool, "b", () => 0)).toEqual({ id: "a" });
    expect(pickNextOutfit([{ id: "only" }], "only", () => 0)).toEqual({ id: "only" });
    expect(pickNextOutfit([], null)).toBeNull();
  });
});

describe("outfitSuggestionStateKey", () => {
  const profile: Pick<Profile, "gender" | "heightCm" | "weightKg" | "lifestyle" | "bodyTraits" | "avoidNotes"> = {
    gender: "male",
    heightCm: 178,
    weightKg: 72,
    lifestyle: "smart_casual",
    bodyTraits: {},
    avoidNotes: "",
  };

  it("changes deterministically when season, occasion, anchor, or garments change", () => {
    const garments = [
      makeGarment("11111111-1111-4111-8111-111111111111", "tops"),
      makeGarment("22222222-2222-4222-8222-222222222222", "bottoms"),
    ];
    const base = outfitSuggestionStateKey({
      profile,
      garments,
      season: "fall",
      occasion: "work",
      anchorGarmentId: null,
      locale: "ko",
    });
    const same = outfitSuggestionStateKey({
      profile,
      garments: [...garments].reverse(),
      season: "fall",
      occasion: "work",
      anchorGarmentId: null,
      locale: "ko",
    });
    const diffOcc = outfitSuggestionStateKey({
      profile,
      garments,
      season: "fall",
      occasion: "weekend",
      anchorGarmentId: null,
      locale: "ko",
    });
    const withAnchor = outfitSuggestionStateKey({
      profile,
      garments,
      season: "fall",
      occasion: "work",
      anchorGarmentId: garments[0].id,
      locale: "ko",
    });

    expect(base).toBe(same);
    expect(base).not.toBe(diffOcc);
    expect(base).not.toBe(withAnchor);
  });
});

describe("planOutfitCleanupForDeletedGarment", () => {
  it("deletes outfits that become empty and strips deleted ID from remaining outfits", () => {
    const plan = planOutfitCleanupForDeletedGarment(
      [
        { id: "o-solo", garmentIds: ["g1"] },
        { id: "o-shared", garmentIds: ["g1", "g2", "g3"] },
        { id: "o-untouched", garmentIds: ["g2", "g3"] },
      ],
      "g1",
    );

    expect(plan.toDelete).toEqual(["o-solo"]);
    expect(plan.toUpdate).toEqual([{ id: "o-shared", garmentIds: ["g2", "g3"] }]);
  });
});
