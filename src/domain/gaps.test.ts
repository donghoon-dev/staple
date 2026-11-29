import { describe, expect, it } from "vitest";
import { buildGapReport, isDuplicateRisk, seasonForDate } from "./gaps";
import { GarmentLabelSchema } from "./schemas";

const g = (essentialSlotId: string | null, primary: string, archivedAt: string | null = null) =>
  ({ essentialSlotId, archivedAt, colors: { primary, secondary: [], tone: "dark_neutral" } }) as never;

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
    expect(GarmentLabelSchema.safeParse({ ...base, essentialSlotId: null }).success).toBe(true);
    expect(GarmentLabelSchema.safeParse({ ...base, essentialSlotId: "M-OUT-99" }).success).toBe(false);
  });
});
