import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ProfileRequired } from "@/components/profile-required";
import { getT } from "@/i18n/server";
import { getProfile, listGarments, listPurchaseChecks, signImageUrls } from "@/server/data";
import { BuyOrPass } from "./buy-or-pass";
import type { ClosetThumb } from "./check-result";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).check.title };
}

export default async function CheckPage() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t.check.eyebrow} title={t.check.title} description={t.check.description} />
      <Suspense fallback={<div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface" />}>
        <CheckSection />
      </Suspense>
    </>
  );
}

async function CheckSection() {
  const [profile, garments, checks, t] = await Promise.all([
    getProfile(),
    listGarments(),
    listPurchaseChecks(12),
    getT(),
  ]);
  if (!profile) {
    return <ProfileRequired next="/check" reason={t.check.profileReason} />;
  }

  const urls = await signImageUrls([
    ...garments.map((g) => g.imagePath),
    ...checks.map((c) => c.imagePath),
  ]);

  const closetIndex: Record<string, ClosetThumb> = {};
  const ownedSlotCounts: Record<string, number> = {};
  for (const g of garments) {
    closetIndex[g.id] = { id: g.id, title: g.title, imageUrl: urls[g.imagePath] ?? null };
    if (g.essentialSlotId) {
      ownedSlotCounts[g.essentialSlotId] = (ownedSlotCounts[g.essentialSlotId] ?? 0) + 1;
    }
  }

  return (
    <BuyOrPass
      gender={profile.gender}
      closetCount={garments.length}
      closetIndex={closetIndex}
      ownedSlotCounts={ownedSlotCounts}
      initialChecks={checks.map((check) => ({ check, imageUrl: urls[check.imagePath] ?? null }))}
    />
  );
}
