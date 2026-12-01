"use client";

import Link from "next/link";
import { useState } from "react";
import { Segmented } from "@/components/segmented";
import type { OutfitBoardGarment } from "@/domain/outfits";
import type { Garment, Outfit, Profile } from "@/domain/schemas";
import { useT } from "@/i18n/client";
import { ClosetGrid, type ClosetGridItem } from "./closet-grid";
import { LooksView } from "./looks-view";

type ClosetTab = "pieces" | "looks";

export function ClosetShell({
  userId,
  profile,
  garments,
  gridItems,
  archivedItems = [],
  initialOutfits,
  hasDrafts,
  initialTab = "pieces",
  initialOpenAi = false,
  initialAnchorId = null,
  initialEditOutfitId = null,
}: {
  userId: string;
  profile: Profile | null;
  garments: readonly Garment[];
  gridItems: ClosetGridItem[];
  archivedItems?: ClosetGridItem[];
  initialOutfits: Outfit[];
  hasDrafts: boolean;
  initialTab?: ClosetTab;
  initialOpenAi?: boolean;
  initialAnchorId?: string | null;
  initialEditOutfitId?: string | null;
}) {
  const t = useT();
  const [tab, setTab] = useState<ClosetTab>(initialTab);
  const [outfits, setOutfits] = useState<Outfit[]>(initialOutfits);
  const [showArchived, setShowArchived] = useState(false);

  const boardGarments: OutfitBoardGarment[] = gridItems.map((g) => ({
    id: g.id,
    title: g.title,
    categoryMajor: g.categoryMajor,
    imageUrl: g.imageUrl,
  }));

  return (
    <div className="space-y-4">
      {(gridItems.length > 0 || outfits.length > 0 || initialTab === "looks") && (
        <Segmented
          value={tab}
          options={[
            { value: "pieces", label: t.closet.tabPieces(gridItems.length) },
            { value: "looks", label: t.closet.tabLooks(outfits.length) },
          ]}
          onChange={setTab}
        />
      )}

      {tab === "pieces" ? (
        <div className="space-y-6">
          {gridItems.length === 0 ? (
            hasDrafts ? null : (
              <section className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
                <p className="text-base font-medium">{t.closet.emptyTitle}</p>
                <p className="mt-1.5 max-w-xs text-sm text-muted">{t.closet.emptyBody}</p>
                <Link
                  href="/add"
                  className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-accent px-6 text-sm font-semibold text-accent-foreground"
                >
                  {t.closet.addFirst}
                </Link>
              </section>
            )
          ) : (
            <ClosetGrid items={gridItems} />
          )}

          {archivedItems.length > 0 && (
            <section className="space-y-3 border-t border-border pt-4">
              <button
                type="button"
                aria-expanded={showArchived}
                onClick={() => setShowArchived((prev) => !prev)}
                className="flex min-h-11 w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 py-2.5 text-left active:opacity-80"
              >
                <span className="text-xs font-semibold text-muted">
                  {t.closet.archivedTitle(archivedItems.length)}
                </span>
                <span className="text-xs font-medium text-muted">
                  {showArchived ? `${t.closet.archivedHide} ▴` : `${t.closet.archivedShow} ▾`}
                </span>
              </button>

              {showArchived && (
                <div className="space-y-3">
                  <p className="text-xs text-muted">{t.closet.archivedHint}</p>
                  <ul className="grid grid-cols-2 gap-3">
                    {archivedItems.map((g) => (
                      <li key={g.id}>
                        <Link href={`/closet/${g.id}`} className="block opacity-75 active:opacity-60">
                          <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-surface">
                            {g.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                              <img src={g.imageUrl} alt={g.title} loading="lazy" className="size-full object-cover" />
                            ) : (
                              <div className="flex size-full items-center justify-center text-xs text-muted">
                                {t.common.noPhoto}
                              </div>
                            )}
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug">{g.title}</p>
                          <p className="mt-0.5 text-[11px] text-muted">{t.enums.category[g.categoryMajor]}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
        </div>
      ) : (
        <LooksView
          userId={userId}
          profile={profile}
          garments={garments}
          boardGarments={boardGarments}
          outfits={outfits}
          onOutfitsChange={setOutfits}
          initialOpenAi={initialOpenAi}
          initialAnchorId={initialAnchorId}
          initialEditOutfitId={initialEditOutfitId}
        />
      )}
    </div>
  );
}
