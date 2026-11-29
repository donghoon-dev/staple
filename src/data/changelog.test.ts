import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CURRENT_VERSION, RELEASES } from "./changelog";

const read = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");

describe("changelog", () => {
  it("matches package.json version", () => {
    const pkg = JSON.parse(read("package.json")) as { version: string };
    expect(CURRENT_VERSION).toBe(pkg.version);
  });

  it("has valid, unique entries that appear in CHANGELOG.md", () => {
    const markdown = read("CHANGELOG.md");
    const seen = new Set<string>();
    for (const r of RELEASES) {
      expect(r.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(r.title.trim()).not.toBe("");
      expect(r.items.length).toBeGreaterThan(0);
      expect(seen.has(r.version)).toBe(false);
      seen.add(r.version);
      expect(markdown).toContain(`## v${r.version} (${r.date})`);
      for (const item of r.items) expect(markdown).toContain(item);
      expect(r.ko.title.trim()).not.toBe("");
      expect(r.ko.items).toHaveLength(r.items.length);
    }
  });
});
