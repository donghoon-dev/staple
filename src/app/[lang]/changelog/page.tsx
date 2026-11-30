import type { Metadata } from "next";
import { HistoryBackLink } from "@/components/history-back-link";
import { PageHeader } from "@/components/page-header";
import { CURRENT_VERSION, RELEASES } from "@/data/changelog";
import { getLocale, getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).changelog.title };
}

export default async function ChangelogPage() {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  return (
    <>
      <HistoryBackLink fallbackHref="/profile" label={t.common.back} />
      <PageHeader
        eyebrow={t.changelog.eyebrow(CURRENT_VERSION)}
        title={t.changelog.title}
        description={t.changelog.description}
      />
      <ol className="space-y-4">
        {RELEASES.map((r) => {
          const { title, items } = locale === "ko" ? r.ko : r;
          return (
            <li key={r.version} className="rounded-2xl border border-border bg-surface p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-semibold">
                  v{r.version} <span className="font-normal text-muted">· {title}</span>
                </h2>
                <time dateTime={r.date} className="shrink-0 text-xs text-muted">
                  {r.date}
                </time>
              </div>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
                {items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden>•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </>
  );
}
