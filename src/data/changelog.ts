/**
 * In-app release notes (`/changelog`). Versioning rules: docs/adr/0009-versioning-and-roadmap.md.
 * Newest first. Must match `package.json` `version` and `CHANGELOG.md` (checked by changelog.test.ts).
 */
export interface ReleaseNote {
  /** SemVer, e.g. "0.1.0". */
  version: string;
  /** Release date, YYYY-MM-DD. */
  date: string;
  title: string;
  /** User-facing changes, one sentence each. */
  items: string[];
}

export const RELEASES: ReleaseNote[] = [
  {
    version: "0.3.0",
    date: "2026-11-29",
    title: "Add many, review later",
    items: [
      "Add several photos at once, or shoot one after another. Labeling runs in the background, so you can keep adding or leave the screen.",
      "Closet shows a Needs review row. Tap a labeled photo to check its tags, save it, re-label it with a note, or discard it.",
      "A notice pops up when labels are ready, with a shortcut to review them.",
      "Labeling is much faster (a few seconds instead of about 30).",
      "Privacy policy updated: photos are stored when uploaded, before you review them.",
    ],
  },
  {
    version: "0.2.0",
    date: "2026-11-29",
    title: "Your closet, saved",
    items: [
      "Sign in with Google. Your closet and profile are private to your account.",
      "Profile: set your essentials matrix (Men's or Women's), height, weight, body traits, lifestyle and things to avoid.",
      "Add: labels now use your profile's matrix, and Save to closet stores the photo and tags.",
      "Closet: your saved garments in a photo grid with category filters. Tap one to see its tags or delete it.",
      "Gap & Guide now counts the staples you actually own.",
      "Privacy policy updated for saved data.",
    ],
  },
  {
    version: "0.1.0",
    date: "2026-11-29",
    title: "First preview",
    items: [
      "Install Staple on your home screen and move between Closet, Buy or Pass, Add, Gap & Guide and Profile.",
      "Add: snap a garment and AI suggests its category, colors, fabric, fit and staple slot. You can edit every tag. Saving to your closet arrives in 0.2.",
      "Gap & Guide: see the Tier 1 staples for the Men's or Women's matrix, with in-season gaps first.",
      "Privacy policy and these release notes are now in Profile.",
    ],
  },
];

export const CURRENT_VERSION = RELEASES[0].version;
