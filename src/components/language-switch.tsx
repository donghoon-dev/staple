"use client";

import { useState } from "react";
import { LOCALE_COOKIE, LOCALES, type Locale } from "@/i18n";
import { useLocale } from "@/i18n/client";

/** Language names are shown in their own language so either one can be found. */
const NAMES: Record<Locale, string> = { ko: "한국어", en: "English" };
const ONE_YEAR_S = 60 * 60 * 24 * 365;

function writeLocaleCookie(next: Locale) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${LOCALE_COOKIE}=${next}; Path=/; Max-Age=${ONE_YEAR_S}; SameSite=Lax${secure}`;
}

/** Profile & sign-in language switch (ADR 0012). Writes the locale cookie and reloads cleanly without Server Action races. */
export function LanguageSwitch() {
  const current = useLocale();
  const [switching, setSwitching] = useState(false);

  function switchLocale(next: Locale) {
    if (next === current || switching) return;
    setSwitching(true);
    writeLocaleCookie(next);
    window.location.reload();
  }

  return (
    <div className="inline-flex rounded-full border border-border bg-surface p-0.5" aria-busy={switching}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === current}
          disabled={switching}
          onClick={() => switchLocale(l)}
          className={`min-h-10 rounded-full px-3.5 text-xs font-medium transition-colors ${
            l === current ? "bg-foreground text-background" : "text-muted"
          }`}
        >
          {NAMES[l]}
        </button>
      ))}
    </div>
  );
}
