# 0012. Korean-First UI with an English Switch (Cookie Locale + `[lang]` Root Segment)

- **Date**: 2026-11-29
- **Category**: Engineering & Product
- **Status**: Accepted

## Context

The owner wants to use Staple in Korean now without losing the English UI, and to switch between the two at any time. The app runs Next.js 16 with `cacheComponents`, so whatever carries the locale must work with static shells and `<Suspense>` rules, and `<html lang>` should be correct.

## Options Considered

1. **Locale URL prefix (`/ko/closet`, `/en/closet`)**: the Next.js guide's default. Every link, redirect, PWA `start_url` and OAuth `next` would need the prefix, and the home-screen app would change URLs.
2. **Cookie read inside components**: no route changes, but `cookies()` in the root layout breaks the static shell under Cache Components, and every translated server component would need its own `<Suspense>`.
3. **Cookie + proxy rewrite into an internal `app/[lang]` root segment** (chosen): public URLs stay `/closet` etc. `src/proxy.ts` reads the `staple-locale` cookie (default `ko`) and rewrites `/closet` → `/ko/closet` internally. `[lang]` is a root param, so server components call `lang()` from `next/root-params`, `<html lang>` is right, and pages remain prerenderable per locale (`generateStaticParams` → `ko`, `en`).
4. **An i18n library (next-intl etc.)**: more features than two locales need; adds a dependency tied to Next internals that just changed (proxy, root params).

## Decision

- **Option 3**, with **Korean as the default** for everyone (no `Accept-Language` sniffing; the owner's browser may be English). English is chosen in Profile → Language (also on the sign-in page). The choice is a 1-year cookie, so it also applies when signed out.
- Dictionaries are typed TS modules: `src/i18n/dictionaries/en.ts` is the shape, and `ko.ts` must `satisfies` it (missing keys fail `tsc`). Both are small, so client components import them directly via `useT()`, using a locale passed from the root layout through `I18nProvider`. Server components use `getT()`, which calls `lang()`. Server actions can't read root params, so they read the cookie (`getActionLocale()`).
- **Stored data stays language-neutral where code depends on it**:
  - Enum values (category, fit, tone…) and **colors** (lowercase English, used for duplicate matching) are stored in English and translated only for display (`colorName()`; unknown colors are shown as stored).
  - AI free text that only people read (`title`, `categoryMinor`, `material`) is written in the user's locale at labeling time, since the prompt gets the locale.
  - Draft errors are stored as AI error codes (`upstream`, `invalid_output`…) and translated at display. Older rows holding English text are shown as is.
- **Essentials Matrix**: slot IDs and the English canonical text stay in `essentials-matrix.ts` (mirrors the doc). Korean item, fabric and tip text lives in an overlay `src/data/essentials-matrix.ko.ts`, and a test requires an entry for every slot.
- The privacy policy and release notes get full Korean versions. The Korean privacy page is the same policy, not a different one.

## Consequences

- Every user-facing string goes through a dictionary. New UI text must be added to both `en.ts` and `ko.ts`; `tsc` enforces the keys exist.
- Switching language does a full reload so the client router cache can't show the other language.
- `/ko/...` and `/en/...` are also reachable directly (handy for tests). The proxy never double-prefixes.
- Route handlers (`/auth/callback`) and metadata files (`manifest`, icons) stay outside `[lang]`.
- Garments labeled before this change keep English titles. Users can edit them.
- Geist has no Hangul glyphs, so Korean falls back to the system font (Apple SD Gothic Neo on iOS). Revisit if it looks off.
