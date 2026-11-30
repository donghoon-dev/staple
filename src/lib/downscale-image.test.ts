import { describe, expect, it } from "vitest";
import { clampCropRect, nextQuarterTurn, rotatedDimensions } from "./downscale-image";

describe("clampCropRect", () => {
  it("clamps coordinates and dimensions within 0..1", () => {
    expect(clampCropRect({ x: -0.2, y: 0.9, width: 0.5, height: 0.4 })).toEqual({
      x: 0,
      y: 0.6,
      width: 0.5,
      height: 0.4,
    });
  });

  it("enforces minimum crop size", () => {
    const r = clampCropRect({ x: 0.5, y: 0.5, width: 0.01, height: 0.02 }, 0.12);
    expect(r.width).toBe(0.12);
    expect(r.height).toBe(0.12);
  });
});

describe("rotation helpers", () => {
  it("cycles quarter turns clockwise 0 -> 1 -> 2 -> 3 -> 0", () => {
    expect(nextQuarterTurn(0)).toBe(1);
    expect(nextQuarterTurn(1)).toBe(2);
    expect(nextQuarterTurn(2)).toBe(3);
    expect(nextQuarterTurn(3)).toBe(0);
  });

  it("swaps width and height on 90° and 270° turns only", () => {
    expect(rotatedDimensions(1200, 800, 0)).toEqual({ width: 1200, height: 800 });
    expect(rotatedDimensions(1200, 800, 1)).toEqual({ width: 800, height: 1200 });
    expect(rotatedDimensions(1200, 800, 2)).toEqual({ width: 1200, height: 800 });
    expect(rotatedDimensions(1200, 800, 3)).toEqual({ width: 800, height: 1200 });
  });
});
