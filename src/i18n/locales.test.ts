import { describe, expect, it } from "vitest";
import { localeRewritePath, stripLocale } from "./locales";

describe("stripLocale", () => {
  it("removes a known locale prefix only", () => {
    expect(stripLocale("/ko/closet")).toBe("/closet");
    expect(stripLocale("/en")).toBe("/");
    expect(stripLocale("/closet")).toBe("/closet");
    expect(stripLocale("/kor/closet")).toBe("/kor/closet");
  });
});

describe("localeRewritePath", () => {
  it("defaults to Korean and honors the cookie", () => {
    expect(localeRewritePath("/closet", undefined)).toBe("/ko/closet");
    expect(localeRewritePath("/closet/review/abc", "en")).toBe("/en/closet/review/abc");
    expect(localeRewritePath("/closet", "fr")).toBe("/ko/closet");
  });

  it("leaves route handlers, internals, files and prefixed paths alone", () => {
    for (const p of ["/", "/auth/callback", "/_next/data", "/__nextjs_original-stack-frame", "/sw.js", "/en/closet", "/ko"]) {
      expect(localeRewritePath(p, "en")).toBeNull();
    }
  });
});
