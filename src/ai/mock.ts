/**
 * Deterministic offline provider for local development without `GEMINI_API_KEY` and for tests.
 * It ignores the image and derives a plausible label from the memo's keywords, so the
 * review UI can be exercised end-to-end. Output still passes through the domain schemas.
 */
import { GarmentLabelSchema, PurchaseAnalysisSchema, type GarmentLabel } from "@/domain/schemas";
import { normalizeLabel } from "./output";
import type { AnalyzePurchaseInput, LabelGarmentInput, WardrobeAIProvider } from "./provider";

const COLORS = ["navy", "charcoal", "black", "white", "beige", "grey", "olive", "brown", "ecru"];

function guessLabel(memo: string | undefined, gender: LabelGarmentInput["gender"]): GarmentLabel {
  const note = (memo ?? "").toLowerCase();
  const color = COLORS.find((c) => note.includes(c)) ?? "navy";
  const tone: GarmentLabel["colors"]["tone"] = ["white", "beige", "ecru", "grey"].includes(color)
    ? "light_neutral"
    : "dark_neutral";
  const m = gender === "male";

  const base = { colors: { primary: color, secondary: [] as string[], tone }, confidence: 0.3 };
  if (/coat|melton|chesterfield/.test(note)) {
    return { ...base, title: `${color} wool coat`, categoryMajor: "outerwear", categoryMinor: "overcoat",
      essentialSlotId: m ? "M-OUT-03" : "W-OUT-03", material: "wool melton", weightLevel: "heavy",
      seasons: ["winter"], fit: "regular", role: "staple" };
  }
  if (/jean|denim/.test(note)) {
    return { ...base, title: `${color} straight jeans`, categoryMajor: "bottoms", categoryMinor: "jeans",
      essentialSlotId: null, material: "cotton denim", weightLevel: "mid",
      seasons: ["spring", "fall", "winter"], fit: "regular", role: "staple" };
  }
  if (/knit|sweater|cardigan/.test(note)) {
    return { ...base, title: `${color} crewneck knit`, categoryMajor: "tops", categoryMinor: "sweater",
      essentialSlotId: null, material: "merino wool", weightLevel: "mid",
      seasons: ["fall", "winter"], fit: "regular", role: "staple" };
  }
  return { ...base, title: `${color} crewneck t-shirt`, categoryMajor: "tops", categoryMinor: "t-shirt",
    essentialSlotId: m ? "M-TOP-01" : "W-TOP-01", material: "heavyweight cotton jersey", weightLevel: "mid",
    seasons: ["spring", "summer", "fall"], fit: "regular", role: "staple" };
}

export class MockProvider implements WardrobeAIProvider {
  readonly name = "mock";

  async labelGarment({ memo, gender }: LabelGarmentInput) {
    return normalizeLabel(GarmentLabelSchema.parse(guessLabel(memo, gender)), gender);
  }

  async analyzePurchase({ memo, profile, closet }: AnalyzePurchaseInput) {
    const candidate = guessLabel(memo, profile.gender);
    const dup = closet.find(
      (g) => g.slot !== null && g.slot === candidate.essentialSlotId && g.color.startsWith(candidate.colors.primary),
    );
    return PurchaseAnalysisSchema.parse({
      verdict: dup ? "pass" : candidate.essentialSlotId ? "strong_buy" : "conditional_buy",
      verdictReason: dup
        ? `You already own "${dup.title}" in the same slot and color.`
        : "Mock analysis — set GEMINI_API_KEY for a real verdict.",
      candidate,
      duplicateWarning: Boolean(dup),
      overlaps: dup ? [{ garmentId: dup.id, reason: "Same slot and primary color" }] : [],
      outfitPairings: [],
      bodyFabricAssessment: "Mock analysis — body/fabric fit not evaluated.",
    });
  }
}
