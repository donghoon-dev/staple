"use server";

import { AIError, getAIProvider } from "@/ai";
import { toClosetSnapshot, toProfileSnapshot } from "@/ai/snapshot";
import type { Season } from "@/data/essentials-matrix";
import { rankRecommendationCandidates, recommendationStateKey } from "@/domain/gaps";
import { SeasonSchema, type RecommendationPlan } from "@/domain/schemas";
import { getActionLocale, getActionT } from "@/i18n/action-locale";
import { requireUser } from "./auth";
import { getProfile, listGarments } from "./data";

export type GenerateRecommendationsResult =
  | {
      ok: true;
      plan: RecommendationPlan | null;
      stateKey: string;
      provider: string;
    }
  | { ok: false; error: string };

/** Generate AI body-tailored specs and real-closet pairings for the user's top missing staples. */
export async function generateRecommendationsAction(
  rawSeason: Season,
): Promise<GenerateRecommendationsResult> {
  await requireUser();
  const [t, locale, profile, garments] = await Promise.all([
    getActionT(),
    getActionLocale(),
    getProfile(),
    listGarments(),
  ]);
  if (!profile) return { ok: false, error: t.actions.profileFirst };

  const parsedSeason = SeasonSchema.safeParse(rawSeason);
  if (!parsedSeason.success) return { ok: false, error: t.gaps.recommendFailed };
  const season = parsedSeason.data;

  const stateKey = recommendationStateKey({ profile, garments, season, locale });
  const ranked = rankRecommendationCandidates({
    gender: profile.gender,
    lifestyle: profile.lifestyle,
    garments,
    season,
    overlay: profile.matrixOverlay,
    limit: 4,
  });

  if (ranked.length === 0) {
    return { ok: true, plan: null, stateKey, provider: "none" };
  }

  const provider = getAIProvider();
  try {
    const plan = await provider.recommendEssentials({
      profile: toProfileSnapshot(profile),
      closet: toClosetSnapshot(garments),
      season,
      overlay: profile.matrixOverlay,
      candidates: ranked.map((c) => ({
        slotId: c.slot.id,
        reasons: c.reasons,
        compatibleOwnedCount: c.compatibleOwnedCount,
      })),
      locale,
    });
    return { ok: true, plan, stateKey, provider: provider.name };
  } catch (err) {
    console.error("[generateRecommendationsAction] ai", err);
    if (err instanceof AIError && err.code in t.labelErrors) {
      return { ok: false, error: t.labelErrors[err.code] };
    }
    return { ok: false, error: t.gaps.recommendFailed };
  }
}
