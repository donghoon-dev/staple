/**
 * Client-side downscale, rotate & crop for AI requests and private storage (ADR 0010):
 * longest edge ≤ 1280px, JPEG ≤ 900 KB. Keeps uploads under the 1 MB Server Action limit.
 */
export const AI_IMAGE_MAX_EDGE = 1280;
export const AI_IMAGE_MAX_BYTES = 900 * 1024;
const ROTATE_WORK_MAX_EDGE = 2560;

/** Clockwise 90-degree rotation steps (0 = 0°, 1 = 90°, 2 = 180°, 3 = 270°). */
export type QuarterTurns = 0 | 1 | 2 | 3;

export function nextQuarterTurn(turns: QuarterTurns): QuarterTurns {
  return ((turns + 1) % 4) as QuarterTurns;
}

export function rotatedDimensions(
  width: number,
  height: number,
  turns: QuarterTurns,
): { width: number; height: number } {
  return turns % 2 === 1 ? { width: height, height: width } : { width, height };
}

/** Normalized crop rectangle in 0..1 image coordinates. */
export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const FULL_CROP: CropRect = { x: 0, y: 0, width: 1, height: 1 };

export function clampCropRect(rect: CropRect, minSize = 0.08): CropRect {
  const width = Math.min(1, Math.max(minSize, rect.width));
  const height = Math.min(1, Math.max(minSize, rect.height));
  const x = Math.min(1 - width, Math.max(0, rect.x));
  const y = Math.min(1 - height, Math.max(0, rect.y));
  return { x, y, width, height };
}

async function encodeCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= AI_IMAGE_MAX_BYTES) return blob;
  }
  throw new Error("Photo is too large even after compression.");
}

export async function loadImageBlob(source: Blob | string): Promise<Blob> {
  if (typeof source !== "string") return source;
  // Bypass non-CORS <img> cache entries on iOS Safari/WebKit when fetching signed storage URLs.
  const r = await fetch(source, { mode: "cors", cache: "no-store" });
  if (!r.ok) throw new Error("Couldn't load photo for cropping.");
  return r.blob();
}

function drawRotatedCanvas(bitmap: ImageBitmap, turns: QuarterTurns, maxEdge: number): HTMLCanvasElement {
  const { width: rotW, height: rotH } = rotatedDimensions(bitmap.width, bitmap.height, turns);
  const scale = Math.min(1, maxEdge / Math.max(rotW, rotH));
  const w = Math.max(1, Math.round(rotW * scale));
  const h = Math.max(1, Math.round(rotH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  ctx.translate(w / 2, h / 2);
  ctx.rotate((turns * Math.PI) / 2);
  const drawW = turns % 2 === 1 ? h : w;
  const drawH = turns % 2 === 1 ? w : h;
  ctx.drawImage(bitmap, -drawW / 2, -drawH / 2, drawW, drawH);
  return canvas;
}

export async function downscaleForAI(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // Undecodable here (e.g. some HEIC on desktop browsers): send as-is if small enough.
    if (file.size <= AI_IMAGE_MAX_BYTES) return file;
    throw new Error("This photo format can't be processed in this browser. Try a JPEG or a screenshot.");
  }

  try {
    const canvas = drawRotatedCanvas(bitmap, 0, AI_IMAGE_MAX_EDGE);
    return await encodeCanvas(canvas);
  } finally {
    bitmap.close();
  }
}

/** Render a rotated JPEG preview blob for the interactive crop stage so normalized 0..1 coordinates match exactly. */
export async function renderRotatedPreview(
  source: Blob | string,
  turns: QuarterTurns,
): Promise<Blob> {
  const blob = await loadImageBlob(source);
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = drawRotatedCanvas(bitmap, turns, AI_IMAGE_MAX_EDGE);
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!out) throw new Error("Couldn't rotate this photo.");
    return out;
  } finally {
    bitmap.close();
  }
}

/**
 * Rotate (by clockwise 90° steps) and crop a local Blob/File or CORS-enabled image URL
 * to `crop` (0..1 in the rotated coordinate space), then downscale to ≤1280px JPEG.
 */
export async function cropImageForAI(
  source: Blob | string,
  crop: CropRect,
  turns: QuarterTurns = 0,
): Promise<Blob> {
  const blob = await loadImageBlob(source);
  const bitmap = await createImageBitmap(blob);

  try {
    const safe = clampCropRect(crop);
    const srcSurface: CanvasImageSource =
      turns === 0 ? bitmap : drawRotatedCanvas(bitmap, turns, ROTATE_WORK_MAX_EDGE);
    const srcW = srcSurface instanceof HTMLCanvasElement ? srcSurface.width : bitmap.width;
    const srcH = srcSurface instanceof HTMLCanvasElement ? srcSurface.height : bitmap.height;

    const sx = Math.round(safe.x * srcW);
    const sy = Math.round(safe.y * srcH);
    const sw = Math.max(1, Math.min(srcW - sx, Math.round(safe.width * srcW)));
    const sh = Math.max(1, Math.min(srcH - sy, Math.round(safe.height * srcH)));

    const scale = Math.min(1, AI_IMAGE_MAX_EDGE / Math.max(sw, sh));
    const outW = Math.max(1, Math.round(sw * scale));
    const outH = Math.max(1, Math.round(sh * scale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available");

    ctx.drawImage(srcSurface, sx, sy, sw, sh, 0, 0, outW, outH);
    return await encodeCanvas(canvas);
  } finally {
    bitmap.close();
  }
}
