import type { GradeParams } from "./filmsims";

/** In-camera style adjustments, layered on top of the chosen film simulation.
 *  Ranges follow the real bodies: Color ±4, Tone -2..+4, WB shift ±9. */
export interface Adjustments {
  grain: 0 | 1 | 2; // off / weak / strong
  grainSize: 0 | 1; // small / large
  color: number; // -4..+4
  toneHighlight: number; // -2..+4
  toneShadow: number; // -2..+4
  wbRB: number; // -9..+9, negative blue / positive red
  wbMG: number; // -9..+9, negative magenta / positive green
  fxBlue: 0 | 1 | 2; // off / weak / strong
}

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  grain: 1,
  grainSize: 0,
  color: 0,
  toneHighlight: 0,
  toneShadow: 0,
  wbRB: 0,
  wbMG: 0,
  fxBlue: 0,
};

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

/** Layer the user's recipe on top of a sim's designed grade. */
export function mergeAdjustments(base: GradeParams, a: Adjustments): GradeParams {
  return {
    ...base,
    saturation: clamp(base.saturation * (1 + a.color * 0.045), 0, 3),
    grain: base.grain * (a.grain === 0 ? 0 : a.grain === 2 ? 1.8 : 1),
    grainScale: a.grainSize === 1 ? 0.36 : base.grainScale,
    whitePoint: clamp(base.whitePoint - a.toneHighlight * 0.012, 0.5, 1.2),
    blackPoint: base.blackPoint + a.toneShadow * 0.008,
    temperature: base.temperature + a.wbRB * 0.005,
    tint: base.tint + a.wbMG * 0.0035,
    fxBlue: a.fxBlue === 0 ? 0 : a.fxBlue === 1 ? 0.5 : 1,
  };
}

export function isDefaultAdjustments(a: Adjustments): boolean {
  return JSON.stringify(a) === JSON.stringify(DEFAULT_ADJUSTMENTS);
}
