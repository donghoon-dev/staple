"use client";

import Link from "next/link";
import { useState } from "react";
import { SEASONS, type Season } from "@/data/essentials-matrix";
import { filterClosetItems, type FilterableClosetItem } from "@/domain/closet";
import { CategoryMajorSchema, type CategoryMajor } from "@/domain/schemas";
import { useT } from "@/i18n/client";

export interface ClosetGridItem extends FilterableClosetItem {
  imageUrl: string | null;
}

const FILTERS: (CategoryMajor | "all")[] = ["all", ...CategoryMajorSchema.options];

export function ClosetGrid({ items }: { items: ClosetGridItem[] }) {
  const t = useT();
  const [filter, setFilter] = useState<CategoryMajor | "all">("all");
  const [season, setSeason] = useState<Season | "all">("all");
  const [query, setQuery] = useState("");

  const counts = new Map<string, number>();
  for (const i of items) counts.set(i.categoryMajor, (counts.get(i.categoryMajor) ?? 0) + 1);
  const visibleFilters = FILTERS.filter((f) => f === "all" || counts.has(f));

  const shown = filterClosetItems(items, { category: filter, season, query });
  const hasActiveFilter = filter !== "all" || season !== "all" || query.trim().length > 0;

  return (
    <div className="space-y-3">
      {(items.length >= 4 || query.length > 0) && (
        <div className="relative">
          <input
            type="search"
            value={query}
            onChange={(ev) => setQuery(ev.target.value)}
            placeholder={t.closet.searchPlaceholder}
            className="w-full rounded-xl border border-border bg-surface py-2.5 pr-9 pl-3.5 text-sm focus:border-foreground focus:outline-none"
          />
          {query.length > 0 && (
            <button
              type="button"
              aria-label={t.closet.clearSearch}
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-xs text-muted active:text-foreground"
            >
              ✕
            </button>
          )}
        </div>
      )}

      <div className="space-y-2">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-0.5">
          {visibleFilters.map((f) => {
            const on = f === filter;
            const n = f === "all" ? items.length : counts.get(f);
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f)}
                className={`min-h-9 shrink-0 rounded-full border px-3.5 text-sm whitespace-nowrap ${
                  on ? "border-foreground bg-foreground text-background" : "border-border text-muted"
                }`}
              >
                {f === "all" ? t.closet.all : t.enums.category[f]}{" "}
                <span className="tabular-nums opacity-60">{n}</span>
              </button>
            );
          })}
        </div>

        <div className="no-scrollbar -mx-5 flex items-center gap-1 overflow-x-auto px-5">
          <button
            type="button"
            aria-pressed={season === "all"}
            onClick={() => setSeason("all")}
            className={`min-h-8 shrink-0 rounded-full px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
              season === "all" ? "bg-foreground text-background" : "text-muted active:text-foreground"
            }`}
          >
            {t.closet.allSeasons}
          </button>
          {SEASONS.map((s) => {
            const on = season === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => setSeason(s)}
                className={`min-h-8 shrink-0 rounded-full px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  on ? "bg-foreground text-background" : "text-muted active:text-foreground"
                }`}
              >
                {t.enums.season[s]}
              </button>
            );
          })}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-4 py-8 text-center">
          <p className="text-sm text-muted">{t.closet.emptyFilter}</p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setFilter("all");
                setSeason("all");
                setQuery("");
              }}
              className="mt-3 min-h-9 rounded-xl border border-border bg-background px-3.5 text-xs font-semibold active:opacity-80"
            >
              {t.closet.resetFilters}
            </button>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 pt-1">
          {shown.map((g) => (
            <li key={g.id}>
              <Link href={`/closet/${g.id}`} className="block active:opacity-80">
                <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-surface">
                  {g.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
                    <img src={g.imageUrl} alt={g.title} loading="lazy" className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-xs text-muted">
                      {t.common.noPhoto}
                    </div>
                  )}
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug">{g.title}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                  <span>{t.enums.category[g.categoryMajor]}</span>
                  {g.slot && <span className="font-mono text-[10px] opacity-80">· {g.slot}</span>}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
