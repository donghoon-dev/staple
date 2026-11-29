import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ProfileRequired } from "@/components/profile-required";
import { getProfile } from "@/server/data";
import { AddPhotos } from "./add-photos";

export const metadata: Metadata = { title: "Add Garment" };

export default function AddPage() {
  return (
    <>
      <PageHeader
        eyebrow="Closet ingestion"
        title="Add a garment"
        description="Snap or pick as many photos as you like. Staple labels them in the background; you only fix tags that look off."
      />
      <Suspense fallback={<div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface" />}>
        <AddSection />
      </Suspense>
    </>
  );
}

async function AddSection() {
  const profile = await getProfile();
  if (!profile) {
    return <ProfileRequired next="/add" reason="Labels map to your Men's or Women's essentials matrix." />;
  }
  return <AddPhotos />;
}
