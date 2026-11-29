import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { CURRENT_VERSION } from "@/data/changelog";
import { requireUser } from "@/server/auth";
import { getProfile } from "@/server/data";
import { signOutAction } from "./actions";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage({ searchParams }: PageProps<"/profile">) {
  return (
    <>
      <PageHeader
        eyebrow="Body & lifestyle"
        title="Profile"
        description="The what stays timeless; the how (fit & fabric weight) adapts to you."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}>
        <ProfileSection searchParams={searchParams} />
      </Suspense>

      <h2 className="mt-8 mb-2 text-sm font-medium text-muted">About</h2>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        <AboutLink href="/changelog" label="What's new" value={`v${CURRENT_VERSION}`} />
        <AboutLink href="/privacy" label="Privacy policy" />
      </ul>
    </>
  );
}

async function ProfileSection({ searchParams }: { searchParams: PageProps<"/profile">["searchParams"] }) {
  const [user, profile, sp] = await Promise.all([requireUser(), getProfile(), searchParams]);
  const next = typeof sp.next === "string" ? sp.next : undefined;

  return (
    <>
      {!profile && (
        <p className="mb-4 rounded-xl bg-accent/10 px-3.5 py-3 text-sm">
          Set up your profile first. Staple uses it to pick your essentials matrix and tailor fit and fabric advice.
        </p>
      )}
      <ProfileForm profile={profile} next={next} />

      <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
        <span className="min-w-0 truncate text-sm text-muted">{user.email ?? "Signed in"}</span>
        <form action={signOutAction}>
          <button type="submit" className="min-h-10 shrink-0 rounded-full border border-border px-4 text-sm font-medium">
            Sign out
          </button>
        </form>
      </div>
    </>
  );
}

function AboutLink({ href, label, value }: { href: string; label: string; value?: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 active:bg-background">
        <span className="text-sm font-medium">{label}</span>
        <span className="flex items-center gap-2 text-sm text-muted">
          {value}
          <span aria-hidden>›</span>
        </span>
      </Link>
    </li>
  );
}
