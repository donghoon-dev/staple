import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GoogleSignIn } from "./google-sign-in";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="flex min-h-[70dvh] flex-col justify-center">
      <p className="mb-1 text-xs font-medium uppercase tracking-[0.14em] text-muted">Staple</p>
      <h1 className="text-3xl font-semibold tracking-tight">Fundamentals first.</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Label your clothes from a photo, see which timeless staples you&apos;re missing, and check purchases
        against what you already own.
      </p>

      <div className="mt-8">
        <Suspense fallback={<div className="h-12 rounded-xl bg-surface" />}>
          <GoogleSignIn />
        </Suspense>
      </div>

      <p className="mt-6 text-xs leading-relaxed text-muted">
        By continuing you agree to how Staple handles your data in the{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </div>
  );
}
