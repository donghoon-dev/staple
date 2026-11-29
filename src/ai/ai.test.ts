import { describe, expect, it } from "vitest";
import type { Garment, GarmentLabel } from "@/domain/schemas";
import { MockProvider } from "./mock";
import {
  garmentLabelJsonSchema,
  parseGarmentLabel,
  parseModelJson,
  parsePurchaseAnalysis,
} from "./output";
import { analyzePurchasePrompt, labelGarmentPrompt, matrixDigest } from "./prompts";
import { AIError } from "./provider";
import { toClosetSnapshot } from "./snapshot";
import { GarmentLabelSchema } from "@/domain/schemas";

const ID_A = "11111111-1111-4111-8111-111111111111";
const ID_B = "22222222-2222-4222-8222-222222222222";

const label: GarmentLabel = {
  title: "Navy wool overcoat",
  categoryMajor: "outerwear",
  categoryMinor: "overcoat",
  essentialSlotId: "M-OUT-03",
  colors: { primary: "navy", secondary: [], tone: "dark_neutral" },
  material: "wool melton",
  weightLevel: "heavy",
  seasons: ["winter"],
  fit: "regular",
  role: "staple",
  confidence: 0.9,
};

function garment(over: Partial<Garment> = {}): Garment {
  const rest: Partial<GarmentLabel> = { ...label };
  delete rest.confidence;
  return {
    ...(rest as Omit<GarmentLabel, "confidence">),
    id: ID_A,
    userId: ID_B,
    imagePath: "users/x/garments/a.jpg",
    memo: null,
    price: null,
    purchasedOn: null,
    archivedAt: null,
    createdAt: "2026-11-29T00:00:00+09:00",
    ...over,
  };
}

describe("toClosetSnapshot", () => {
  it("strips paths/timestamps/user ids and drops archived items", () => {
    const snap = toClosetSnapshot([
      garment({ memo: "x".repeat(300), price: "19만원" }),
      garment({ id: ID_B, archivedAt: "2026-11-01T00:00:00Z" }),
    ]);
    expect(snap).toHaveLength(1);
    const json = JSON.stringify(snap);
    expect(json).not.toContain("imagePath");
    expect(json).not.toContain("users/x");
    expect(json).not.toContain("2026-11-29");
    expect(json).not.toContain(ID_B);
    expect(snap[0]).toMatchObject({
      cat: "outerwear/overcoat",
      slot: "M-OUT-03",
      color: "navy · dark_neutral",
      price: "19만원",
    });
    expect(snap[0].memo!.length).toBeLessThanOrEqual(140);
  });
});

describe("model output parsing", () => {
  it("accepts fenced JSON and validates it", () => {
    const out = parseGarmentLabel("```json\n" + JSON.stringify(label) + "\n```", "male");
    expect(out.essentialSlotId).toBe("M-OUT-03");
  });

  it("rejects non-JSON and schema-invalid output with AIError", () => {
    expect(() => parseModelJson("not json", GarmentLabelSchema)).toThrow(AIError);
    expect(() => parseGarmentLabel(JSON.stringify({ ...label, fit: "baggy" }), "male")).toThrow(/validation/);
    expect(() => parseGarmentLabel(JSON.stringify({ ...label, essentialSlotId: "M-XXX-99" }), "male")).toThrow(AIError);
  });

  it("nulls a slot from the other gender's matrix", () => {
    expect(parseGarmentLabel(JSON.stringify(label), "female").essentialSlotId).toBeNull();
  });

  it("drops purchase references to garments not in the closet", () => {
    const text = JSON.stringify({
      verdict: "pass",
      verdictReason: "Duplicate",
      candidate: label,
      duplicateWarning: true,
      overlaps: [
        { garmentId: ID_A, reason: "same coat" },
        { garmentId: ID_B, reason: "hallucinated" },
      ],
      outfitPairings: [{ garmentIds: [ID_B], description: "hallucinated" }],
      bodyFabricAssessment: "ok",
    });
    const a = parsePurchaseAnalysis(text, "male", new Set([ID_A]));
    expect(a.overlaps.map((o) => o.garmentId)).toEqual([ID_A]);
    expect(a.outfitPairings).toEqual([]);
  });

  it("restricts the provider JSON schema to one gender's slot IDs", () => {
    const json = JSON.stringify(garmentLabelJsonSchema("female"));
    expect(json).toContain("W-OUT-01");
    expect(json).not.toContain("M-OUT-01");
    expect(json).not.toContain("$schema");
  });
});

describe("prompts", () => {
  it("embeds only the requested gender's matrix and the memo", () => {
    expect(matrixDigest("male")).toContain("M-OUT-03");
    expect(matrixDigest("male")).not.toContain("W-");
    const { system, user } = labelGarmentPrompt("female", "  cream silk blouse ");
    expect(system).toContain("W-TOP-01");
    expect(user).toContain('"cream silk blouse"');
  });

  it("asks for Korean text fields only when the locale is Korean", () => {
    expect(labelGarmentPrompt("male", undefined, "ko").system).toContain("natural Korean");
    expect(labelGarmentPrompt("male").system).not.toContain("Korean");

    const profile = {
      gender: "male" as const,
      heightCm: 178,
      weightKg: 72,
      bodyTraits: {},
      lifestyle: "smart_casual" as const,
    };
    expect(analyzePurchasePrompt({ profile, closet: [], locale: "ko" }).system).toContain("concise Korean");
    expect(analyzePurchasePrompt({ profile, closet: [] }).system).not.toContain("Korean");
  });
});

describe("MockProvider", () => {
  it("returns schema-valid labels keyed off the memo", async () => {
    const p = new MockProvider();
    const coat = await p.labelGarment({ image: { mimeType: "image/jpeg", base64: "" }, memo: "Charcoal coat", gender: "female" });
    expect(GarmentLabelSchema.parse(coat)).toMatchObject({ essentialSlotId: "W-OUT-03", colors: { primary: "charcoal" } });
  });

  it("analyzes purchases with overlap detection, outfit pairings, and Korean copy", async () => {
    const p = new MockProvider();
    const closet = toClosetSnapshot([
      garment({ id: ID_A, title: "네이비 울 코트" }),
      garment({
        id: ID_B,
        title: "차콜 울 슬랙스",
        categoryMajor: "bottoms",
        categoryMinor: "trousers",
        essentialSlotId: "M-BOT-02",
        colors: { primary: "charcoal", secondary: [], tone: "dark_neutral" },
      }),
    ]);
    const analysis = await p.analyzePurchase({
      image: { mimeType: "image/jpeg", base64: "" },
      memo: "Navy coat",
      profile: { gender: "male", heightCm: 178, weightKg: 72, bodyTraits: {}, lifestyle: "smart_casual" },
      closet,
      locale: "ko",
    });
    expect(analysis.verdict).toBe("pass");
    expect(analysis.duplicateWarning).toBe(true);
    expect(analysis.overlaps.map((o) => o.garmentId)).toEqual([ID_A]);
    expect(analysis.outfitPairings[0]?.garmentIds).toEqual([ID_B]);
    expect(analysis.verdictReason).toContain("이미 옷장에 있어요");
  });
});
