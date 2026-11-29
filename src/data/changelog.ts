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
