import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";
import { isPublicPath } from "./supabase/proxy";

describe("safeNext", () => {
  it("keeps relative paths", () => expect(safeNext("/gaps?x=1")).toBe("/gaps?x=1"));
  it("rejects absolute and protocol-relative URLs", () => {
    expect(safeNext("https://evil.example")).toBe("/closet");
    expect(safeNext("//evil.example")).toBe("/closet");
    expect(safeNext("/\\evil.example")).toBe("/closet");
    expect(safeNext(null)).toBe("/closet");
  });
});

describe("isPublicPath", () => {
  it("allows sign-in, callback, privacy and changelog only", () => {
    expect(isPublicPath("/sign-in")).toBe(true);
    expect(isPublicPath("/auth/callback")).toBe(true);
    expect(isPublicPath("/privacy")).toBe(true);
    expect(isPublicPath("/changelog")).toBe(true);
    expect(isPublicPath("/closet")).toBe(false);
    expect(isPublicPath("/privacy-x")).toBe(false);
    expect(isPublicPath("/add")).toBe(false);
  });
});
