import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { colorName } from "@/data/essentials-matrix.ko";
import { getLocale, getT } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import {
  getProfile,
  listArchivedGarments,
  listDrafts,
  listGarments,
  listOutfits,
  signImageUrls,
} from "@/server/data";
import { ClosetShell } from "./closet-shell";
import { DraftsRow } from "./drafts-row";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).closet.title };
}

export default async function ClosetPage({ searchParams }: PageProps<"/[lang]/closet">) {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t.closet.eyebrow} title={t.closet.title} description={t.closet.description} />
      <Suspense fallback={<GridSkeleton />}>
        <Closet searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Closet({ searchParams }: { searchParams: PageProps<"/[lang]/closet">["searchParams"] }) {
  const [user, locale, profile, garments, archivedGarments, drafts, outfits, sp] = await Promise.all([
    requireUser(),
    getLocale(),
    getProfile(),
    listGarments(),
    listArchivedGarments(),
    listDrafts(),
    listOutfits(),
    searchParams,
  ]);
  const urls = await signImageUrls([
    ...drafts.map((d) => d.imagePath),
    ...garments.map((g) => g.imagePath),
    ...archivedGarments.map((g) => g.imagePath),
  ]);

  const toGridItem = (g: (typeof garments)[number]) => {
    const rawColors = [g.colors.primary, ...g.colors.secondary];
    const searchColors = [...new Set([...rawColors, ...rawColors.map((c) => colorName(c, locale))])];
    return {
      id: g.id,
      title: g.title,
      categoryMajor: g.categoryMajor,
      slot: g.essentialSlotId,
      imageUrl: urls[g.imagePath] ?? null,
      seasons: g.seasons,
      material: g.material,
      searchColors,
      memo: g.memo,
    };
  };

  const initialTab = sp.tab === "looks" ? "looks" : "pieces";
  const initialOpenAi = sp.ai === "1";
  const initialAnchorId = typeof sp.anchor === "string" ? sp.anchor : null;
  const initialEditOutfitId = typeof sp.edit === "string" ? sp.edit : null;

  return (
    <>
      <DraftsRow drafts={drafts} urls={urls} />
      <ClosetShell
        key={`${initialTab}:${initialOpenAi ? "1" : "0"}:${initialAnchorId ?? ""}:${initialEditOutfitId ?? ""}`}
        userId={user.id}
        profile={profile}
        garments={garments}
        gridItems={garments.map(toGridItem)}
        archivedItems={archivedGarments.map(toGridItem)}
        initialOutfits={outfits}
        hasDrafts={drafts.length > 0}
        initialTab={initialTab}
        initialOpenAi={initialOpenAi}
        initialAnchorId={initialAnchorId}
        initialEditOutfitId={initialEditOutfitId}
      />
    </>
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-surface" />
      ))}
    </div>
  );
}
