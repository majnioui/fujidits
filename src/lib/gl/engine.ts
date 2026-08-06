import { FRAGMENT_SRC, VERTEX_SRC } from "./shaders";
import type { GradeParams } from "../filmsims";

/** Crop rect in texture UV space: x, y, w, h with origin at top-left. */
export type CropUV = { x: number; y: number; w: number; h: number } | null;

export interface RenderOptions {
  crop: CropUV;
  strength: number; // 0..1, 0 shows the original frame
  seed: number; // grain seed, stable per photo
  split: number; // split-view divider x in UV space, 0 = off
}

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not create shader");
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile failed: ${log}`);
  }
  return shader;
}

/** Row-major 3x3 -> column-major Float32Array for uniformMatrix3fv. */
function toColumnMajor(rows: number[]): Float32Array {
  const m = new Float32Array(9);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      m[c * 3 + r] = rows[r * 3 + c];
    }
  }
  return m;
}

export class GradeEngine {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private texture: WebGLTexture | null = null;
  private uniforms = new Map<string, WebGLUniformLocation | null>();
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl", {
      preserveDrawingBuffer: true,
      premultipliedAlpha: false,
    });
    if (!gl) throw new Error("WebGL is not available in this browser");
    this.gl = gl;

    const vert = compile(gl, gl.VERTEX_SHADER, VERTEX_SRC);
    const frag = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
    const program = gl.createProgram();
    if (!program) throw new Error("Could not create GL program");
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Program link failed: ${gl.getProgramInfoLog(program)}`);
    }
    this.program = program;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  }

  private u(name: string): WebGLUniformLocation | null {
    if (!this.uniforms.has(name)) {
      this.uniforms.set(name, this.gl.getUniformLocation(this.program, name));
    }
    return this.uniforms.get(name) ?? null;
  }

  /** Upload the source frame. Downscale outside this class if needed. */
  setImage(source: TexImageSource): void {
    const gl = this.gl;
    if (this.texture) gl.deleteTexture(this.texture);
    const texture = gl.createTexture();
    if (!texture) throw new Error("Could not create texture");
    this.texture = texture;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  /** Render the current texture with a grade into the bound canvas. */
  render(p: GradeParams, opts: RenderOptions): void {
    const gl = this.gl;
    if (!this.texture) return;

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);

    const crop = opts.crop ?? { x: 0, y: 0, w: 1, h: 1 };
    gl.uniform4f(this.u("u_crop"), crop.x, crop.y, crop.w, crop.h);
    gl.uniform1f(this.u("u_strength"), opts.strength);
    gl.uniform1f(this.u("u_exposure"), p.exposure);
    gl.uniform1f(this.u("u_contrast"), p.contrast);
    gl.uniform1f(this.u("u_black"), p.blackPoint);
    gl.uniform1f(this.u("u_white"), p.whitePoint);
    gl.uniform1f(this.u("u_saturation"), p.saturation);
    gl.uniform1f(this.u("u_vibrance"), p.vibrance);
    gl.uniform1f(this.u("u_temperature"), p.temperature);
    gl.uniform1f(this.u("u_tint"), p.tint);
    gl.uniform3fv(this.u("u_shadowTint"), p.shadowTint);
    gl.uniform3fv(this.u("u_highlightTint"), p.highlightTint);
    gl.uniformMatrix3fv(this.u("u_channelMix"), false, toColumnMajor(p.channelMix));
    gl.uniform1f(this.u("u_monochrome"), p.monochrome);
    gl.uniform3fv(this.u("u_monoTint"), p.monoTint);
    gl.uniform1f(this.u("u_grain"), p.grain);
    gl.uniform1f(this.u("u_grainScale"), p.grainScale);
    gl.uniform1f(this.u("u_vignette"), p.vignette);
    gl.uniform1f(this.u("u_fxBlue"), p.fxBlue);
    gl.uniform1f(this.u("u_split"), opts.split);
    gl.uniform2f(this.u("u_resolution"), this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u("u_seed"), opts.seed);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  dispose(): void {
    const ext = this.gl.getExtension("WEBGL_lose_context");
    ext?.loseContext();
  }
}
