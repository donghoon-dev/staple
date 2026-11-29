/**
 * Client-side downscale for AI requests only: longest edge ≤ 1280px, JPEG q≈0.85.
 * Keeps uploads under the 1MB Server Action body limit and cuts vision tokens.
 * The *storage* pipeline (what gets persisted) is still Open Decision #5 in docs/README.md.
 */
export const AI_IMAGE_MAX_EDGE = 1280;
export const AI_IMAGE_MAX_BYTES = 900 * 1024;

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
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= AI_IMAGE_MAX_BYTES) return blob;
  }
  throw new Error("Photo is too large even after compression.");
}
