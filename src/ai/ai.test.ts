import { describe, expect, it } from "vitest";
import type { Garment, GarmentLabel } from "@/domain/schemas";
import { MockProvider } from "./mock";
import {
  garmentLabelJsonSchema,
  matrixProposalJsonSchema,
  outfitSuggestionPlanJsonSchema,
  parseGarmentLabel,
  parseMatrixProposal,
  parseModelJson,
  parseOutfitSuggestionPlan,
  parsePurchaseAnalysis,
  parseRecommendationPlan,
  recommendationPlanJsonSchema,
} from "./output";
import {
  analyzePurchasePrompt,
  labelGarmentPrompt,
  matrixDigest,
  proposeMatrixOverlayPrompt,
  recommendEssentialsPrompt,
  suggestOutfitsPrompt,
} from "./prompts";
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

  it("normalizes footwear/accessories to null fit and weightLevel and omits them from closet snapshots", () => {
    const parsed = parseGarmentLabel(
      JSON.stringify({ ...label, categoryMajor: "footwear", categoryMinor: "sneakers", essentialSlotId: "M-SHO-01" }),
      "male",
    );
    expect(parsed.fit).toBeNull();
    expect(parsed.weightLevel).toBeNull();

    const snap = toClosetSnapshot([
      garment({ categoryMajor: "footwear", categoryMinor: "sneakers", essentialSlotId: "M-SHO-01", fit: null, weightLevel: null }),
    ]);
    expect(snap[0]).not.toHaveProperty("fit");
    expect(snap[0]).not.toHaveProperty("weight");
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

  it("sanitizes recommendation plans to requested slots and real closet garment IDs", () => {
    const text = JSON.stringify({
      summary: "Focus on winter outerwear.",
      items: [
        {
          slotId: "M-OUT-03",
          headline: "Charcoal wool coat",
          whyNow: "Missing winter anchor",
          fitSpec: "Regular shoulder",
          fabricSpec: "80%+ wool melton",
          colorSpec: "Charcoal",
          checkHint: "Charcoal wool balmacaan coat",
          outfitPairings: [
            { garmentIds: [ID_A, ID_B], description: "With trousers" },
            { garmentIds: [ID_B], description: "Hallucinated only" },
          ],
        },
        {
          slotId: "M-TOP-01",
          headline: "Unrequested slot",
          whyNow: "Should be dropped",
          fitSpec: "Regular",
          fabricSpec: "Cotton",
          colorSpec: "White",
          checkHint: "White tee",
          outfitPairings: [],
        },
      ],
    });
    const plan = parseRecommendationPlan(text, ["M-OUT-03"], new Set([ID_A]));
    expect(plan.items).toHaveLength(1);
    expect(plan.items[0].slotId).toBe("M-OUT-03");
    expect(plan.items[0].outfitPairings).toEqual([{ garmentIds: [ID_A], description: "With trousers" }]);

    const schemaJson = JSON.stringify(recommendationPlanJsonSchema(["M-OUT-03", "M-BOT-04"]));
    expect(schemaJson).toContain("M-OUT-03");
    expect(schemaJson).toContain("M-BOT-04");
    expect(schemaJson).not.toContain("M-TOP-01");
    expect(schemaJson).not.toContain("$schema");
  });

  it("injects custom overlay slots into schemas and nulls hidden slots", () => {
    const overlay = {
      hide: ["M-OUT-03" as const],
      promote: [],
      custom: [
        {
          id: "U-k3m9p2",
          tier: 1 as const,
          category: "outerwear" as const,
          item: "Zip Hoodie",
          colors: ["charcoal"],
          fabric: "French terry",
          seasons: ["spring" as const, "fall" as const],
          tip: "",
        },
      ],
    };
    const schemaJson = JSON.stringify(garmentLabelJsonSchema("male", overlay));
    expect(schemaJson).toContain("U-k3m9p2");
    expect(schemaJson).not.toContain("M-OUT-03");

    // Hidden slot gets nulled; valid custom slot is preserved
    expect(parseGarmentLabel(JSON.stringify(label), "male", overlay).essentialSlotId).toBeNull();
    expect(
      parseGarmentLabel(JSON.stringify({ ...label, essentialSlotId: "U-k3m9p2" }), "male", overlay)
        .essentialSlotId,
    ).toBe("U-k3m9p2");
  });

  it("sanitizes matrix proposals against current overlay eligibility", () => {
    const overlay = { hide: ["M-OUT-01" as const], promote: ["M-OUT-05" as const], custom: [] };
    const text = JSON.stringify({
      summary: "Tailored adjustments",
      hide: [
        { slotId: "M-OUT-01", reason: "already hidden" },
        { slotId: "M-OUT-02", reason: "valid hide" },
      ],
      promote: [
        { slotId: "M-OUT-05", reason: "already promoted" },
        { slotId: "M-OUT-03", reason: "already tier 1" },
        { slotId: "M-OUT-06", reason: "valid promote" },
      ],
      addCustom: [
        {
          tier: 1,
          category: "outerwear",
          item: "Zip Hoodie",
          colors: ["charcoal"],
          fabric: "French terry",
          seasons: ["fall"],
          tip: "",
          reason: "Daily casual outer",
        },
      ],
    });
    const proposal = parseMatrixProposal(text, "male", overlay);
    expect(proposal.hide.map((h) => h.slotId)).toEqual(["M-OUT-02"]);
    expect(proposal.promote.map((p) => p.slotId)).toEqual(["M-OUT-06"]);
    expect(proposal.addCustom).toHaveLength(1);

    const schemaJson = JSON.stringify(matrixProposalJsonSchema("male", overlay));
    expect(schemaJson).toContain("M-OUT-06");
    expect(schemaJson).not.toContain("$schema");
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

    const recKo = recommendEssentialsPrompt({
      profile,
      closet: [],
      season: "winter",
      candidates: [{ slotId: "M-OUT-03", reasons: ["tier1_foundation", "in_season"], compatibleOwnedCount: 2 }],
      locale: "ko",
    });
    expect(recKo.system).toContain("M-OUT-03");
    expect(recKo.system).toContain("practical Korean");
    expect(
      recommendEssentialsPrompt({
        profile,
        closet: [],
        season: "winter",
        candidates: [{ slotId: "M-OUT-03", reasons: ["in_season"], compatibleOwnedCount: 0 }],
      }).system,
    ).not.toContain("Korean");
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

  it("generates schema-valid recommendations with closet pairings", async () => {
    const p = new MockProvider();
    const closet = toClosetSnapshot([
      garment({
        id: ID_B,
        title: "차콜 울 슬랙스",
        categoryMajor: "bottoms",
        categoryMinor: "trousers",
        essentialSlotId: "M-BOT-04",
        colors: { primary: "charcoal", secondary: [], tone: "dark_neutral" },
      }),
    ]);
    const plan = await p.recommendEssentials({
      profile: { gender: "male", heightCm: 178, weightKg: 72, bodyTraits: {}, lifestyle: "smart_casual" },
      closet,
      season: "winter",
      candidates: [
        { slotId: "M-OUT-03", reasons: ["tier1_foundation", "in_season"], compatibleOwnedCount: 1 },
      ],
      locale: "ko",
    });
    expect(plan.items).toHaveLength(1);
    expect(plan.items[0].slotId).toBe("M-OUT-03");
    expect(plan.items[0].outfitPairings[0]?.garmentIds).toEqual([ID_B]);
    expect(plan.summary).toContain("178cm");
  });

  it("proposes matrix overlay adjustments for casual requests", async () => {
    const p = new MockProvider();
    const prompt = proposeMatrixOverlayPrompt({
      profile: { gender: "male", heightCm: 178, weightKg: 72, bodyTraits: {}, lifestyle: "relaxed_casual" },
      closet: [],
      request: "재택근무가 많아 블레이저는 안 입어요",
      locale: "ko",
    });
    expect(prompt.system).toContain("M-OUT-01");
    expect(prompt.system).toContain("concise Korean");

    const proposal = await p.proposeMatrixOverlay({
      profile: { gender: "male", heightCm: 178, weightKg: 72, bodyTraits: {}, lifestyle: "relaxed_casual" },
      closet: [],
      request: "재택근무 위주라 편한 옷이 필요해요",
      locale: "ko",
    });
    expect(proposal.hide.some((h) => h.slotId === "M-OUT-01")).toBe(true);
    expect(proposal.addCustom.length).toBeGreaterThan(0);
  });

  it("suggests outfits from real closet items, honors anchor garment, and strips hallucinated IDs", async () => {
    const p = new MockProvider();
    const closet = toClosetSnapshot([
      garment({ id: ID_A, title: "네이비 울 코트", categoryMajor: "outerwear" }),
      garment({
        id: ID_B,
        title: "차콜 울 슬랙스",
        categoryMajor: "bottoms",
        categoryMinor: "trousers",
        essentialSlotId: "M-BOT-02",
        colors: { primary: "charcoal", secondary: [], tone: "dark_neutral" },
      }),
    ]);

    const prompt = suggestOutfitsPrompt({
      profile: { gender: "male", heightCm: 178, weightKg: 72, bodyTraits: {}, lifestyle: "smart_casual" },
      closet,
      season: "fall",
      occasion: "work",
      anchorGarmentId: ID_A,
      locale: "ko",
    });
    expect(prompt.system).toContain(ID_A);
    expect(prompt.system).toContain("editorial Korean");

    const plan = await p.suggestOutfits({
      profile: { gender: "male", heightCm: 178, weightKg: 72, bodyTraits: {}, lifestyle: "smart_casual" },
      closet,
      season: "fall",
      occasion: "work",
      anchorGarmentId: ID_A,
      locale: "ko",
    });
    expect(plan.outfits.length).toBeGreaterThan(0);
    expect(plan.outfits[0]?.garmentIds).toContain(ID_A);

    const parsed = parseOutfitSuggestionPlan(
      JSON.stringify({
        summary: "Clean looks",
        outfits: [
          {
            name: "Look 1",
            garmentIds: [ID_B, "99999999-9999-4999-8999-999999999999", ID_B],
            occasion: "work",
            seasons: ["fall"],
            reason: "Balanced tone.",
            stylingTip: "Keep hem clean.",
            missingHint: null,
          },
        ],
      }),
      new Set([ID_A, ID_B]),
      ID_A,
    );
    expect(parsed.outfits[0]?.garmentIds).toEqual([ID_A, ID_B]);

    const schemaJson = JSON.stringify(outfitSuggestionPlanJsonSchema([ID_A, ID_B]));
    expect(schemaJson).toContain('"garmentIds"');
    expect(schemaJson).not.toContain(ID_A);
    expect(schemaJson).not.toContain("$schema");
  });
});
