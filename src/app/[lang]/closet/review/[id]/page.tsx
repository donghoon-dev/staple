import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { getT } from "@/i18n/server";
import { getDraft, getProfile, signImageUrls } from "@/server/data";
import { ReviewDraft } from "./review-draft";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).review.metaTitle };
}

export default async function ReviewPage({ params }: PageProps<"/[lang]/closet/review/[id]">) {
  const t = await getT();
  return (
    <>
      <BackLink href="/closet" label={t.closet.title} />
      <Suspense fallback={<div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface" />}>
        <Review params={params} />
      </Suspense>
    </>
  );
}

async function Review({ params }: { params: PageProps<"/[lang]/closet/review/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [draft, profile] = await Promise.all([getDraft(id), getProfile()]);
  if (!draft || !profile) notFound();
  const urls = await signImageUrls([draft.imagePath]);

  return (
    <ReviewDraft
      key={draft.id}
      id={draft.id}
      status={draft.status}
      label={draft.label}
      provider={draft.provider}
      error={draft.error}
      memo={draft.memo ?? ""}
      gender={profile.gender}
      overlay={profile.matrixOverlay}
      imageUrl={urls[draft.imagePath] ?? null}
    />
  );
}
