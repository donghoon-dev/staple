import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { listDrafts, listGarments, signImageUrls } from "@/server/data";
import { ClosetGrid } from "./closet-grid";
import { DraftsRow } from "./drafts-row";

export const metadata: Metadata = { title: "Closet" };

export default function ClosetPage() {
  return (
    <>
      <PageHeader
        eyebrow="Your wardrobe"
        title="Closet"
        description="Everything you own, labeled and mapped to timeless staple slots."
      />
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

function EmptyCloset() {
  return (
    <section className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
      <p className="text-base font-medium">Your closet is empty</p>
      <p className="mt-1.5 max-w-xs text-sm text-muted">
        Snap your first garment. Staple will label category, color, fabric, fit, and its staple slot for you.
      </p>
      <Link
        href="/add"
        className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-accent px-6 text-sm font-semibold text-accent-foreground"
      >
        Add first garment
      </Link>
    </section>
  );
}
