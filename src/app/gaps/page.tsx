import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ProfileRequired } from "@/components/profile-required";
import { getProfile, listGarments } from "@/server/data";
import { GapAudit } from "./gap-audit";

export const metadata: Metadata = { title: "Gap & Guide" };

export default function GapsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Fundamentals first"
        title="Gap & Guide"
        description="Your Tier 1 staples, with in-season gaps prioritized."
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <Gaps />
      </Suspense>
    </>
  );
}

async function Gaps() {
  const [profile, garments] = await Promise.all([getProfile(), listGarments()]);
  if (!profile) {
    return <ProfileRequired next="/gaps" reason="Gaps are measured against your Men's or Women's essentials matrix." />;
  }
  return <GapAudit gender={profile.gender} garments={garments} />;
}
