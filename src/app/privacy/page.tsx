import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Staple collects, why, where it is stored, and how to delete it.",
};

const REPO_ISSUES_URL = "https://github.com/donghoon-dev/staple/issues";

export default function PrivacyPage() {
  return (
    <>
      <BackLink href="/profile" label="Profile" />
      <PageHeader
        eyebrow="Effective 2026-11-29"
        title="Privacy policy"
        description="Staple is a personal wardrobe app. It keeps only what it needs to label your clothes and judge purchases, and never sells or shares it for ads."
      />

      <article className="space-y-6 rounded-2xl border border-border bg-surface p-5">
        <Section title="1. What we collect">
          <ul className="list-disc space-y-1.5 pl-4">
            <li>
              <b className="font-medium text-foreground">Google account</b>: your account ID and email address, used
              only to sign you in and keep your data separate from other users. We do not store your name, profile
              photo or contacts.
            </li>
            <li>
              <b className="font-medium text-foreground">Body &amp; style profile</b>: Men&apos;s or Women&apos;s
              matrix, height, weight, body traits, lifestyle and things you want to avoid, if you enter them.
            </li>
            <li>
              <b className="font-medium text-foreground">Closet</b>: garment photos you upload, their tags (category,
              color, fabric, fit, staple slot) and your notes.
            </li>
            <li>
              <b className="font-medium text-foreground">Purchase checks</b>: photos or screenshots of items you are
              considering and the resulting verdicts.
            </li>
          </ul>
          <p>
            Photos are stored as a resized copy (longest edge 1280px) as soon as you upload them on Add, so they can be
            labeled in the background; the original stays on your phone. A photo you discard during review is deleted
            with its tags.
          </p>
        </Section>

        <Section title="2. How it is used">
          <p>
            Only to run Staple&apos;s features: labeling garments, finding gaps in your closet, and giving buy-or-pass
            advice that fits your body profile. No advertising, profiling for third parties, or sale of data.
          </p>
        </Section>

        <Section title="3. AI processing (Google Gemini)">
          <p>
            To label a garment or check a purchase, the photo, your note, and a compact summary of your profile and
            closet (tags only, no photos of other items, no email or account ID) are sent to the Google Gemini API.
          </p>
          <p>
            During the preview, requests may use Gemini&apos;s free tier, under which Google may use submitted content
            to improve its products. Avoid uploading photos that show faces or other personal details.
          </p>
        </Section>

        <Section title="4. Where it is stored">
          <p>
            Accounts, profile data and closet records are stored in Supabase (Seoul region). Row-level security limits
            every record to its owner, and photos are kept in a private storage bucket. The app is hosted on Vercel.
            Signing in with Google is also subject to Google&apos;s privacy policy.
          </p>
        </Section>

        <Section title="5. Keeping and deleting your data">
          <p>
            Your data stays until you delete it or ask us to. You can delete any garment and its photo in the app
            (Closet → the garment → Delete). To delete your account and everything stored with it,
            or to ask a question, open an issue on{" "}
            <a
              href={REPO_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-4"
            >
              GitHub
            </a>{" "}
            or use the support email shown on the Google sign-in screen. We delete it promptly after confirming the
            request.
          </p>
        </Section>

        <Section title="6. Changes">
          <p>
            If this policy changes, the effective date above is updated and the change is listed in What&apos;s new.
          </p>
        </Section>
      </article>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 text-sm leading-relaxed text-muted">
      <h2 className="text-[15px] font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}
