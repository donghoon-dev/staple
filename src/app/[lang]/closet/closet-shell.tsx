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
  initialOutfits,
  hasDrafts,
  initialTab = "pieces",
  initialOpenAi = false,
  initialAnchorId = null,
}: {
  userId: string;
  profile: Profile | null;
  garments: readonly Garment[];
  gridItems: ClosetGridItem[];
  initialOutfits: Outfit[];
  hasDrafts: boolean;
  initialTab?: ClosetTab;
  initialOpenAi?: boolean;
  initialAnchorId?: string | null;
}) {
  const t = useT();
  const [tab, setTab] = useState<ClosetTab>(initialTab);
  const [outfits, setOutfits] = useState<Outfit[]>(initialOutfits);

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
        gridItems.length === 0 ? (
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
        )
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
        />
      )}
    </div>
  );
}
