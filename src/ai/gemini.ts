import "server-only";
/**
 * Gemini adapter (ADR 0004) over the public REST API — no SDK dependency.
 * Uses constrained JSON decoding (`responseJsonSchema`) and still re-validates every
 * response with the domain Zod schemas via `./output`.
 */
import type { Gender, SlotId } from "@/domain/schemas";
import {
  garmentLabelJsonSchema,
  matrixProposalJsonSchema,
  outfitSuggestionPlanJsonSchema,
  parseGarmentLabel,
  parseMatrixProposal,
  parseOutfitSuggestionPlan,
  parsePurchaseAnalysis,
  parseRecommendationPlan,
  purchaseAnalysisJsonSchema,
  recommendationPlanJsonSchema,
} from "./output";
import {
  analyzePurchasePrompt,
  labelGarmentPrompt,
  proposeMatrixOverlayPrompt,
  recommendEssentialsPrompt,
  suggestOutfitsPrompt,
} from "./prompts";
import {
  AIError,
  type AIImage,
  type AnalyzePurchaseInput,
  type LabelGarmentInput,
  type ProposeMatrixInput,
  type RecommendEssentialsInput,
  type SuggestOutfitsInput,
  type WardrobeAIProvider,
} from "./provider";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
/** Per-request timeout; a hung model falls through to the next one in the list. */
const TIMEOUT_MS = 20_000;
/** Retry the same model once on rate-limit/overload before falling back. */
const RETRY_SAME_MODEL = new Set([429, 503]);
const RETRY_DELAY_MS = 1_000;
/** Statuses (0 = network error/timeout) that move on to the next model in the list. */
const FALL_THROUGH = new Set([0, 404, 429, 500, 503, 504]);

interface GeminiUsageMetadata {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
  totalTokenCount?: number;
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: GeminiUsageMetadata;
  error?: { message?: string; status?: string };
}

export class GeminiProvider implements WardrobeAIProvider {
  /** Model that served the most recent successful call (instances are per-request). */
  private lastModel: string | undefined;

  /** @param models Tried in order; later entries are fallbacks for overload/retirement. */
  constructor(
    private readonly apiKey: string,
    private readonly models: readonly string[],
  ) {
    if (models.length === 0) throw new AIError("config", "No Gemini model configured");
  }

  get name(): string {
    return `gemini:${this.lastModel ?? this.models[0]}`;
  }

  async labelGarment({ image, memo, gender, overlay, locale }: LabelGarmentInput) {
    const { system, user } = labelGarmentPrompt(gender, memo, locale, overlay);
    const text = await this.generate(system, user, image, garmentLabelJsonSchema(gender, overlay));
    return parseGarmentLabel(text, gender, overlay);
  }

  async analyzePurchase({ image, memo, profile, closet, overlay, locale }: AnalyzePurchaseInput) {
    const gender: Gender = profile.gender;
    const { system, user } = analyzePurchasePrompt({ profile, closet, memo, overlay, locale });
    const text = await this.generate(system, user, image, purchaseAnalysisJsonSchema(gender, overlay));
    return parsePurchaseAnalysis(text, gender, new Set(closet.map((g) => g.id)), overlay);
  }

  async recommendEssentials({
    profile,
    closet,
    season,
    overlay,
    candidates,
    locale,
  }: RecommendEssentialsInput) {
    if (candidates.length === 0) {
      throw new AIError("invalid_input", "No missing essential slots to recommend");
    }
    const slotIds = candidates.map((c) => c.slotId) as [SlotId, ...SlotId[]];
    const { system, user } = recommendEssentialsPrompt({
      profile,
      closet,
      season,
      overlay,
      candidates,
      locale,
    });
    const text = await this.generate(system, user, undefined, recommendationPlanJsonSchema(slotIds));
    return parseRecommendationPlan(text, slotIds, new Set(closet.map((g) => g.id)));
  }

