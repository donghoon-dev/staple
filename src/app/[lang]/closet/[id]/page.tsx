import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { getT } from "@/i18n/server";
import { getGarment, getProfile, listOutfitsForGarment, signImageUrls } from "@/server/data";
import { GarmentDetailClient } from "./garment-detail-client";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).garment.metaTitle };
}

export default async function GarmentPage({ params }: PageProps<"/[lang]/closet/[id]">) {
  const t = await getT();
  return (
    <>
      <BackLink href="/closet" label={t.closet.title} />
      <Suspense fallback={<div className="aspect-[3/4] animate-pulse rounded-2xl bg-surface" />}>
        <GarmentDetail params={params} />
      </Suspense>
    </>
  );
}

async function GarmentDetail({ params }: { params: PageProps<"/[lang]/closet/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [garment, profile, includedOutfits] = await Promise.all([
    getGarment(id),
    getProfile(),
    listOutfitsForGarment(id),
  ]);
  if (!garment) notFound();
  const urls = await signImageUrls([garment.imagePath]);
  const gender = profile?.gender ?? (garment.essentialSlotId?.startsWith("W-") ? "female" : "male");

  return (
    <GarmentDetailClient
      initialGarment={garment}
      imageUrl={urls[garment.imagePath] ?? null}
      gender={gender}
      overlay={profile?.matrixOverlay}
      includedOutfits={includedOutfits}
    />
  );
}
