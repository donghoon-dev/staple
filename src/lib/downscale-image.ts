/**
 * Client-side downscale & crop for AI requests and private storage (ADR 0010):
 * longest edge ≤ 1280px, JPEG ≤ 900 KB. Keeps uploads under the 1 MB Server Action limit.
 */
export const AI_IMAGE_MAX_EDGE = 1280;
export const AI_IMAGE_MAX_BYTES = 900 * 1024;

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

export async function downscaleForAI(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // Undecodable here (e.g. some HEIC on desktop browsers): send as-is if small enough.
    if (file.size <= AI_IMAGE_MAX_BYTES) return file;
    throw new Error("This photo format can't be processed in this browser. Try a JPEG or a screenshot.");
  }

  const scale = Math.min(1, AI_IMAGE_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Canvas is not available");
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return encodeCanvas(canvas);
}

/** Crop a local Blob/File or CORS-enabled image URL to `crop` (0..1) and downscale to ≤1280px JPEG. */
export async function cropImageForAI(source: Blob | string, crop: CropRect): Promise<Blob> {
  const blob =
    typeof source === "string"
      ? await fetch(source).then((r) => {
          if (!r.ok) throw new Error("Couldn't load photo for cropping.");
          return r.blob();
        })
      : source;

  const bitmap = await createImageBitmap(blob);
  const safe = clampCropRect(crop);
  const sx = Math.round(safe.x * bitmap.width);
  const sy = Math.round(safe.y * bitmap.height);
  const sw = Math.max(1, Math.min(bitmap.width - sx, Math.round(safe.width * bitmap.width)));
  const sh = Math.max(1, Math.min(bitmap.height - sy, Math.round(safe.height * bitmap.height)));

  const scale = Math.min(1, AI_IMAGE_MAX_EDGE / Math.max(sw, sh));
  const outW = Math.max(1, Math.round(sw * scale));
  const outH = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Canvas is not available");
  }
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, outW, outH);
  bitmap.close();

  return encodeCanvas(canvas);
}
