/**
 * Pure filtering helpers for the Closet pieces grid (category, season, and free-text search).
 */
import type { Season } from "@/data/essentials-matrix";
import type { CategoryMajor } from "./schemas";

export interface FilterableClosetItem {
  id: string;
  title: string;
  categoryMajor: CategoryMajor;
  slot: string | null;
  seasons: readonly Season[];
  material: string;
  /** Raw and localized color tokens for bilingual search. */
  searchColors: readonly string[];
  memo: string | null;
}

export function filterClosetItems<T extends FilterableClosetItem>(
  items: readonly T[],
  filters: {
    category: CategoryMajor | "all";
    season: Season | "all";
    query: string;
  },
): T[] {
  const tokens = filters.query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return items.filter((item) => {
    if (filters.category !== "all" && item.categoryMajor !== filters.category) return false;
    if (filters.season !== "all" && !item.seasons.includes(filters.season)) return false;
    if (tokens.length === 0) return true;

    const haystack = [
      item.title,
      item.material,
      item.slot ?? "",
      item.memo ?? "",
      ...item.searchColors,
    ]
      .join(" ")
      .toLowerCase();

    return tokens.every((tok) => haystack.includes(tok));
  });
}
