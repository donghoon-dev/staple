import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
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
      <GapAudit />
    </>
  );
}
