import { describe, expect, it } from "vitest";
import type { GarmentLabel } from "@/domain/schemas";
import { draftFromRow, garmentFromRow, garmentImagePath, garmentToRow, profileFromRow, profileToRow } from "./rows";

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
});
