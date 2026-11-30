import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ProfileRequired } from "@/components/profile-required";
import { findEffectiveSlot } from "@/domain/matrix";
import { getT } from "@/i18n/server";
import { getProfile, listGarments, listPurchaseChecks, signImageUrls } from "@/server/data";
import { BuyOrPass } from "./buy-or-pass";
import type { ClosetThumb } from "./check-result";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).check.title };
}

export default async function CheckPage({ searchParams }: PageProps<"/[lang]/check">) {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t.check.eyebrow} title={t.check.title} description={t.check.description} />
      <Suspense fallback={<div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface" />}>
        <CheckSection searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CheckSection({ searchParams }: { searchParams: PageProps<"/[lang]/check">["searchParams"] }) {
  const [profile, garments, checks, sp, t] = await Promise.all([
    getProfile(),
    listGarments(),
    listPurchaseChecks(12),
    searchParams,
    getT(),
  ]);
  if (!profile) {
    return <ProfileRequired next="/check" reason={t.check.profileReason} />;
  }

  // Sign only the check photos and garments referenced by recent check verdicts/pairings
  // (new checks return signed URLs for their referenced garments from analyzePurchaseAction).
  const referencedGarmentIds = new Set<string>();
  for (const c of checks) {
    for (const o of c.analysis.overlaps) referencedGarmentIds.add(o.garmentId);
    for (const p of c.analysis.outfitPairings) {
      for (const gid of p.garmentIds) referencedGarmentIds.add(gid);
    }
  }

  const pathsToSign = [
    ...checks.map((c) => c.imagePath),
    ...garments.filter((g) => referencedGarmentIds.has(g.id)).map((g) => g.imagePath),
  ];
  const urls = await signImageUrls(pathsToSign);

  const closetIndex: Record<string, ClosetThumb> = {};
  const ownedSlotCounts: Record<string, number> = {};
  for (const g of garments) {
    closetIndex[g.id] = { id: g.id, title: g.title, imageUrl: urls[g.imagePath] ?? null };
    if (g.essentialSlotId) {
      ownedSlotCounts[g.essentialSlotId] = (ownedSlotCounts[g.essentialSlotId] ?? 0) + 1;
    }
  }

  const rawNote = typeof sp.note === "string" ? sp.note.trim().slice(0, 500) : "";
  const matchedSlot =
    typeof sp.slot === "string"
      ? findEffectiveSlot(sp.slot, profile.gender, profile.matrixOverlay)
      : null;
  const rawSlot = matchedSlot?.id ?? null;

  return (
    <BuyOrPass
      key={`${rawSlot ?? ""}:${rawNote}`}
      gender={profile.gender}
      overlay={profile.matrixOverlay}
      closetCount={garments.length}
      closetIndex={closetIndex}
      ownedSlotCounts={ownedSlotCounts}
      initialChecks={checks.map((check) => ({ check, imageUrl: urls[check.imagePath] ?? null }))}
      initialNote={rawNote || undefined}
      initialSlotId={rawSlot}
    />
  );
}
