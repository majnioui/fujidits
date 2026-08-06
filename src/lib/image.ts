export interface Photo {
  bitmap: ImageBitmap;
  width: number;
  height: number;
  name: string;
  sizeKB: number;
}

/** Longest edge we ever upload to the GPU. Keeps texture memory sane on phones. */
export const MAX_TEXTURE_EDGE = 4096;

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export async function loadPhoto(file: File): Promise<Photo> {
  if (!ACCEPTED.includes(file.type)) {
    throw new Error("unsupported");
  }
  const probe = await createImageBitmap(file);
  const { width, height } = probe;

  let bitmap = probe;
  const longEdge = Math.max(width, height);
  if (longEdge > MAX_TEXTURE_EDGE) {
    const scale = MAX_TEXTURE_EDGE / longEdge;
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    bitmap = await createImageBitmap(file, {
      resizeWidth: w,
      resizeHeight: h,
      resizeQuality: "high",
    });
    probe.close();
  }

  return {
    bitmap,
    width: bitmap.width,
    height: bitmap.height,
    name: file.name.replace(/\.[^.]+$/, ""),
    sizeKB: Math.round(file.size / 1024),
  };
}

/** Relative crop (top-left origin, 0..1) -> texture UV. Texture uploads unflipped
 *  and the vertex shader flips V, so UV space is also top-left origin: identity map. */
export function cropToUV(crop: { x: number; y: number; w: number; h: number } | null) {
  if (!crop) return null;
  return { x: crop.x, y: crop.y, w: crop.w, h: crop.h };
}

export function croppedSize(
  imgW: number,
  imgH: number,
  crop: { x: number; y: number; w: number; h: number } | null,
): { w: number; h: number } {
  if (!crop) return { w: imgW, h: imgH };
  return {
    w: Math.max(1, Math.round(crop.w * imgW)),
    h: Math.max(1, Math.round(crop.h * imgH)),
  };
}

/** Fit `w x h` so the long edge equals `longEdge` (0 = keep original). */
export function fitLongEdge(w: number, h: number, longEdge: number): { w: number; h: number } {
  if (longEdge <= 0 || Math.max(w, h) <= longEdge) return { w, h };
  const scale = longEdge / Math.max(w, h);
  return { w: Math.round(w * scale), h: Math.round(h * scale) };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
