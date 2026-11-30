import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LanguageSwitch } from "@/components/language-switch";
import { PageHeader } from "@/components/page-header";
import { getT } from "@/i18n/server";
import { CURRENT_VERSION } from "@/data/changelog";
import { requireUser } from "@/server/auth";
import { getProfile } from "@/server/data";
import { signOutAction } from "./actions";
import { DeleteAccount } from "./delete-account";
import { ProfileForm } from "./profile-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).profile.title };
}

export default async function ProfilePage({ searchParams }: PageProps<"/[lang]/profile">) {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t.profile.eyebrow} title={t.profile.title} description={t.profile.description} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}>
        <ProfileSection searchParams={searchParams} />
      </Suspense>

      <h2 className="mt-8 mb-2 text-sm font-medium text-muted">{t.profile.about}</h2>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        <li className="flex min-h-14 items-center justify-between gap-4 px-4 py-3">
          <span className="text-sm font-medium">{t.profile.language}</span>
          <LanguageSwitch />
        </li>
        <AboutLink href="/changelog" label={t.profile.whatsNew} value={`v${CURRENT_VERSION}`} />
        <AboutLink href="/privacy" label={t.profile.privacy} />
      </ul>

      <DeleteAccount />
    </>
  );
}

async function ProfileSection({ searchParams }: { searchParams: PageProps<"/[lang]/profile">["searchParams"] }) {
  const [user, profile, sp, t] = await Promise.all([requireUser(), getProfile(), searchParams, getT()]);
  const next = typeof sp.next === "string" ? sp.next : undefined;

  return (
    <>
      {!profile && (
        <p className="mb-4 rounded-xl bg-accent/10 px-3.5 py-3 text-sm">
          {t.profile.setupFirst}
        </p>
      )}
      <ProfileForm profile={profile} next={next} />

      <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
        <span className="min-w-0 truncate text-sm text-muted">{user.email ?? t.profile.signedIn}</span>
        <form action={signOutAction}>
          <button type="submit" className="min-h-10 shrink-0 rounded-full border border-border px-4 text-sm font-medium">
            {t.profile.signOut}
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
