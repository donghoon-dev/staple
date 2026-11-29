/**
 * Canonical Essentials Matrix v1 — typed mirror of docs/product/essentials-matrix.md.
 *
 * RULES
 * - Slot IDs are IMMUTABLE once any garment references them via `essential_slot_id`.
 *   Add new slots with new IDs; never rename or renumber existing ones.
 * - Any change here must be reflected in docs/product/essentials-matrix.md in the same commit
 *   (and vice versa). `src/data/essentials-matrix.test.ts` guards slot counts.
 */

export type Gender = "male" | "female";
export type Season = "spring" | "summer" | "fall" | "winter";
export type SlotTier = 1 | 2;
export const SLOT_CATEGORIES = [
  "outerwear",
  "tops",
  "bottoms",
  "skirts_dresses",
  "footwear",
] as const;
export type SlotCategory = (typeof SLOT_CATEGORIES)[number];

export const SEASONS = ["spring", "summer", "fall", "winter"] as const satisfies readonly Season[];
const ALL: Season[] = ["spring", "summer", "fall", "winter"];

export interface EssentialSlotDef {
  /** Immutable slot ID, e.g. `M-OUT-01`. */
  id: string;
  gender: Gender;
  tier: SlotTier;
  category: SlotCategory;
  item: string;
  /** Primary / recommended colors (lowercase). */
  colors: readonly string[];
  /** Alternate colors shown in parentheses in the doc. */
  altColors: readonly string[];
  fabric: string;
  seasons: readonly Season[];
  /** Verbatim season label from the doc (preserves nuance like "Deep Winter"). */
  seasonLabel: string;
  tip: string;
}

