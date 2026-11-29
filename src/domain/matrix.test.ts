import { describe, expect, it } from "vitest";
import {
  applyMatrixProposal,
  countOverlayChanges,
  effectiveSlotText,
  EMPTY_MATRIX_OVERLAY,
  findEffectiveSlot,
  generateCustomSlotId,
  normalizeMatrixOverlay,
  resolveAllMatrixSlots,
  resolveEffectiveMatrix,
} from "./matrix";
import { CUSTOM_SLOT_ID_RE, type MatrixOverlay, type MatrixProposal } from "./schemas";

describe("generateCustomSlotId", () => {
  it("creates collision-safe U-xxxxxx IDs matching the DB constraint", () => {
    const id = generateCustomSlotId();
    expect(id).toMatch(CUSTOM_SLOT_ID_RE);
    const id2 = generateCustomSlotId([id]);
    expect(id2).toMatch(CUSTOM_SLOT_ID_RE);
    expect(id2).not.toBe(id);
  });
});

describe("normalizeMatrixOverlay & resolveEffectiveMatrix", () => {
  it("deduplicates, lets hide win over promote, and drops Tier 1 promote entries", () => {
    const norm = normalizeMatrixOverlay({
      hide: ["M-OUT-01", "M-OUT-01", "M-OUT-05"],
      promote: ["M-OUT-05", "M-OUT-01", "M-OUT-06", "M-OUT-06"],
      custom: [
        {
          id: "U-k3m9p2",
          tier: 1,
          category: "outerwear",
          item: "  Zip Hoodie ",
          colors: [" Charcoal ", "grey"],
          fabric: "  French terry  ",
          seasons: ["winter", "spring"],
          tip: "  Logo-free ",
        },
        {
          id: "U-k3m9p2",
          tier: 2,
          category: "tops",
          item: "Duplicate ID ignored",
          colors: ["white"],
          fabric: "cotton",
          seasons: ["summer"],
          tip: "",
        },
      ],
    });

    expect(norm.hide).toEqual(["M-OUT-01", "M-OUT-05"]);
    expect(norm.promote).toEqual(["M-OUT-06"]);
    expect(norm.custom).toHaveLength(1);
    expect(norm.custom[0]).toMatchObject({
      id: "U-k3m9p2",
      item: "Zip Hoodie",
      colors: ["charcoal", "grey"],
      fabric: "French terry",
      seasons: ["spring", "winter"],
      tip: "Logo-free",
    });
  });

  it("hides standard slots, promotes Tier 2 to Tier 1, and appends custom slots", () => {
    const overlay: MatrixOverlay = {
      hide: ["M-OUT-01"],
      promote: ["M-OUT-05"],
      custom: [
        {
          id: "U-k3m9p2",
          tier: 1,
          category: "outerwear",
          item: "Zip Hoodie",
          colors: ["charcoal"],
          fabric: "French terry",
          seasons: ["spring", "fall"],
          tip: "",
        },
      ],
    };

    const tier1 = resolveEffectiveMatrix("male", overlay, 1);
    const tier2 = resolveEffectiveMatrix("male", overlay, 2);

    // Default male T1 = 14 -> -1 hidden + 1 promoted + 1 custom = 15
    expect(tier1).toHaveLength(15);
    expect(tier1.some((s) => s.id === "M-OUT-01")).toBe(false);
    expect(tier1.find((s) => s.id === "M-OUT-05")).toMatchObject({ tier: 1, promoted: true });
    expect(tier1.find((s) => s.id === "U-k3m9p2")).toMatchObject({ tier: 1, isCustom: true });
    // Default male T2 = 8 -> -1 promoted = 7
    expect(tier2).toHaveLength(7);

    // Hidden standard slot is still discoverable via findEffectiveSlot and resolveAllMatrixSlots
    const hiddenSlot = findEffectiveSlot("M-OUT-01", "male", overlay);
    expect(hiddenSlot).toMatchObject({ id: "M-OUT-01", hidden: true });
    expect(effectiveSlotText(hiddenSlot!, "ko").item).toContain("블레이저");
    expect(resolveAllMatrixSlots("male", overlay).find((s) => s.id === "M-OUT-01")?.hidden).toBe(true);
    expect(findEffectiveSlot("U-zzzzzz", "male", overlay)).toBeNull();

    const customSlot = findEffectiveSlot("U-k3m9p2", "male", overlay)!;
    expect(effectiveSlotText(customSlot, "ko").item).toBe("Zip Hoodie");
    expect(countOverlayChanges("male", overlay)).toEqual({ hidden: 1, promoted: 1, custom: 1, total: 3 });
  });
});

describe("applyMatrixProposal", () => {
  it("applies only user-selected hide, promote, and custom items with fresh U- IDs", () => {
    const proposal: MatrixProposal = {
      summary: "Relaxed routine adjustments",
      hide: [
        { slotId: "M-OUT-01", reason: "No blazers" },
        { slotId: "M-BOT-04", reason: "No slacks" },
      ],
      promote: [{ slotId: "M-OUT-05", reason: "Daily cardigan" }],
      addCustom: [
        {
          tier: 1,
          category: "outerwear",
          item: "Zip Hoodie",
          colors: ["charcoal"],
          fabric: "French terry",
          seasons: ["spring", "fall", "winter"],
          tip: "Logo-free",
          reason: "Daily casual layer",
        },
        {
          tier: 2,
          category: "bottoms",
          item: "Nylon Track Pants",
          colors: ["black"],
          fabric: "Matte nylon",
          seasons: ["spring", "fall"],
          tip: "",
          reason: "Errands",
        },
      ],
    };

    const next = applyMatrixProposal(EMPTY_MATRIX_OVERLAY, proposal, "male", {
      hideIds: ["M-OUT-01"],
      promoteIds: ["M-OUT-05"],
      customIndexes: [0],
    });

    expect(next.hide).toEqual(["M-OUT-01"]);
    expect(next.promote).toEqual(["M-OUT-05"]);
    expect(next.custom).toHaveLength(1);
    expect(next.custom[0].item).toBe("Zip Hoodie");
    expect(next.custom[0].id).toMatch(CUSTOM_SLOT_ID_RE);
  });
});
