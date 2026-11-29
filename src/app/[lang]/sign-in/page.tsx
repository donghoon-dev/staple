import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LanguageSwitch } from "@/components/language-switch";
import { getT } from "@/i18n/server";
import { GoogleSignIn } from "./google-sign-in";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).signIn.metaTitle };
}

export default async function SignInPage() {
  const t = await getT();
  return (
    <div className="flex min-h-[70dvh] flex-col justify-center">
      <div className="mb-10 flex justify-end">
        <LanguageSwitch />
      </div>
      <p className="mb-1 text-xs font-medium uppercase tracking-[0.14em] text-muted">Staple</p>
      <h1 className="text-3xl font-semibold tracking-tight">{t.signIn.headline}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {t.signIn.body}
      </p>

      <div className="mt-8">
        <Suspense fallback={<div className="h-12 rounded-xl bg-surface" />}>
          <GoogleSignIn />
        </Suspense>
      </div>

      <p className="mt-6 text-xs leading-relaxed text-muted">
        {t.signIn.agreeBefore}
        <Link href="/privacy" className="underline underline-offset-4">
          {t.signIn.agreeLink}
        </Link>
        {t.signIn.agreeAfter}
      </p>
    </div>
  );
}
