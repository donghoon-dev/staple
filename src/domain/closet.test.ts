import { describe, expect, it } from "vitest";
import { filterClosetItems, type FilterableClosetItem } from "./closet";

const ITEMS: FilterableClosetItem[] = [
  {
    id: "1",
    title: "네이비 울 발마칸 코트",
    categoryMajor: "outerwear",
    slot: "M-OUT-01",
    seasons: ["fall", "winter"],
    material: "울 캐시미어 혼방",
    searchColors: ["navy", "네이비"],
    memo: "작년 겨울 아울렛 구매",
  },
  {
    id: "2",
    title: "White Oxford Shirt",
    categoryMajor: "tops",
    slot: "M-TOP-02",
    seasons: ["spring", "fall"],
    material: "cotton oxford",
    searchColors: ["white", "화이트"],
    memo: null,
  },
  {
    id: "3",
    title: "차콜 와이드 슬랙스",
    categoryMajor: "bottoms",
    slot: "M-BOT-02",
    seasons: ["spring", "summer", "fall"],
    material: "트로피컬 울",
    searchColors: ["charcoal", "차콜"],
    memo: "출근용 데일리",
  },
];

describe("filterClosetItems", () => {
  it("filters by category and season together", () => {
    expect(filterClosetItems(ITEMS, { category: "all", season: "winter", query: "" }).map((i) => i.id)).toEqual(["1"]);
    expect(filterClosetItems(ITEMS, { category: "bottoms", season: "summer", query: "" }).map((i) => i.id)).toEqual([
      "3",
    ]);
    expect(filterClosetItems(ITEMS, { category: "tops", season: "winter", query: "" })).toEqual([]);
  });

  it("matches multi-token queries across title, fabric, bilingual colors, slot, and memo", () => {
    expect(filterClosetItems(ITEMS, { category: "all", season: "all", query: "네이비 울" }).map((i) => i.id)).toEqual([
      "1",
    ]);
    expect(filterClosetItems(ITEMS, { category: "all", season: "all", query: "navy 아울렛" }).map((i) => i.id)).toEqual(
      ["1"],
    );
    expect(
      filterClosetItems(ITEMS, { category: "all", season: "all", query: "OXFORD 화이트" }).map((i) => i.id),
    ).toEqual(["2"]);
    expect(filterClosetItems(ITEMS, { category: "all", season: "all", query: "M-BOT-02" }).map((i) => i.id)).toEqual([
      "3",
    ]);
    expect(filterClosetItems(ITEMS, { category: "all", season: "all", query: "가죽" })).toEqual([]);
  });
});
