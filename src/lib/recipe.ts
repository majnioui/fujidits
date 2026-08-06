import { DEFAULT_ADJUSTMENTS } from "./adjust";
import type { Adjustments } from "./adjust";
import { getSim } from "./filmsims";

/** Recipe state encoded into the URL hash so a look can be shared as a link.
 *  Format: #r=<sim>.<strengthPct>.<grain>.<grainSize>.<color>.<toneH>.<toneS>.<wbRB>.<wbMG>.<fxBlue> */
export interface Recipe {
  simId: string;
  strength: number;
  adj: Adjustments;
}

export function encodeRecipe(r: Recipe): string {
  const a = r.adj;
  return [
    r.simId,
    Math.round(r.strength * 100),
    a.grain,
    a.grainSize,
    a.color,
    a.toneHighlight,
    a.toneShadow,
    a.wbRB,
    a.wbMG,
    a.fxBlue,
  ].join(".");
}

function num(parts: string[], i: number, min: number, max: number, fallback: number): number {
  const v = Number(parts[i]);
  if (!Number.isFinite(v)) return fallback;
  return Math.min(Math.max(Math.round(v), min), max);
}

export function decodeRecipe(hash: string): Recipe | null {
  const match = hash.match(/^#r=(.+)$/);
  if (!match) return null;
  const parts = match[1].split(".");
  if (parts.length !== 10) return null;
  const sim = getSim(parts[0]);
  if (sim.id !== parts[0]) return null; // unknown sim id
  const d = DEFAULT_ADJUSTMENTS;
  return {
    simId: sim.id,
    strength: num(parts, 1, 0, 100, 100) / 100,
    adj: {
      grain: num(parts, 2, 0, 2, d.grain) as 0 | 1 | 2,
      grainSize: num(parts, 3, 0, 1, d.grainSize) as 0 | 1,
      color: num(parts, 4, -4, 4, d.color),
      toneHighlight: num(parts, 5, -2, 4, d.toneHighlight),
      toneShadow: num(parts, 6, -2, 4, d.toneShadow),
      wbRB: num(parts, 7, -9, 9, d.wbRB),
      wbMG: num(parts, 8, -9, 9, d.wbMG),
      fxBlue: num(parts, 9, 0, 2, d.fxBlue) as 0 | 1 | 2,
    },
  };
}
