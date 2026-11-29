import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { getT } from "@/i18n/server";
import { listDrafts, listGarments, signImageUrls } from "@/server/data";
import { ClosetGrid } from "./closet-grid";
import { DraftsRow } from "./drafts-row";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).closet.title };
}

export default async function ClosetPage() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t.closet.eyebrow} title={t.closet.title} description={t.closet.description} />
      <Suspense fallback={<GridSkeleton />}>
        <Closet />
      </Suspense>
    </>
  );
}

async function Closet() {
  const [garments, drafts] = await Promise.all([listGarments(), listDrafts()]);
  const urls = await signImageUrls([...drafts.map((d) => d.imagePath), ...garments.map((g) => g.imagePath)]);
  return (
    <>
      <DraftsRow drafts={drafts} urls={urls} />
      {garments.length === 0 ? (
        drafts.length === 0 ? (
          <EmptyCloset />
        ) : null
      ) : (
        <ClosetGrid
          items={garments.map((g) => ({
            id: g.id,
            title: g.title,
            categoryMajor: g.categoryMajor,
            slot: g.essentialSlotId,
            imageUrl: urls[g.imagePath] ?? null,
          }))}
        />
      )}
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

async function EmptyCloset() {
  const t = await getT();
  return (
    <section className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
      <p className="text-base font-medium">{t.closet.emptyTitle}</p>
      <p className="mt-1.5 max-w-xs text-sm text-muted">
        {t.closet.emptyBody}
      </p>
      <Link
        href="/add"
        className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-accent px-6 text-sm font-semibold text-accent-foreground"
      >
        {t.closet.addFirst}
      </Link>
    </section>
  );
}
