import { describe, expect, it } from "vitest";
import {
  collectStoragePaths,
  removeStoragePaths,
  type StorageListEntry,
  type StorageListFn,
  type StorageRemoveFn,
} from "./storage-cleanup";

describe("storage cleanup helpers", () => {
  it("walks nested user folders, ignores placeholders, and paginates", async () => {
    const page1: StorageListEntry[] = Array.from({ length: 100 }, (_, i) => ({
      name: `g-${i}.jpg`,
      id: `id-${i}`,
    }));
    const page2: StorageListEntry[] = [
      { name: "checks", id: null },
      { name: ".emptyFolderPlaceholder", id: "ph" },
      { name: "last.jpg", id: "id-last" },
    ];
    const checksEntries: StorageListEntry[] = [
      { name: "c1.jpg", id: "cid-1" },
      { name: "c2.jpg", id: "cid-2" },
    ];

    const list: StorageListFn = async (prefix, { offset }) => {
      if (prefix === "user-1") {
        return { data: offset === 0 ? page1 : page2, error: null };
      }
      if (prefix === "user-1/checks") {
        return { data: offset === 0 ? checksEntries : [], error: null };
      }
      return { data: [], error: null };
    };

    const paths = await collectStoragePaths(list, "user-1");
    expect(paths).toHaveLength(103);
    expect(paths[0]).toBe("user-1/g-0.jpg");
    expect(paths).toContain("user-1/checks/c1.jpg");
    expect(paths).toContain("user-1/checks/c2.jpg");
    expect(paths).toContain("user-1/last.jpg");
    expect(paths.some((p) => p.includes(".emptyFolderPlaceholder"))).toBe(false);
  });

  it("deduplicates and removes paths in chunks of 100", async () => {
    const batches: string[][] = [];
    const remove: StorageRemoveFn = async (paths) => {
      batches.push(paths);
      return { error: null };
    };

    const raw = [
      ...Array.from({ length: 125 }, (_, i) => `user-1/${i}.jpg`),
      "user-1/0.jpg",
      "  ",
      "",
    ];

    const count = await removeStoragePaths(remove, raw);
    expect(count).toBe(125);
    expect(batches).toHaveLength(2);
    expect(batches[0]).toHaveLength(100);
    expect(batches[1]).toHaveLength(25);
  });

  it("propagates list and remove errors", async () => {
    const failingList: StorageListFn = async () => ({ data: null, error: { message: "denied" } });
    await expect(collectStoragePaths(failingList, "user-1")).rejects.toThrow("denied");

    const failingRemove: StorageRemoveFn = async () => ({ error: { message: "bucket error" } });
    await expect(removeStoragePaths(failingRemove, ["user-1/a.jpg"])).rejects.toThrow("bucket error");
  });
});
