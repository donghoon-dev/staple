import type { Metadata } from "next";
import { HistoryBackLink } from "@/components/history-back-link";
import { PageHeader } from "@/components/page-header";
import { getLocale, getT } from "@/i18n/server";
import { PolicyEn } from "./policy-en";
import { PolicyKo } from "./policy-ko";

const EFFECTIVE = "2026-11-30";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.privacy.title, description: t.privacy.description };
}

export default async function PrivacyPage() {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  return (
    <>
      <HistoryBackLink fallbackHref="/profile" label={t.common.back} />
      <PageHeader
        eyebrow={locale === "ko" ? `시행일 ${EFFECTIVE}` : `Effective ${EFFECTIVE}`}
        title={t.privacy.title}
        description={
          locale === "ko"
            ? "Staple은 개인 옷장 앱이에요. 옷 태그와 구매 판단에 필요한 정보만 보관하고, 광고를 위해 팔거나 공유하지 않아요."
            : "Staple is a personal wardrobe app. It keeps only what it needs to label your clothes and judge purchases, and never sells or shares it for ads."
        }
      />
      {locale === "ko" ? <PolicyKo /> : <PolicyEn />}
    </>
  );
}
