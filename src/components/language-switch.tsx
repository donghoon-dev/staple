"use client";

import { useTransition } from "react";
import { LOCALES, type Locale } from "@/i18n";
import { setLocaleAction } from "@/i18n/actions";
import { useLocale } from "@/i18n/client";

/** Language names are shown in their own language so either one can be found. */
const NAMES: Record<Locale, string> = { ko: "한국어", en: "English" };

/** Profile → Language (ADR 0012). Full reload so no cached page keeps the old language. */
export function LanguageSwitch() {
  const current = useLocale();
  const [pending, start] = useTransition();
  return (
    <div className="inline-flex rounded-full border border-border bg-surface p-0.5" aria-busy={pending}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === current}
          disabled={pending}
          onClick={() => {
            if (l === current) return;
            start(async () => {
              await setLocaleAction(l);
              window.location.reload();
            });
          }}
          className={`min-h-9 rounded-full px-3.5 text-xs font-medium transition-colors ${
            l === current ? "bg-foreground text-background" : "text-muted"
          }`}
        >
          {NAMES[l]}
        </button>
      ))}
    </div>
  );
}
