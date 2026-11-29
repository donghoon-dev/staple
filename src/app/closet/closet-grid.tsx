"use client";

import Link from "next/link";
import { useState } from "react";
import type { CategoryMajor } from "@/domain/schemas";

export interface ClosetGridItem {
  id: string;
  title: string;
  categoryMajor: CategoryMajor;
  slot: string | null;
  imageUrl: string | null;
}

const FILTERS: { value: CategoryMajor | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "outerwear", label: "Outerwear" },
  { value: "tops", label: "Tops" },
  { value: "bottoms", label: "Bottoms" },
  { value: "skirts_dresses", label: "Skirts & dresses" },
  { value: "footwear", label: "Footwear" },
  { value: "accessories", label: "Accessories" },
];

export function ClosetGrid({ items }: { items: ClosetGridItem[] }) {
  const [filter, setFilter] = useState<CategoryMajor | "all">("all");
  const counts = new Map<string, number>();
  for (const i of items) counts.set(i.categoryMajor, (counts.get(i.categoryMajor) ?? 0) + 1);
  const visibleFilters = FILTERS.filter((f) => f.value === "all" || counts.has(f.value));
  const shown = filter === "all" ? items : items.filter((i) => i.categoryMajor === filter);

  return (
    <>
      <div className="no-scrollbar -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {visibleFilters.map((f) => {
          const on = f.value === filter;
          const n = f.value === "all" ? items.length : counts.get(f.value);
          return (
            <button
              key={f.value}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(f.value)}
              className={`min-h-9 shrink-0 rounded-full border px-3.5 text-sm whitespace-nowrap ${
                on ? "border-foreground bg-foreground text-background" : "border-border text-muted"
              }`}
            >
              {f.label} <span className="tabular-nums opacity-60">{n}</span>
            </button>
          );
        })}
      </div>

      <ul className="grid grid-cols-2 gap-3">
        {shown.map((g) => (
          <li key={g.id}>
            <Link href={`/closet/${g.id}`} className="block active:opacity-80">
              <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-surface">
                {g.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
                  <img src={g.imageUrl} alt={g.title} loading="lazy" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center text-xs text-muted">No photo</div>
                )}
              </div>
              <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug">{g.title}</p>
              {g.slot && <p className="font-mono text-[10px] text-muted">{g.slot}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
