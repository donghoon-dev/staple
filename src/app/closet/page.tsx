import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { listGarments, signImageUrls } from "@/server/data";
import { ClosetGrid } from "./closet-grid";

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
  const garments = await listGarments();
  if (garments.length === 0) return <EmptyCloset />;
  const urls = await signImageUrls(garments.map((g) => g.imagePath));
  return (
    <ClosetGrid
      items={garments.map((g) => ({
        id: g.id,
        title: g.title,
        categoryMajor: g.categoryMajor,
        slot: g.essentialSlotId,
        imageUrl: urls[g.imagePath] ?? null,
      }))}
    />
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
