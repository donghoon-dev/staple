import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ProfileRequired } from "@/components/profile-required";
import { getT } from "@/i18n/server";
import { getProfile } from "@/server/data";
import { AddPhotos } from "./add-photos";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).add.metaTitle };
}

export default async function AddPage() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t.add.eyebrow} title={t.add.title} description={t.add.description} />
      <Suspense fallback={<div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface" />}>
        <AddSection />
      </Suspense>
    </>
  );
}

async function AddSection() {
  const [profile, t] = await Promise.all([getProfile(), getT()]);
  if (!profile) {
    return <ProfileRequired next="/add" reason={t.add.profileReason} />;
  }
  return <AddPhotos />;
}
