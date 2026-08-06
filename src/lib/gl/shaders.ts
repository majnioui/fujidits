export const VERTEX_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;

void main() {
  /* Textures upload unflipped (row 0 = image top), so flip V here instead of
     relying on UNPACK_FLIP_Y_WEBGL — it is ignored for ImageBitmap in some browsers. */
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const FRAGMENT_SRC = `
precision highp float;

varying vec2 v_uv;

uniform sampler2D u_image;
uniform vec4 u_crop;          /* x, y, w, h in texture UV space (origin top-left) */
uniform float u_strength;     /* 0 = original frame */

uniform float u_exposure;     /* EV stops */
uniform float u_contrast;     /* -1 flat .. +1 hard S-curve */
uniform float u_black;        /* black point */
uniform float u_white;        /* white point */
uniform float u_saturation;
uniform float u_vibrance;
uniform float u_temperature;  /* -1 cool .. +1 warm */
uniform float u_tint;         /* -1 magenta .. +1 green */
uniform vec3 u_shadowTint;
uniform vec3 u_highlightTint;
uniform mat3 u_channelMix;
uniform float u_monochrome;
uniform vec3 u_monoTint;
uniform float u_grain;
uniform float u_vignette;
uniform vec2 u_resolution;
uniform float u_seed;

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec2 uv = u_crop.xy + v_uv * u_crop.zw;
  vec3 src = texture2D(u_image, uv).rgb;
  vec3 c = src;

  /* exposure */
  c *= exp2(u_exposure);

  /* white balance */
  c += vec3(u_temperature * 0.10, u_temperature * 0.012, -u_temperature * 0.10);
  c += vec3(-u_tint, u_tint, -u_tint) * 0.05;

  /* channel mixer (hue shifts per sim) */
  c = clamp(u_channelMix * c, 0.0, 1.0);

  /* black / white point */
  c = clamp((c - u_black) / max(u_white - u_black, 0.001), 0.0, 1.0);

  /* contrast — filmic S-curve, negative values flatten toward mid */
  vec3 s = c * c * (3.0 - 2.0 * c);
  c = mix(c, s, clamp(u_contrast, 0.0, 1.0));
  c = mix(c, vec3(0.5), clamp(-u_contrast, 0.0, 1.0) * 0.45);

  /* split tone */
  float l = luma(c);
  c += u_shadowTint * (1.0 - smoothstep(0.0, 0.45, l));
  c += u_highlightTint * smoothstep(0.55, 1.0, l);

  /* vibrance — protects already-saturated channels */
  float lv = luma(c);
  vec3 dv = c - lv;
  float curSat = clamp(length(dv) * 2.2, 0.0, 1.0);
  c += dv * u_vibrance * (1.0 - curSat);

  /* saturation */
  c = mix(vec3(luma(c)), c, u_saturation);

  /* monochrome conversions (Acros / Monochrome / Sepia) */
  vec3 mono = vec3(luma(c)) * u_monoTint;
  c = mix(c, mono, u_monochrome);

  /* vignette */
  vec2 p = v_uv - 0.5;
  p.x *= u_resolution.x / max(u_resolution.y, 1.0);
  float vig = smoothstep(0.95, 0.35, length(p));
  c *= mix(1.0, vig, u_vignette);

  /* blend with original */
  c = mix(src, c, u_strength);

  /* grain — denser in shadows, like silver halide */
  float n = fract(sin(dot(gl_FragCoord.xy * 0.71 + u_seed, vec2(12.9898, 78.233))) * 43758.5453);
  float gm = 1.0 - luma(c) * 0.6;
  c += (n - 0.5) * u_grain * u_strength * 0.35 * gm;

  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;
