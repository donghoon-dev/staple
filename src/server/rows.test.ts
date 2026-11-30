import { describe, expect, it } from "vitest";
import type { GarmentLabel, PurchaseAnalysis } from "@/domain/schemas";
import {
  checkImagePath,
  draftFromRow,
  garmentFromRow,
  garmentImagePath,
  garmentToRow,
  garmentUpdateToRow,
  matrixOverlayToRowPatch,
  outfitFromRow,
  outfitToRow,
  outfitUpdateToRow,
  profileFromRow,
  profileToRow,
  purchaseCheckFromRow,
  purchaseCheckToRow,
  STALE_LABELING_MS,
  summarizeDraftStatus,
} from "./rows";

const USER = "11111111-1111-4111-8111-111111111111";
const GID = "22222222-2222-4222-8222-222222222222";

const label: GarmentLabel = {
  title: " Navy Crewneck Tee ",
  categoryMajor: "tops",
  categoryMinor: "t-shirt",
  essentialSlotId: "M-TOP-01",
  colors: { primary: "navy", secondary: [], tone: "dark_neutral" },
  material: "cotton jersey",
  weightLevel: "light",
  seasons: ["spring", "summer"],
  fit: "regular",
  role: "staple",
  confidence: 0.9,
};

describe("garment rows", () => {
  it("round-trips a label through a DB row", () => {
    const path = garmentImagePath(USER, GID);
    expect(path).toBe(`${USER}/${GID}.jpg`);
    const row = garmentToRow({ id: GID, userId: USER, imagePath: path }, label, "  ");
    expect(row.title).toBe("Navy Crewneck Tee");
    expect(row.memo).toBeNull();
    expect(row).not.toHaveProperty("confidence");

    const g = garmentFromRow({ ...row, archived_at: null, created_at: "2026-11-29T10:00:00+00:00" });
    expect(g.essentialSlotId).toBe("M-TOP-01");
    expect(g.colors.tone).toBe("dark_neutral");
    expect(g.imagePath).toBe(path);
  });

  it("rejects an invalid label before it reaches the DB", () => {
    expect(() =>
      garmentToRow({ id: GID, userId: USER, imagePath: "x" }, { ...label, seasons: [] }, null),
    ).toThrow();
  });

  it("normalizes updated fields without immutable key columns", () => {
    const patch = garmentUpdateToRow(
      {
        ...label,
        title: "  Heavy Navy Tee ",
        colors: { primary: " navy ", secondary: [" white ", "", "  "], tone: "dark_neutral" },
        material: "  cotton  ",
      },
      { memo: "  Soft fabric  ", price: " 89,000원 ", purchasedOn: "2025-10-12" },
    );
    expect(patch).not.toHaveProperty("id");
    expect(patch).not.toHaveProperty("user_id");
    expect(patch).not.toHaveProperty("image_path");
    expect(patch.title).toBe("Heavy Navy Tee");
    expect(patch.colors).toEqual({ primary: "navy", secondary: ["white"], tone: "dark_neutral" });
    expect(patch.material).toBe("cotton");
    expect(patch.memo).toBe("Soft fabric");
    expect(patch.price).toBe("89,000원");
    expect(patch.purchased_on).toBe("2025-10-12");
  });

  it("rejects malformed purchase dates", () => {
    expect(() => garmentUpdateToRow(label, { purchasedOn: "2025/10/12" })).toThrow();
  });

  it("round-trips custom U- slot IDs on garments", () => {
    const path = garmentImagePath(USER, GID);
    const row = garmentToRow(
      { id: GID, userId: USER, imagePath: path },
      { ...label, essentialSlotId: "U-k3m9p2" },
      null,
    );
    const g = garmentFromRow({ ...row, archived_at: null, created_at: "2026-11-30T10:00:00+00:00" });
    expect(g.essentialSlotId).toBe("U-k3m9p2");
  });

  it("clears fit and weight_level for footwear and accessories", () => {
    const patch = garmentUpdateToRow(
      { ...label, categoryMajor: "footwear", categoryMinor: "sneakers", essentialSlotId: "M-SHO-01" },
      null,
    );
    expect(patch.fit).toBeNull();
    expect(patch.weight_level).toBeNull();

    const g = garmentFromRow({
      id: GID,
      user_id: USER,
      image_path: garmentImagePath(USER, GID),
      ...patch,
      archived_at: null,
      created_at: "2026-11-30T10:00:00+00:00",
    });
    expect(g.fit).toBeNull();
    expect(g.weightLevel).toBeNull();
  });
});

