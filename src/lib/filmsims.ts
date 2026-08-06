export type Vec3 = [number, number, number];

/** Parametric grade for one film simulation. Neutral values reproduce the source frame. */
export interface GradeParams {
  exposure: number; // EV stops
  contrast: number; // -1 flat .. +1 hard
  blackPoint: number; // >0 crushes blacks, <0 lifts
  whitePoint: number; // 1 = neutral
  saturation: number; // 1 = neutral
  vibrance: number; // smart saturation, -1..1
  temperature: number; // -1 cool .. +1 warm
  tint: number; // -1 magenta .. +1 green
  shadowTint: Vec3; // additive cast in shadows
  highlightTint: Vec3; // additive cast in highlights
  channelMix: number[]; // 9 numbers, row-major: out channel <- in r,g,b
  monochrome: number; // 0 or 1
  monoTint: Vec3; // multiplies the luma for mono sims
  grain: number; // 0..1
  grainScale: number; // noise frequency — lower = larger clumps
  vignette: number; // 0..1
  fxBlue: number; // Color Chrome FX Blue 0..1
}

export interface FilmSim {
  id: string;
  index: string;
  name: string;
  short: string;
  description: string;
  params: GradeParams;
}

const IDENTITY_MIX = [1, 0, 0, 0, 1, 0, 0, 0, 1];

function base(): GradeParams {
  return {
    exposure: 0,
    contrast: 0,
    blackPoint: 0,
    whitePoint: 1,
    saturation: 1,
    vibrance: 0,
    temperature: 0,
    tint: 0,
    shadowTint: [0, 0, 0],
    highlightTint: [0, 0, 0],
    channelMix: IDENTITY_MIX,
    monochrome: 0,
    monoTint: [1, 1, 1],
    grain: 0,
    grainScale: 0.71,
    vignette: 0,
    fxBlue: 0,
  };
}

function sim(
  id: string,
  index: string,
  name: string,
  short: string,
  description: string,
  params: Partial<GradeParams>,
): FilmSim {
  return { id, index, name, short, description, params: { ...base(), ...params } };
}

export const FILM_SIMS: FilmSim[] = [
  sim("provia", "01", "Provia", "STD", "The reference slide film. Balanced color, honest contrast.", {
    contrast: 0.18,
    saturation: 1.06,
    vibrance: 0.05,
    grain: 0.06,
  }),
  sim("velvia", "02", "Velvia", "VIVID", "Hyper-saturated slide film. Landscapes catch fire.", {
    contrast: 0.42,
    saturation: 1.5,
    vibrance: 0.3,
    blackPoint: 0.012,
    temperature: 0.06,
    channelMix: [1, 0, 0, 0, 1.05, 0.02, 0.02, 0, 1.06],
    shadowTint: [-0.01, 0, 0.02],
    grain: 0.08,
    vignette: 0.12,
  }),
  sim("astia", "03", "Astia", "SOFT", "Soft contrast and gentle saturation. Kind to skin.", {
    contrast: -0.12,
    saturation: 1.08,
    vibrance: 0.1,
    temperature: 0.03,
    highlightTint: [0.02, 0.012, 0],
    grain: 0.05,
  }),
  sim("classic-chrome", "04", "Classic Chrome", "CCHR", "Muted documentary color. Cyan shadows, quiet reds.", {
    contrast: 0.22,
    saturation: 0.55,
    vibrance: -0.1,
    blackPoint: 0.012,
    temperature: -0.03,
    channelMix: [1.02, 0.03, 0, 0, 0.98, 0, 0, 0, 0.94],
    shadowTint: [0, 0.015, 0.025],
    grain: 0.16,
    vignette: 0.08,
  }),
  sim("reala-ace", "05", "Reala Ace", "REAL", "Faithful color with a harder edge. The newest film in the pack.", {
    contrast: 0.24,
    saturation: 0.98,
    vibrance: 0.03,
    blackPoint: 0.008,
    temperature: -0.01,
    grain: 0.06,
  }),
  sim("pro-neg-hi", "06", "Pro Neg. Hi", "PNH", "Portrait negative with a touch of bite.", {
    contrast: 0.26,
    saturation: 0.95,
    blackPoint: 0.008,
    temperature: -0.015,
    grain: 0.08,
  }),
  sim("pro-neg-std", "07", "Pro Neg. Std", "PNS", "Flat, neutral, studio-soft. A clean negative.", {
    contrast: 0.1,
    saturation: 0.9,
    temperature: -0.01,
    grain: 0.07,
  }),
  sim("classic-neg", "08", "Classic Neg.", "CNEG", "Superia snapshot color. Hard light, warm skin, crushed blacks.", {
    contrast: 0.5,
    saturation: 0.78,
    blackPoint: 0.02,
    temperature: 0.02,
    channelMix: [1.04, 0.02, 0, 0.01, 1, 0, 0, 0.02, 0.92],
    shadowTint: [-0.005, 0.01, 0.02],
    highlightTint: [0.035, 0.02, -0.01],
    grain: 0.2,
    vignette: 0.1,
  }),
  sim("nostalgic-neg", "09", "Nostalgic Neg.", "NNEG", "Amber highlights and lifted blacks. 1970s haze.", {
    contrast: 0.02,
    saturation: 0.88,
    blackPoint: -0.02,
    temperature: 0.09,
    shadowTint: [0.01, 0, 0.015],
    highlightTint: [0.05, 0.03, -0.02],
    grain: 0.18,
  }),
  sim("acros", "10", "Acros", "ACRO", "Black and white with rich blacks and silver grain.", {
    monochrome: 1,
    monoTint: [1.0, 0.99, 0.97],
    contrast: 0.38,
    blackPoint: 0.015,
    grain: 0.25,
  }),
  sim("monochrome", "11", "Monochrome", "MONO", "Straight black and white. No drama, no apology.", {
    monochrome: 1,
    monoTint: [1, 1, 1],
    contrast: 0.15,
    grain: 0.1,
  }),
  sim("sepia", "12", "Sepia", "SEPI", "Warm archive brown. A print left in the sun.", {
    monochrome: 1,
    monoTint: [1.05, 0.93, 0.72],
    contrast: 0.12,
    grain: 0.12,
  }),
  sim("eterna", "13", "Eterna", "CINE", "Cinema negative. Low contrast, held-back color.", {
    contrast: -0.22,
    saturation: 0.62,
    blackPoint: -0.025,
    temperature: -0.04,
    shadowTint: [0, 0.01, 0.02],
    grain: 0.12,
  }),
  sim("eterna-bb", "14", "Eterna Bleach Bypass", "BBYP", "Silver left in the emulsion. Desaturated grit.", {
    contrast: 0.5,
    saturation: 0.32,
    blackPoint: 0.02,
    temperature: -0.05,
    shadowTint: [0, 0.008, 0.02],
    grain: 0.22,
    vignette: 0.12,
  }),
];

export const DEFAULT_SIM_ID = "provia";

export function getSim(id: string): FilmSim {
  return FILM_SIMS.find((s) => s.id === id) ?? FILM_SIMS[0];
}
