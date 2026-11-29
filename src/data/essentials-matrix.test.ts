import { describe, expect, it } from "vitest";
import {
  ESSENTIALS_MATRIX,
  ESSENTIAL_SLOT_IDS,
  getSlotsFor,
  isEssentialSlotId,
} from "./essentials-matrix";

describe("essentials matrix", () => {
  it("matches the documented slot counts (docs/product/essentials-matrix.md)", () => {
    expect(getSlotsFor("male", 1)).toHaveLength(14);
    expect(getSlotsFor("male", 2)).toHaveLength(8);
    expect(getSlotsFor("female", 1)).toHaveLength(16);
    expect(getSlotsFor("female", 2)).toHaveLength(9);
    expect(ESSENTIALS_MATRIX).toHaveLength(47);
  });

  it("has unique, well-formed IDs whose prefix matches gender and category", () => {
    expect(new Set(ESSENTIAL_SLOT_IDS).size).toBe(ESSENTIAL_SLOT_IDS.length);
    const catCode = {
      outerwear: "OUT",
      tops: "TOP",
      bottoms: "BOT",
      skirts_dresses: "DRS",
      footwear: "SHO",
    } as const;
    for (const s of ESSENTIALS_MATRIX) {
      expect(s.id).toMatch(/^[MW]-(OUT|TOP|BOT|DRS|SHO)-\d{2}$/);
      expect(s.id.startsWith(s.gender === "male" ? "M-" : "W-")).toBe(true);
      expect(s.id.split("-")[1]).toBe(catCode[s.category]);
      expect(s.seasons.length).toBeGreaterThan(0);
      expect(s.colors.length).toBeGreaterThan(0);
    }
  });

  it("guards slot ID lookups", () => {
    expect(isEssentialSlotId("M-OUT-03")).toBe(true);
    expect(isEssentialSlotId("M-OUT-99")).toBe(false);
  });
});

describe("Korean overlay (ADR 0012)", () => {
  it("translates every slot", async () => {
    const { ESSENTIALS_MATRIX_KO } = await import("./essentials-matrix.ko");
    for (const s of ESSENTIALS_MATRIX) {
      const ko = ESSENTIALS_MATRIX_KO[s.id];
      expect(ko, s.id).toBeDefined();
      expect(ko.item && ko.fabric && ko.tip, s.id).toBeTruthy();
    }
    expect(Object.keys(ESSENTIALS_MATRIX_KO)).toHaveLength(ESSENTIALS_MATRIX.length);
  });
});