describe("profile rows", () => {
  it("maps numeric strings from Postgres numeric columns", () => {
    const row = profileToRow(
      USER,
      {
        gender: "male",
        heightCm: 178,
        weightKg: 72.5,
        bodyTraits: { shoulders: "broad" },
        lifestyle: "smart_casual",
        avoidNotes: "",
      },
      new Date("2026-11-29T00:00:00Z"),
    );
    const p = profileFromRow({
      ...row,
      height_cm: "178.0",
      weight_kg: "72.5",
      created_at: "2026-11-29T00:00:00+00:00",
    });
    expect(p.heightCm).toBe(178);
    expect(p.weightKg).toBe(72.5);
    expect(p.bodyTraits.shoulders).toBe("broad");
    expect(p.matrixOverlay).toEqual({ hide: [], promote: [], custom: [] });

    const patch = matrixOverlayToRowPatch(
      {
        hide: ["M-OUT-01"],
        promote: ["M-OUT-05"],
        custom: [
          {
            id: "U-k3m9p2",
            tier: 1,
            category: "outerwear",
            item: "Zip Hoodie",
            colors: ["charcoal"],
            fabric: "French terry",
            seasons: ["fall"],
            tip: "",
          },
        ],
      },
      new Date("2026-11-30T00:00:00Z"),
    );
    const pWithOverlay = profileFromRow({
      ...row,
      ...patch,
      height_cm: "178.0",
      weight_kg: "72.5",
      created_at: "2026-11-29T00:00:00+00:00",
    });
    expect(pWithOverlay.matrixOverlay.hide).toEqual(["M-OUT-01"]);
    expect(pWithOverlay.matrixOverlay.promote).toEqual(["M-OUT-05"]);
    expect(pWithOverlay.matrixOverlay.custom[0]?.id).toBe("U-k3m9p2");
  });
});

describe("draft rows", () => {
  const base = {
    id: GID,
    user_id: USER,
    image_path: `${USER}/${GID}.jpg`,
    memo: null,
    provider: null,
    error: null,
    attempts: 1,
    started_at: null,
    created_at: "2026-11-29T10:00:00+00:00",
    updated_at: "2026-11-29T10:00:00+00:00",
  };

  it("keeps a valid AI label on a ready draft", () => {
    const d = draftFromRow({ ...base, status: "ready", label: { ...label, confidence: 0.9 } });
    expect(d.status).toBe("ready");
    expect(d.label?.essentialSlotId).toBe("M-TOP-01");
  });

  it("drops a label that no longer matches the schema instead of crashing", () => {
    const d = draftFromRow({ ...base, status: "ready", label: { title: "x" } });
    expect(d.label).toBeNull();
  });

  it("rejects unknown statuses", () => {
    expect(() => draftFromRow({ ...base, status: "done", label: null })).toThrow();
  });

  it("summarizes draft counts and triggers recovery for queued or stale labeling rows", () => {
    const now = Date.parse("2026-11-30T10:10:00Z");
    const freshStart = new Date(now - 30_000).toISOString();
    const staleStart = new Date(now - STALE_LABELING_MS - 5_000).toISOString();

    const activeFresh = summarizeDraftStatus(
      [
        { id: "a", status: "labeling", started_at: freshStart },
        { id: "b", status: "ready", started_at: freshStart },
        { id: "c", status: "failed", started_at: freshStart },
      ],
      now,
    );
    expect(activeFresh.summary).toEqual({
      queued: 0,
      labeling: 1,
      failed: 1,
      readyIds: ["b"],
      failedIds: ["c"],
    });
    expect(activeFresh.needsKick).toBe(false);

    const staleOnly = summarizeDraftStatus([{ id: "a", status: "labeling", started_at: staleStart }], now);
    expect(staleOnly.needsKick).toBe(true);

    const queuedIdle = summarizeDraftStatus([{ id: "a", status: "queued", started_at: null }], now);
    expect(queuedIdle.needsKick).toBe(true);
  });
});

