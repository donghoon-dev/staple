import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ProfileRequired } from "@/components/profile-required";
import { getT } from "@/i18n/server";
import { getProfile, listGarments } from "@/server/data";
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
  const [profile, garments, t] = await Promise.all([getProfile(), listGarments(), getT()]);
  if (!profile) {
    return <ProfileRequired next="/gaps" reason={t.gaps.profileReason} />;
  }
  return <GapAudit gender={profile.gender} garments={garments} />;
}
