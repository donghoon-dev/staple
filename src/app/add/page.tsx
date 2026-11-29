import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ProfileRequired } from "@/components/profile-required";
import { getProfile } from "@/server/data";
import { AddGarmentForm } from "./add-garment-form";

export const metadata: Metadata = { title: "Add Garment" };

export default function AddPage() {
  return (
    <>
      <PageHeader
        eyebrow="Closet ingestion"
        title="Add a garment"
        description="One photo plus an optional note. You'll only tap to fix tags that look off."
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
  return <AddGarmentForm gender={profile.gender} />;
}