  async proposeMatrixOverlay({ profile, closet, overlay, request, locale }: ProposeMatrixInput) {
    const trimmed = request.trim();
    if (!trimmed) {
      throw new AIError("invalid_input", "Customization request cannot be empty");
    }
    const gender: Gender = profile.gender;
    const { system, user } = proposeMatrixOverlayPrompt({
      profile,
      closet,
      overlay,
      request: trimmed,
      locale,
    });
    const text = await this.generate(system, user, undefined, matrixProposalJsonSchema(gender, overlay));
    return parseMatrixProposal(text, gender, overlay);
  }

  async suggestOutfits({
    profile,
    closet,
    season,
    occasion,
    anchorGarmentId,
    locale,
  }: SuggestOutfitsInput) {
    if (closet.length < 2) {
      throw new AIError("invalid_input", "Add at least two garments to suggest outfits");
    }
    const closetIds = closet.map((g) => g.id);
    const { system, user } = suggestOutfitsPrompt({
      profile,
      closet,
      season,
      occasion,
      anchorGarmentId,
      locale,
    });
    const text = await this.generate(system, user, undefined, outfitSuggestionPlanJsonSchema(closetIds));
    return parseOutfitSuggestionPlan(text, new Set(closetIds), anchorGarmentId);
  }

  private async generate(
    system: string,
    user: string,
    image: AIImage | undefined,
    jsonSchema: Record<string, unknown>,
  ): Promise<string> {
    const parts = image
      ? [{ inlineData: { mimeType: image.mimeType, data: image.base64 } }, { text: user }]
      : [{ text: user }];
    const payload = JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [
        {
          role: "user",
          parts,
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema,
      },
    });

    let last = { status: 0, message: "no attempt" };
    for (const model of this.models) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const r = await this.call(model, payload);
        if (r.ok) {
          this.lastModel = model;
          if (model !== this.models[0]) console.warn(`[gemini] fell back to ${model}`);
          if (r.body.usageMetadata) {
            const u = r.body.usageMetadata;
            console.info(
              `[gemini] usage model=${model} prompt=${u.promptTokenCount ?? 0} output=${u.candidatesTokenCount ?? 0} thinking=${u.thoughtsTokenCount ?? 0} total=${u.totalTokenCount ?? 0}`,
            );
          }
          return extractText(r.body);
        }
        last = r;
        if (!(attempt === 0 && RETRY_SAME_MODEL.has(r.status))) break;
        await new Promise((res) => setTimeout(res, RETRY_DELAY_MS));
      }
      if (!FALL_THROUGH.has(last.status)) break;
    }
    // Never echo request headers (API key) — only Gemini's own error message.
    const code =
      last.status === 429
        ? "rate_limited"
        : last.status === 400 || last.status === 403
          ? "bad_request"
          : "upstream";
    throw new AIError(code, `Gemini ${last.status || "network"}: ${last.message}`);
  }

  private async call(
    model: string,
    payload: string,
  ): Promise<{ ok: true; body: GeminiResponse } | { ok: false; status: number; message: string }> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": this.apiKey },
        body: payload,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "fetch failed";
      return { ok: false, status: 0, message: `${model}: ${message}` };
    }
    const body = (await res.json().catch(() => ({}))) as GeminiResponse;
    if (!res.ok) {
      return { ok: false, status: res.status, message: `${model}: ${body.error?.message ?? res.statusText}` };
    }
    return { ok: true, body };
  }
}

function extractText(body: GeminiResponse): string {
  if (body.promptFeedback?.blockReason) {
    throw new AIError("upstream", `Gemini blocked the request (${body.promptFeedback.blockReason})`);
  }
  const candidate = body.candidates?.[0];
  const text = candidate?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) {
    throw new AIError(
      "invalid_output",
      `Gemini returned no content (finishReason: ${candidate?.finishReason ?? "unknown"})`,
    );
  }
  return text;
}