export const ESSENTIALS_MATRIX = [
  // ───────────── Men · Tier 1 (14) ─────────────
  {
    id: "M-OUT-01", gender: "male", tier: 1, category: "outerwear",
    item: "Unstructured Single-Breasted Blazer",
    colors: ["navy"], altColors: ["charcoal"],
    fabric: "Hopsack wool / wool blend / cotton twill",
    seasons: ["spring", "fall"], seasonLabel: "Spring, Fall",
    tip: "Instantly sharpens tees, knits, or shirts without feeling like a stiff suit",
  },
  {
    id: "M-OUT-02", gender: "male", tier: 1, category: "outerwear",
    item: "Minimal Blouson / Harrington Jacket",
    colors: ["beige", "navy"], altColors: ["black"],
    fabric: "High-density cotton gabardine / matte nylon blend",
    seasons: ["spring", "fall"], seasonLabel: "Spring, Fall",
    tip: "Clean waist-length everyday outer for commuting and weekends",
  },
  {
    id: "M-OUT-03", gender: "male", tier: 1, category: "outerwear",
    item: "Balmacaan or Single Chesterfield Coat",
    colors: ["charcoal", "navy"], altColors: ["black"],
    fabric: "80%+ wool melton or wool-cashmere blend",
    seasons: ["winter"], seasonLabel: "Winter",
    tip: "Defines 80% of winter silhouette; knee-grazing length stays timeless",
  },
  {
    id: "M-OUT-04", gender: "male", tier: 1, category: "outerwear",
    item: "Matte Minimal Down Puffer",
    colors: ["black", "charcoal"], altColors: ["dark navy"],
    fabric: "Matte nylon/poly shell + duck/goose down",
    seasons: ["winter"], seasonLabel: "Deep Winter",
    tip: "Avoid glossy finishes and loud chest logos for longevity",
  },
  {
    id: "M-TOP-01", gender: "male", tier: 1, category: "tops",
    item: "Heavyweight Plain Crewneck T-Shirt",
    colors: ["white", "black"], altColors: ["heather grey"],
    fabric: "16–20s combed cotton (opaque weight)",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Foundation for solo wear and layering; check for a dense ribbed collar",
  },
  {
    id: "M-TOP-02", gender: "male", tier: 1, category: "tops",
    item: "Long-Sleeve Cotton Tee",
    colors: ["white", "charcoal"], altColors: ["navy"],
    fabric: "Midweight cotton jersey",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "Standalone transitional top and clean base layer under knits/sweatshirts",
  },
  {
    id: "M-TOP-03", gender: "male", tier: 1, category: "tops",
    item: "Oxford Cloth Button-Down Shirt (OCBD)",
    colors: ["white", "light blue"], altColors: [],
    fabric: "Structured oxford cotton",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Ages gracefully with natural wrinkles; bridges denim, chinos, and slacks",
  },
  {
    id: "M-TOP-04", gender: "male", tier: 1, category: "tops",
    item: "Fine-Gauge Crewneck Sweater",
    colors: ["charcoal", "navy"], altColors: ["ivory"],
    fabric: "Merino wool / cashmere blend (cotton knit in spring)",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "More refined than a sweatshirt while remaining effortless",
  },
  {
    id: "M-TOP-05", gender: "male", tier: 1, category: "tops",
    item: "Plain Crewneck Sweatshirt",
    colors: ["heather grey"], altColors: ["navy", "black"],
    fabric: "Loopback French terry cotton (unbrushed preferred)",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "Dependable relaxed weekend staple",
  },
  {
    id: "M-BOT-01", gender: "male", tier: 1, category: "bottoms",
    item: "Dark Indigo Jeans (Raw / One-Wash)",
    colors: ["dark indigo"], altColors: [],
    fabric: "Rigid or low-stretch 12–14oz cotton denim",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Clean, fade-free dark denim that can substitute for smart-casual trousers",
  },
  {
    id: "M-BOT-02", gender: "male", tier: 1, category: "bottoms",
    item: "Medium-Wash Straight Jeans",
    colors: ["medium blue"], altColors: [],
    fabric: "100% cotton or 1–2% elastane denim",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Balances both dark and light tops effortlessly",
  },
  {
    id: "M-BOT-03", gender: "male", tier: 1, category: "bottoms",
    item: "Classic Chino Trousers",
    colors: ["beige", "khaki-beige"], altColors: ["navy"],
    fabric: "High-density cotton twill",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "Pairs naturally with navy, white, grey, and olive tops",
  },
  {
    id: "M-BOT-04", gender: "male", tier: 1, category: "bottoms",
    item: "Tailored Wool-Blend Trousers (Slacks)",
    colors: ["black", "charcoal"], altColors: [],
    fabric: "Wool-blend with subtle drape & crease retention",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Cleans up proportions immediately across casual and smart settings",
  },
  {
    id: "M-SHO-01", gender: "male", tier: 1, category: "footwear",
    item: "Minimal Low-Top Sneakers",
    colors: ["white"], altColors: ["black"],
    fabric: "Smooth full-grain leather or heavyweight canvas",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Unbranded court silhouette works from tailored slacks to jeans",
  },

  // ───────────── Men · Tier 2 (8) ─────────────
  {
    id: "M-OUT-05", gender: "male", tier: 2, category: "outerwear",
    item: "V-Neck or Crewneck Cardigan",
    colors: ["navy", "black", "dark brown"], altColors: [],
    fabric: "Merino wool or cotton-wool blend",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "Indoor temperature control and winter mid-layer under coats",
  },
  {
    id: "M-OUT-06", gender: "male", tier: 2, category: "outerwear",
    item: "Trench Coat or Mac Coat",
    colors: ["beige", "khaki"], altColors: [],
    fabric: "Water-repellent cotton gabardine",
    seasons: ["spring", "fall"], seasonLabel: "Spring, Fall",
    tip: "Long transitional outer layer for rain, wind, and office wear",
  },
  {
    id: "M-TOP-06", gender: "male", tier: 2, category: "tops",
    item: "Knit Polo or Pique Polo Shirt",
    colors: ["navy", "black", "ivory"], altColors: [],
    fabric: "High-twist cotton knit, viscose blend, or cotton pique",
    seasons: ["summer"], seasonLabel: "Summer",
    tip: "Elevated warm-weather alternative when a plain tee feels too casual",
  },
  {
    id: "M-TOP-07", gender: "male", tier: 2, category: "tops",
    item: "Long-Sleeve Linen / Cotton-Linen Shirt",
    colors: ["white", "beige", "navy"], altColors: [],
    fabric: "100% linen or cotton-linen blend",
    seasons: ["summer"], seasonLabel: "Summer",
    tip: "Breathable summer layer (worn with rolled sleeves) for sun & A/C",
  },
  {
    id: "M-TOP-08", gender: "male", tier: 2, category: "tops",
    item: "Half-Zip Knit or Mock-Neck/Turtleneck",
    colors: ["black", "ivory", "charcoal"], altColors: [],
    fabric: "Soft merino wool / cashmere blend",
    seasons: ["winter"], seasonLabel: "Winter",
    tip: "Warm winter inner under blazers and coats (mock/half-zip flatters shorter necks)",
  },
  {
    id: "M-BOT-05", gender: "male", tier: 2, category: "bottoms",
    item: "Above-the-Knee Chino / Matte Nylon Shorts",
    colors: ["navy", "beige", "black"], altColors: [],
    fabric: "Cotton twill or matte taslan nylon",
    seasons: ["summer"], seasonLabel: "Summer",
    tip: "Clean tailored knee-skimming length avoids looking sloppy",
  },
  {
    id: "M-BOT-06", gender: "male", tier: 2, category: "bottoms",
    item: "Cream / Ecru or Light Grey Trousers",
    colors: ["cream", "ecru", "light grey"], altColors: [],
    fabric: "Heavyweight cotton denim or wool slacks",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Breaks up heavy dark-colored wardrobes instantly",
  },
  {
    id: "M-SHO-02", gender: "male", tier: 2, category: "footwear",
    item: "Leather Derby Shoes or Penny Loafers",
    colors: ["black", "dark brown"], altColors: [],
    fabric: "Calfskin leather or suede",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Grounds smart-casual, office, and formal-adjacent outfits",
  },

  // ───────────── Women · Tier 1 (16) ─────────────
  {
    id: "W-OUT-01", gender: "female", tier: 1, category: "outerwear",
    item: "Tailored Single-Breasted Blazer",
    colors: ["black", "navy"], altColors: ["beige", "charcoal"],
    fabric: "Wool blend / structured twill",
    seasons: ["spring", "fall"], seasonLabel: "Spring, Fall",
    tip: "Pulls together a tee + jeans immediately; aim for a natural semi-relaxed shoulder",
  },
  {
    id: "W-OUT-02", gender: "female", tier: 1, category: "outerwear",
    item: "Classic Trench or Mid-Length Mac Coat",
    colors: ["beige"], altColors: ["navy", "black"],
    fabric: "Crisp cotton gabardine",
    seasons: ["spring", "fall"], seasonLabel: "Spring, Fall",
    tip: "Iconic transitional outer; petite frames often shine in knee/mid-thigh lengths",
  },
  {
    id: "W-OUT-03", gender: "female", tier: 1, category: "outerwear",
    item: "Handmade / Single-Breasted Wool Coat",
    colors: ["black", "camel", "charcoal"], altColors: [],
    fabric: "80–90%+ wool or wool-cashmere",
    seasons: ["winter"], seasonLabel: "Winter",
    tip: "Winter centerpiece; clean straight silhouette with optional waist belt",
  },
  {
    id: "W-OUT-04", gender: "female", tier: 1, category: "outerwear",
    item: "Matte Short/Mid Down Puffer",
    colors: ["black", "ivory"], altColors: ["taupe", "charcoal"],
    fabric: "Matte shell + goose/duck down",
    seasons: ["winter"], seasonLabel: "Deep Winter",
    tip: "Cold-weather workhorse; clean baffling without shiny finish",
  },
  {
    id: "W-OUT-05", gender: "female", tier: 1, category: "outerwear",
    item: "Fine Crewneck or V-Neck Cardigan",
    colors: ["black", "ivory"], altColors: ["grey", "navy"],
    fabric: "Fine merino wool / combed cotton knit",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Works buttoned-up as a standalone knit top or draped/layered year-round",
  },
  {
    id: "W-TOP-01", gender: "female", tier: 1, category: "tops",
    item: "Opaque Crewneck / Boatneck Short-Sleeve Tee",
    colors: ["white", "black"], altColors: [],
    fabric: "Combed cotton or cotton-modal blend",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Base of countless outfits; prioritize non-sheer density and neat shoulder seams",
  },
  {
    id: "W-TOP-02", gender: "female", tier: 1, category: "tops",
    item: "Slim-to-Regular Long-Sleeve Cotton Tee",
    colors: ["white", "black", "breton stripe"], altColors: [],
    fabric: "Soft cotton jersey or Tencel-cotton",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "Essential transitional standalone and layering base",
  },
  {
    id: "W-TOP-03", gender: "female", tier: 1, category: "tops",
    item: "Crisp Poplin or Oxford Button-Up Shirt",
    colors: ["white", "light blue"], altColors: [],
    fabric: "High-density cotton poplin or oxford",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Worn tucked, half-tucked, open over a tank/tee, or layered under sweaters",
  },
  {
    id: "W-TOP-04", gender: "female", tier: 1, category: "tops",
    item: "Fine-Gauge Crewneck or V-Neck Sweater",
    colors: ["ivory", "grey", "black"], altColors: [],
    fabric: "Merino wool / cashmere blend",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "Dense, smooth knit texture elevates simple trousers and skirts",
  },
  {
    id: "W-TOP-05", gender: "female", tier: 1, category: "tops",
    item: "Minimal Drape Blouse",
    colors: ["ivory", "off-white"], altColors: [],
    fabric: "Silk, triacetate, or matte crepe poly",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Softer, dressier counterpart to a crisp shirt for office and dinner settings",
  },
  {
    id: "W-BOT-01", gender: "female", tier: 1, category: "bottoms",
    item: "Straight or Semi-Wide Medium-Wash Jeans",
    colors: ["medium blue"], altColors: [],
    fabric: "Rigid or low-stretch cotton denim",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Clean wash without distressing stays polished across seasons",
  },
  {
    id: "W-BOT-02", gender: "female", tier: 1, category: "bottoms",
    item: "Dark Indigo or Washed Black Jeans",
    colors: ["dark indigo", "washed black"], altColors: [],
    fabric: "Cotton denim",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Grounds casual looks with a sleeker, quieter tone",
  },
  {
    id: "W-BOT-03", gender: "female", tier: 1, category: "bottoms",
    item: "High-Waisted Tailored Wide/Straight Slacks",
    colors: ["black"], altColors: ["charcoal", "cream"],
    fabric: "Fluid wool blend / poly-rayon suiting",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Elongates the leg line and anchors both sneakers and loafers",
  },
  {
    id: "W-BOT-04", gender: "female", tier: 1, category: "bottoms",
    item: "Cream / Beige Cotton Chino or Ecru Pants",
    colors: ["ivory", "beige"], altColors: [],
    fabric: "High-density cotton twill",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "Brightens dark outerwear and heavy winter knits effortlessly",
  },
  {
    id: "W-DRS-01", gender: "female", tier: 1, category: "skirts_dresses",
    item: "Midi A-Line or Straight Skirt",
    colors: ["black", "charcoal"], altColors: ["ivory satin", "champagne satin"],
    fabric: "Wool blend, cotton twill, or matte-sheen satin",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Below-the-knee midi length pairs seamlessly with knits, tees, and blazers",
  },
  {
    id: "W-SHO-01", gender: "female", tier: 1, category: "footwear",
    item: "Minimal White Sneakers & Classic Loafers/Flats",
    colors: ["white", "black"], altColors: [],
    fabric: "Smooth leather",
    seasons: ALL, seasonLabel: "All Seasons",
    tip: "Dual everyday foundation covering relaxed casual and polished settings (white sneakers + black loafers or ballet flats)",
  },

  // ───────────── Women · Tier 2 (9) ─────────────
  {
    id: "W-OUT-06", gender: "female", tier: 2, category: "outerwear",
    item: "Collarless Tweed / Boucle Short Jacket",
    colors: ["black", "navy", "ivory"], altColors: [],
    fabric: "Wool boucle / structured tweed",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "Bridges formal occasions and casual denim mix-and-match",
  },
  {
    id: "W-OUT-07", gender: "female", tier: 2, category: "outerwear",
    item: "Minimal Leather Blouson or Suede Jacket",
    colors: ["black", "espresso brown"], altColors: [],
    fabric: "Lambskin, quality vegan leather, or suede",
    seasons: ["spring", "fall"], seasonLabel: "Spring, Fall",
    tip: "Adds timeless texture contrast over simple cotton and knit basics",
  },
  {
    id: "W-TOP-06", gender: "female", tier: 2, category: "tops",
    item: "Fine Turtleneck or Mock-Neck Layering Knit",
    colors: ["black", "ivory", "charcoal"], altColors: [],
    fabric: "Fine merino wool or wool-Tencel blend",
    seasons: ["winter"], seasonLabel: "Winter",
    tip: "Warm, sleek base layer under shirts, blazers, dresses, and coats",
  },
  {
    id: "W-TOP-07", gender: "female", tier: 2, category: "tops",
    item: "Linen Shirt or Short-Sleeve Summer Knit",
    colors: ["white", "beige", "navy"], altColors: [],
    fabric: "100% linen or high-twist breathable cotton knit",
    seasons: ["summer"], seasonLabel: "Summer",
    tip: "Polished warm-weather alternative to basic jersey tees",
  },
  {
    id: "W-TOP-08", gender: "female", tier: 2, category: "tops",
    item: "Plain Crewneck Sweatshirt",
    colors: ["heather grey", "navy", "ivory"], altColors: [],
    fabric: "Structured French terry cotton",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "Off-duty comfort that also pairs cleanly over midi skirts or slacks",
  },
  {
    id: "W-DRS-02", gender: "female", tier: 2, category: "skirts_dresses",
    item: "Minimal Midi Dress (Shirt Dress or Clean Shift)",
    colors: ["black", "navy"], altColors: [],
    fabric: "Crisp cotton, wool crepe, or triacetate",
    seasons: ["spring", "fall", "winter"], seasonLabel: "Spring, Fall, Winter",
    tip: "Zero-decision one-piece solution for busy mornings and dressier events",
  },
  {
    id: "W-BOT-05", gender: "female", tier: 2, category: "bottoms",
    item: "Tailored Bermuda / Mid-Thigh Shorts",
    colors: ["black", "beige", "white"], altColors: [],
    fabric: "Cotton twill or linen blend",
    seasons: ["summer"], seasonLabel: "Summer",
    tip: "Tailored waistband and modest length keep summer outfits refined",
  },
  {
    id: "W-SHO-02", gender: "female", tier: 2, category: "footwear",
    item: "Low-Heel Leather Ankle Boots (3–5cm)",
    colors: ["black", "dark brown"], altColors: [],
    fabric: "Smooth calfskin or lambskin",
    seasons: ["fall", "winter"], seasonLabel: "Fall, Winter",
    tip: "Classic cold-weather anchor under long coats, straight jeans, and midi skirts",
  },
  {
    id: "W-SHO-03", gender: "female", tier: 2, category: "footwear",
    item: "Minimal Leather Strap Sandals or Slingbacks",
    colors: ["black", "tan", "ivory"], altColors: [],
    fabric: "Leather",
    seasons: ["spring", "summer"], seasonLabel: "Spring, Summer",
    tip: "Breathable warm-weather staple for both casual and office wear",
  },
] as const satisfies readonly EssentialSlotDef[];

export type EssentialSlot = (typeof ESSENTIALS_MATRIX)[number];
export type EssentialSlotId = EssentialSlot["id"];

export const ESSENTIAL_SLOT_IDS = ESSENTIALS_MATRIX.map((s) => s.id) as [
  EssentialSlotId,
  ...EssentialSlotId[],
];

const SLOT_BY_ID: ReadonlyMap<string, EssentialSlot> = new Map(
  ESSENTIALS_MATRIX.map((s) => [s.id, s]),
);

export function isEssentialSlotId(value: string): value is EssentialSlotId {
  return SLOT_BY_ID.has(value);
}

export function getSlot(id: EssentialSlotId): EssentialSlot {
  return SLOT_BY_ID.get(id)!;
}

export function getSlotsFor(gender: Gender, tier?: SlotTier): EssentialSlot[] {
  return ESSENTIALS_MATRIX.filter(
    (s) => s.gender === gender && (tier === undefined || s.tier === tier),
  );
}

/**
 * High-rotation base tees are excluded from the Duplicate Warning rule
 * (essentials-matrix.md §4.2).
 */
export const DUPLICATE_EXEMPT_SLOT_IDS: readonly EssentialSlotId[] = ["M-TOP-01", "W-TOP-01"];
