import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { getProfile, listDrafts, listGarments, listOutfits, signImageUrls } from "@/server/data";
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
  const [user, profile, garments, drafts, outfits, sp] = await Promise.all([
    requireUser(),
    getProfile(),
    listGarments(),
    listDrafts(),
    listOutfits(),
    searchParams,
  ]);
  const urls = await signImageUrls([...drafts.map((d) => d.imagePath), ...garments.map((g) => g.imagePath)]);

  const initialTab = sp.tab === "looks" ? "looks" : "pieces";
  const initialOpenAi = sp.ai === "1";
  const initialAnchorId = typeof sp.anchor === "string" ? sp.anchor : null;

  return (
    <>
      <DraftsRow drafts={drafts} urls={urls} />
      <ClosetShell
        key={`${initialTab}:${initialOpenAi ? "1" : "0"}:${initialAnchorId ?? ""}`}
        userId={user.id}
        profile={profile}
        garments={garments}
        gridItems={garments.map((g) => ({
          id: g.id,
          title: g.title,
          categoryMajor: g.categoryMajor,
          slot: g.essentialSlotId,
          imageUrl: urls[g.imagePath] ?? null,
        }))}
        initialOutfits={outfits}
        hasDrafts={drafts.length > 0}
        initialTab={initialTab}
        initialOpenAi={initialOpenAi}
        initialAnchorId={initialAnchorId}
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
