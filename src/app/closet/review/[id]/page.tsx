import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { getDraft, getProfile, signImageUrls } from "@/server/data";
import { ReviewDraft } from "./review-draft";

export const metadata: Metadata = { title: "Review tags" };

export default function ReviewPage({ params }: PageProps<"/closet/review/[id]">) {
  return (
    <>
      <BackLink href="/closet" label="Closet" />
      <Suspense fallback={<div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface" />}>
        <Review params={params} />
      </Suspense>
    </>
  );
}

async function Review({ params }: { params: PageProps<"/closet/review/[id]">["params"] }) {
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
      imageUrl={urls[draft.imagePath] ?? null}
    />
  );
}
