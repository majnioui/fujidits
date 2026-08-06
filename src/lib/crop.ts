/** Crop rect in image-relative coordinates (top-left origin, 0..1). */
export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Centered crop rect covering ~85% of the frame at a given aspect (w/h). Null aspect = free 90% box. */
export function centeredCrop(imgW: number, imgH: number, aspect: number | null): CropRect {
  if (!aspect) return { x: 0.05, y: 0.05, w: 0.9, h: 0.9 };
  const imgA = imgW / imgH;
  let w: number;
  let h: number;
  if (imgA > aspect) {
    h = imgH * 0.85;
    w = h * aspect;
  } else {
    w = imgW * 0.85;
    h = w / aspect;
  }
  return { x: (imgW - w) / 2 / imgW, y: (imgH - h) / 2 / imgH, w: w / imgW, h: h / imgH };
}

export function isFullFrame(r: CropRect): boolean {
  return r.x < 0.001 && r.y < 0.001 && r.w > 0.998 && r.h > 0.998;
}
