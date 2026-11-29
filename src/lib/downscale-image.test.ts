import { describe, expect, it } from "vitest";
import { clampCropRect } from "./downscale-image";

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
