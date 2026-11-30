/**
 * Deterministic offline provider for local development without `GEMINI_API_KEY` and for tests.
 * It ignores the image and derives a plausible label from the memo's keywords, so the
 * review UI can be exercised end-to-end. Output still passes through the domain schemas.
 */
import { colorName } from "@/data/essentials-matrix.ko";
import { effectiveSlotText, findEffectiveSlot, normalizeMatrixOverlay } from "@/domain/matrix";
import {
  GarmentLabelSchema,
  MatrixProposalSchema,
  OutfitSuggestionPlanSchema,
  PurchaseAnalysisSchema,
  RecommendationPlanSchema,
  type GarmentLabel,
  type MatrixProposal,
  type OutfitSuggestionPlan,
} from "@/domain/schemas";
import { normalizeLabel } from "./output";
import type {
  AnalyzePurchaseInput,
  LabelGarmentInput,
  ProposeMatrixInput,
  RecommendEssentialsInput,
  SuggestOutfitsInput,
  WardrobeAIProvider,
} from "./provider";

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
  if (/sneaker|shoe|loafer|boot|derby|sandal|신발|스니커즈|로퍼|구두|부츠/.test(note)) {
    return { ...base, title: `${color} leather sneakers`, categoryMajor: "footwear", categoryMinor: "sneakers",
      essentialSlotId: m ? "M-SHO-01" : "W-SHO-01", material: "smooth leather", weightLevel: null,
      seasons: ["spring", "summer", "fall", "winter"], fit: null, role: "staple" };
  }
  if (/bag|belt|hat|cap|scarf|가방|벨트|모자|머플러/.test(note)) {
    return { ...base, title: `${color} leather belt`, categoryMajor: "accessories", categoryMinor: "belt",
      essentialSlotId: null, material: "calfskin leather", weightLevel: null,
      seasons: ["spring", "summer", "fall", "winter"], fit: null, role: "staple" };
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

  async labelGarment({ memo, gender, overlay }: LabelGarmentInput) {
    return normalizeLabel(GarmentLabelSchema.parse(guessLabel(memo, gender)), gender, overlay);
  }

  async analyzePurchase({ memo, profile, closet, overlay, locale }: AnalyzePurchaseInput) {
    const candidate = normalizeLabel(guessLabel(memo, profile.gender), profile.gender, overlay);
    const dup = closet.find(
      (g) => g.slot !== null && g.slot === candidate.essentialSlotId && g.color.startsWith(candidate.colors.primary),
    );
    const ko = locale === "ko";
    const companions = closet.filter((g) => g.id !== dup?.id && !g.cat.startsWith(`${candidate.categoryMajor}/`));
    const outfitPairings =
      companions.length > 0
        ? [
            {
              garmentIds: companions.slice(0, 2).map((g) => g.id),
              description: ko
                ? `${companions
                    .slice(0, 2)
                    .map((g) => g.title)
                    .join(" + ")} 조합으로 깔끔하게 입을 수 있어요 (목업 분석).`
                : `Pairs cleanly with ${companions
                    .slice(0, 2)
                    .map((g) => g.title)
                    .join(" + ")} (mock analysis).`,
            },
          ]
        : [];

    return PurchaseAnalysisSchema.parse({
      verdict: dup ? "pass" : candidate.essentialSlotId ? "strong_buy" : "conditional_buy",
      verdictReason: dup
        ? ko
          ? `같은 기본템 슬롯과 색상의 "${dup.title}"이(가) 이미 옷장에 있어요.`
          : `You already own "${dup.title}" in the same slot and color.`
        : ko
          ? "목업 분석 결과예요 — 실제 AI 판단을 받으려면 GEMINI_API_KEY를 설정해 주세요."
          : "Mock analysis — set GEMINI_API_KEY for a real verdict.",
      candidate,
      duplicateWarning: Boolean(dup),
      overlaps: dup
        ? [
            {
              garmentId: dup.id,
              reason: ko ? "같은 기본템 슬롯과 주 색상" : "Same slot and primary color",
            },
          ]
        : [],
      outfitPairings,
      bodyFabricAssessment: ko
        ? `${profile.heightCm}cm / ${profile.weightKg}kg 기준 목업 평가예요 — 실제 소재·실루엣 분석은 Gemini 연동 시 제공돼요.`
        : `Mock assessment for ${profile.heightCm}cm / ${profile.weightKg}kg — body/fabric fit is evaluated with Gemini.`,
    });
  }

  async recommendEssentials({
    profile,
    closet,
    season,
    overlay,
    candidates,
    locale = "en",
  }: RecommendEssentialsInput) {
    const ko = locale === "ko";
    const items = candidates.map((c) => {
      const slot = findEffectiveSlot(c.slotId, profile.gender, overlay);
      const text = slot
        ? effectiveSlotText(slot, locale)
        : { item: c.slotId, fabric: "Cotton / Wool blend", tip: "" };
      const primaryColors = (slot?.colors ?? ["navy"]).map((col) => colorName(col, locale)).join(" / ");
      const companions = slot
        ? closet.filter((g) => !g.cat.startsWith(`${slot.category}/`)).slice(0, 2)
        : [];

      const outfitPairings =
        companions.length > 0
          ? [
              {
                garmentIds: companions.map((g) => g.id),
                description: ko
                  ? `${companions.map((g) => g.title).join(" + ")}와 함께 입으면 바로 데일리 코디가 완성돼요 (목업).`
                  : `Pairs cleanly with ${companions.map((g) => g.title).join(" + ")} for an effortless daily outfit (mock).`,
              },
            ]
          : [];

      return {
        slotId: c.slotId,
        headline: `${primaryColors} ${text.item}`.slice(0, 120),
        whyNow: ko
          ? `${season} 시즌에 바로 활용할 수 있는 ${slot?.tier ?? 1}단계 핵심 기본템이에요 (목업 추천).`
          : `Priority Tier ${slot?.tier ?? 1} essential ready for ${season} wear (mock recommendation).`,
        fitSpec: ko
          ? `${profile.heightCm}cm / ${profile.weightKg}kg 기준 깔끔한 세미릴랙스~레귤러 실루엣을 권해요.`
          : `Clean regular to semi-relaxed silhouette proportioned for ${profile.heightCm}cm / ${profile.weightKg}kg.`,
        fabricSpec: text.fabric.slice(0, 300),
        colorSpec: ko
          ? `${primaryColors} (기존 옷장 뉴트럴 톤과 무난하게 연결)`
          : `${primaryColors} (anchors easily with neutral staples)`,
        checkHint: `${primaryColors} ${text.item} · ${text.fabric}`.slice(0, 200),
        outfitPairings,
      };
    });

    return RecommendationPlanSchema.parse({
      summary: ko
        ? `목업 추천이에요 — GEMINI_API_KEY를 설정하면 ${profile.heightCm}cm / ${profile.weightKg}kg 체형과 보유 옷장에 맞춘 실제 스펙을 받아볼 수 있어요.`
        : `Mock recommendations — set GEMINI_API_KEY for tailored specs matched to ${profile.heightCm}cm / ${profile.weightKg}kg and your closet.`,
      items,
    });
  }

  async proposeMatrixOverlay({
    profile,
    overlay,
    request,
    locale = "en",
  }: ProposeMatrixInput): Promise<MatrixProposal> {
    const ko = locale === "ko";
    const norm = normalizeMatrixOverlay(overlay);
    const hiddenSet = new Set<string>(norm.hide);
    const promotedSet = new Set<string>(norm.promote);
    const male = profile.gender === "male";
    const text = request.toLowerCase();

    const hide: MatrixProposal["hide"] = [];
    const promote: MatrixProposal["promote"] = [];
    const addCustom: MatrixProposal["addCustom"] = [];

    const blazerId = male ? ("M-OUT-01" as const) : ("W-OUT-01" as const);
    const cardiganId = male ? ("M-OUT-05" as const) : ("W-TOP-08" as const);
    const dressShoesId = male ? ("M-SHO-02" as const) : ("W-SHO-02" as const);

    const wantsCasual = /재택|캐주얼|편한|후드|casual|remote|home|relaxed|hoodie/.test(text);
    const wantsFormal = /출근|정장|오피스|포멀|office|formal|business|work/.test(text);

    if (wantsCasual) {
      if (!hiddenSet.has(blazerId)) {
        hide.push({
          slotId: blazerId,
          reason: ko
            ? "편한 일상·재택 비중이 높아 블레이저 활용도가 낮아요."
            : "Low wear frequency for a relaxed or remote routine.",
        });
      }
      if (!hiddenSet.has(cardiganId) && !promotedSet.has(cardiganId)) {
        promote.push({
          slotId: cardiganId,
          reason: ko
            ? "실내·외에서 가볍게 걸치기 좋아 1단계 기본템으로 올리면 유용해요."
            : "High-rotation indoor/outdoor comfort layer worth Tier 1 priority.",
        });
      }
      addCustom.push({
        tier: 1,
        category: "outerwear",
        item: ko ? "미니멀 투웨이 후드집업" : "Minimal Two-Way Zip Hoodie",
        colors: ["charcoal", "heather grey"],
        fabric: ko ? "헤비 프렌치 테리 코튼" : "Heavyweight loopback French terry cotton",
        seasons: ["spring", "fall", "winter"],
        tip: ko
          ? "로고 없는 탄탄한 원단으로 코트·패딩 안에 레이어드하기 좋아요."
          : "Logo-free structured terry layers cleanly under coats and puffers.",
        reason: ko
          ? "재택·동네 외출에서 블레이저를 대신할 실용 기본템이에요."
          : "Practical everyday outer layer replacing a blazer in relaxed routines.",
      });
    } else if (wantsFormal) {
      if (!hiddenSet.has(dressShoesId) && !promotedSet.has(dressShoesId)) {
        promote.push({
          slotId: dressShoesId,
          reason: ko
            ? "출근·포멀 착장의 완성도를 좌우하는 핵심 신발이에요."
            : "Anchors office and formal-leaning outfits consistently.",
        });
      }
    } else if (!hiddenSet.has(cardiganId) && !promotedSet.has(cardiganId)) {
      promote.push({
        slotId: cardiganId,
        reason: ko
          ? "사계절 레이어드 활용도가 높아 1단계로 올려두기 좋아요 (목업)."
          : "Versatile layering staple worth Tier 1 priority (mock).",
      });
    }

    return MatrixProposalSchema.parse({
      summary: ko
        ? "목업 조정안이에요 — GEMINI_API_KEY를 설정하면 요청 내용과 옷장에 맞춘 실제 조정안을 받아볼 수 있어요."
        : "Mock matrix proposal — set GEMINI_API_KEY for tailored suggestions from your request and closet.",
      hide,
      promote,
      addCustom,
    });
  }

  async suggestOutfits({
    profile,
    closet,
    season,
    occasion,
    anchorGarmentId,
    locale = "en",
  }: SuggestOutfitsInput): Promise<OutfitSuggestionPlan> {
    const ko = locale === "ko";
    const byCat = (cat: string) => closet.filter((g) => g.cat === cat || g.cat.startsWith(`${cat}/`));
    const tops = byCat("tops");
    const bottoms = [...byCat("bottoms"), ...byCat("skirts_dresses")];
    const outerwear = byCat("outerwear");
    const footwear = byCat("footwear");
    const accessories = byCat("accessories");
    const anchor = anchorGarmentId ? closet.find((g) => g.id === anchorGarmentId) : undefined;

    const buildCombo = (variant: number): string[] => {
      const ids: string[] = [];
      const add = (id?: string) => {
        if (id && !ids.includes(id)) ids.push(id);
      };
      if (anchor) add(anchor.id);
      if (outerwear.length > 0 && (season !== "summer" || variant === 1)) {
        add(outerwear[variant % outerwear.length]?.id);
      }
      add(tops[variant % Math.max(1, tops.length)]?.id);
      add(bottoms[variant % Math.max(1, bottoms.length)]?.id);
      add(footwear[variant % Math.max(1, footwear.length)]?.id);
      if (accessories.length > 0 && variant === 0) {
        add(accessories[0]?.id);
      }
      for (const g of closet) {
        if (ids.length >= 2) break;
        add(g.id);
      }
      return ids.slice(0, 6);
    };

    const combos: string[][] = [];
    const seen = new Set<string>();
    for (let v = 0; v < 3; v++) {
      const c = buildCombo(v);
      if (c.length < 2) continue;
      const key = [...c].sort().join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      combos.push(c);
    }

    const outfits = combos.map((garmentIds, idx) => ({
      name: ko
        ? idx === 0
          ? "톤온톤 단정 데일리 조합"
          : idx === 1
            ? "밸런스 미니멀 레이어드 조합"
            : "깔끔한 기본템 조합"
        : idx === 0
          ? "Balanced Neutral Everyday Look"
          : idx === 1
            ? "Layered Minimalist Look"
            : "Clean Staple Pairing",
      garmentIds,
      occasion,
      seasons: [season],
      reason: ko
        ? `${profile.heightCm}cm / ${profile.weightKg}kg 체형 비율을 고려해 기본 톤 밸런스로 정리한 목업 조합이에요.`
        : `Mock outfit pairing balanced for ${profile.heightCm}cm / ${profile.weightKg}kg proportions and tonal harmony.`,
      stylingTip: ko
        ? "상의 밑단을 가볍게 정리하면 하체 비율이 더 단정하게 떨어져요."
        : "Keep the top hem clean at the waist to lengthen the leg line.",
      missingHint:
        footwear.length === 0
          ? ko
            ? "신발을 등록하면 머리부터 발끝까지 완성된 룩으로 제안해 드릴 수 있어요."
            : "Add footwear to your closet for head-to-toe look suggestions."
          : null,
    }));

    return OutfitSuggestionPlanSchema.parse({
      summary: ko
        ? "목업 조합 제안이에요 — GEMINI_API_KEY를 설정하면 보유 옷장과 체형에 맞춘 실제 룩을 제안해 드려요."
        : "Mock outfit suggestions — set GEMINI_API_KEY for tailored combinations from your real closet.",
      outfits,
    });
  }
}
