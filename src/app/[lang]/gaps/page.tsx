import type { Metadata } from "next";
import { Suspense } from "react";
import type { ClosetThumb } from "@/app/[lang]/check/check-result";
import { PageHeader } from "@/components/page-header";
import { ProfileRequired } from "@/components/profile-required";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { getProfile, listGarments, signImageUrls } from "@/server/data";
import { GapAudit } from "./gap-audit";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).gaps.title };
}

export default async function GapsPage() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t.gaps.eyebrow} title={t.gaps.title} description={t.gaps.description} />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <Gaps />
      </Suspense>
    </>
  );
}

async function Gaps() {
  const [user, profile, garments, t] = await Promise.all([
    requireUser(),
    getProfile(),
    listGarments(),
    getT(),
  ]);
  if (!profile) {
    return <ProfileRequired next="/gaps" reason={t.gaps.profileReason} />;
  }

  const urls = await signImageUrls(garments.map((g) => g.imagePath));
  const closetIndex: Record<string, ClosetThumb> = {};
  for (const g of garments) {
    closetIndex[g.id] = { id: g.id, title: g.title, imageUrl: urls[g.imagePath] ?? null };
  }

  return <GapAudit userId={user.id} profile={profile} garments={garments} closetIndex={closetIndex} />;
}