describe("purchase check rows", () => {
  const CHECK_ID = "33333333-3333-4333-8333-333333333333";
  const analysis: PurchaseAnalysis = {
    verdict: "conditional_buy",
    verdictReason: "Works well if the fabric is heavyweight.",
    candidate: label,
    duplicateWarning: false,
    overlaps: [{ garmentId: GID, reason: "Similar color family" }],
    outfitPairings: [{ garmentIds: [GID], description: "Easy weekend outfit." }],
    bodyFabricAssessment: "Regular fit balances broad shoulders.",
  };

  it("round-trips a purchase analysis through a DB row", () => {
    const path = checkImagePath(USER, CHECK_ID);
    expect(path).toBe(`${USER}/checks/${CHECK_ID}.jpg`);
    const row = purchaseCheckToRow({ id: CHECK_ID, userId: USER, imagePath: path }, analysis);
    expect(row.candidate_summary).toBe("Navy Crewneck Tee");
    expect(row.verdict).toBe("conditional_buy");
    expect(row.overlapping_garment_ids).toEqual([GID]);
    expect(row.final_action).toBe("undecided");

    const check = purchaseCheckFromRow({ ...row, created_at: "2026-11-30T01:00:00+00:00" });
    expect(check.id).toBe(CHECK_ID);
    expect(check.analysis.outfitPairings).toHaveLength(1);
    expect(check.finalAction).toBe("undecided");
  });

  it("rejects invalid final actions", () => {
    const row = purchaseCheckToRow({ id: CHECK_ID, userId: USER, imagePath: checkImagePath(USER, CHECK_ID) }, analysis);
    expect(() =>
      purchaseCheckFromRow({ ...row, final_action: "returned", created_at: "2026-11-30T01:00:00+00:00" }),
    ).toThrow();
  });
});

describe("outfit rows", () => {
  const OUTFIT_ID = "44444444-4444-4444-8444-444444444444";
  const GID_2 = "55555555-5555-4555-8555-555555555555";

  it("round-trips a saved outfit through a DB row and deduplicates garment IDs", () => {
    const now = new Date("2026-11-30T05:00:00Z");
    const row = outfitToRow(
      { id: OUTFIT_ID, userId: USER },
      {
        name: "  Clean Office Look ",
        garmentIds: [GID, GID_2, GID],
        seasons: ["spring", "fall"],
        occasion: "work",
        memo: "  Front tuck shirt ",
        source: "ai",
      },
      now,
    );
    expect(row.name).toBe("Clean Office Look");
    expect(row.garment_ids).toEqual([GID, GID_2]);
    expect(row.memo).toBe("Front tuck shirt");
    expect(row.source).toBe("ai");

    const outfit = outfitFromRow({ ...row, created_at: "2026-11-30T05:00:00+00:00" });
    expect(outfit.id).toBe(OUTFIT_ID);
    expect(outfit.garmentIds).toEqual([GID, GID_2]);
    expect(outfit.occasion).toBe("work");

    const patch = outfitUpdateToRow(
      {
        name: "Updated Look",
        garmentIds: [GID],
        seasons: ["winter"],
        occasion: "daily",
        memo: "",
        source: "manual",
      },
      now,
    );
    expect(patch).not.toHaveProperty("id");
    expect(patch).not.toHaveProperty("source");
    expect(patch.memo).toBeNull();
  });
});
