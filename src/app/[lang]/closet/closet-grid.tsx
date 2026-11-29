"use client";

import Link from "next/link";
import { useState } from "react";
import { CategoryMajorSchema, type CategoryMajor } from "@/domain/schemas";
import { useT } from "@/i18n/client";

export interface ClosetGridItem {
  id: string;
  title: string;
  categoryMajor: CategoryMajor;
  slot: string | null;
  imageUrl: string | null;
}

const FILTERS: (CategoryMajor | "all")[] = ["all", ...CategoryMajorSchema.options];

export function ClosetGrid({ items }: { items: ClosetGridItem[] }) {
  const t = useT();
  const [filter, setFilter] = useState<CategoryMajor | "all">("all");
  const counts = new Map<string, number>();
  for (const i of items) counts.set(i.categoryMajor, (counts.get(i.categoryMajor) ?? 0) + 1);
  const visibleFilters = FILTERS.filter((f) => f === "all" || counts.has(f));
  const shown = filter === "all" ? items : items.filter((i) => i.categoryMajor === filter);

  return (
    <>
      <div className="no-scrollbar -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 pb-1">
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
              {f === "all" ? t.closet.all : t.enums.category[f]} <span className="tabular-nums opacity-60">{n}</span>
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
                  <div className="flex size-full items-center justify-center text-xs text-muted">{t.common.noPhoto}</div>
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
    </>
  );
}
