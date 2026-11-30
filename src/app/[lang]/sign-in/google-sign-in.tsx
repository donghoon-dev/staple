"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { safeNext } from "@/lib/safe-next";
import { useT } from "@/i18n/client";

function clearLocalCaches() {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k?.startsWith("staple:")) keys.push(k);
    }
    for (const k of keys) window.localStorage.removeItem(k);
  } catch {
    // Ignore private-mode storage errors.
  }
}

export function GoogleSignIn() {
  const t = useT();
  const params = useSearchParams();
  const deleted = params.get("deleted") === "1";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get("error") ? t.signIn.callbackError : null,
  );

  useEffect(() => {
    if (deleted) clearLocalCaches();
  }, [deleted]);

  async function signIn() {
    setPending(true);
    setError(null);
    const next = safeNext(params.get("next"));
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (error) {
      setError(error.message);
      setPending(false);
    }
  }

  return (
    <>
      {deleted && (
        <p
          role="status"
          className="mb-4 rounded-xl bg-emerald-600/10 px-3.5 py-3 text-sm text-emerald-800 dark:text-emerald-300"
        >
          {t.signIn.accountDeleted}
        </p>
      )}
      <button
        type="button"
        onClick={signIn}
        disabled={pending}
        className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-foreground text-sm font-semibold text-background disabled:opacity-60"
      >
        <GoogleMark />
        {pending ? t.signIn.opening : t.signIn.continue}
      </button>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
          {error}
        </p>
      )}
    </>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12Z" />
    </svg>
  );
}
