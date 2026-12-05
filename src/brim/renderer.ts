import {FULLSCREEN_VERT, fullscreenTriangle, linkAsync, uniforms} from './lib/gl';
import {BAG, type Drink, type VesselKey} from './content';
import {GLASS_FRAG} from './shaders';
import {frame, type Baked} from './vessel';

export const CAM = {tan: Math.tan((19 * Math.PI) / 360), elev: (9 * Math.PI) / 180};
const KEY = norm([-0.55, 0.72, -0.42]); // toward the key light: shadows fall right and forward
const MENISCUS = 0.11;
const LAYER_SOFT = 0.38;

export interface Scene {
  baked: Baked;
  drink: Drink;
  level: number;
  tilt: [number, number];
  time: number;
  wetY: number;
  fill: number;
}

function norm(v: number[]): [number, number, number] {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
}
/** R = Ry·Rz in row-major order; uploaded as a column-major mat3 that is Rᵀ, i.e. world → local. */
function rot(rz: number, ry: number) {
  const [cz, sz, cy, sy] = [Math.cos(rz), Math.sin(rz), Math.cos(ry), Math.sin(ry)];
  return [cy * cz, -cy * sz, sy, sz, cz, 0, -sy * cz, sy * sz, cy];
}
const apply = (R: number[], v: number[]) => [0, 1, 2].map((i) => R[3 * i] * v[0] + R[3 * i + 1] * v[1] + R[3 * i + 2] * v[2]);
const add = (a: number[], b: number[]) => a.map((x, i) => x + b[i]);

const POUCH_R = rot(BAG.pouch.rz, BAG.pouch.ry);
const TAG_R = rot(BAG.tag.rz, BAG.tag.ry);
const STRING = new Float32Array([
  ...add(BAG.pouch.c, apply(POUCH_R, [0, BAG.pouch.half[1] - 0.08, 0])),
  ...BAG.over[0],
  ...BAG.over[1],
  ...add(BAG.tag.c, apply(TAG_R, [0, BAG.tag.half[1] - 0.12, 0])),
]);

/** One WebGL2 context: draws the live glass into its canvas and thumbnails into 2D canvases. */
export class GlassRenderer {
  private gl: WebGL2RenderingContext | null;
  private prog: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private tex = new Map<VesselKey, WebGLTexture>();
  private fbo: {fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number} | null = null;
  private bg: [number, number, number];
  /**
   * Resolves once the glass shader has compiled in the background (false: no WebGL2 or it failed). It is big —
   * around ten seconds the first time on some Windows GPUs — and a blocking compile froze the whole browser.
   */
  readonly ready: Promise<boolean>;

  constructor(
    private canvas: HTMLCanvasElement,
    bgHex: string,
  ) {
    this.bg = [1, 3, 5].map((i) => (parseInt(bgHex.slice(i, i + 2), 16) / 255) ** 2.2) as [number, number, number];
    this.gl = canvas.getContext('webgl2', {antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false});
    const gl = this.gl;
    if (!gl) {
      this.ready = Promise.resolve(false);
      return;
    }
    this.vao = fullscreenTriangle(gl);
    this.ready = linkAsync(gl, FULLSCREEN_VERT, GLASS_FRAG, ['aPos'], 'brim glass').then((prog) => {
      if (!prog || gl.isContextLost()) return false;
      this.prog = prog;
      this.u = uniforms(gl, prog, [
        'uRes', 'uCam', 'uTgt', 'uTan', 'uSdf', 'uDom', 'uP', 'uNP', 'uBmin', 'uBmax', 'uHand', 'uHand2', 'uLevel',
        'uFloorY', 'uTilt', 'uMen', 'uLiqA', 'uAlbA', 'uLiqB', 'uAlbB', 'uLayer', 'uFizz', 'uTime', 'uBag', 'uPouchC',
        'uPouchM', 'uPouchB', 'uTagC', 'uTagM', 'uTagB', 'uStr', 'uStrR', 'uBg', 'uKey', 'uSS',
      ]);
      return true;
    });
  }

  /** Ready to draw (the program has compiled). */
  get ok() {
    return !!(this.gl && this.prog);
  }

  private texFor(b: Baked) {
    const gl = this.gl!;
    let t = this.tex.get(b.key);
    if (t) return t;
    t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, b.w, b.h, 0, gl.RG, gl.FLOAT, b.field);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.tex.set(b.key, t);
    return t;
  }

  private target(w: number, h: number) {
    const gl = this.gl!;
    if (this.fbo && this.fbo.w === w && this.fbo.h === h) return this.fbo;
    if (this.fbo) {
      gl.deleteFramebuffer(this.fbo.fb);
      gl.deleteTexture(this.fbo.tex);
    }
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    this.fbo = {fb, tex, w, h};
    return this.fbo;
  }

  private setup(s: Scene, w: number, h: number, ss: number, fill: number) {
    const gl = this.gl!;
    const u = this.u;
    const b = s.baked;
    const d = s.drink;
    gl.useProgram(this.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texFor(b));
    gl.uniform1i(u.uSdf, 0);
    gl.uniform2f(u.uRes, w, h);
    const f = frame(b, w / h, CAM.tan, CAM.elev, fill);
    gl.uniform3f(u.uCam, ...f.cam);
    gl.uniform3f(u.uTgt, ...f.target);
    gl.uniform1f(u.uTan, CAM.tan);
    gl.uniform4f(u.uDom, ...b.dom);
    gl.uniform2fv(u.uP, b.glass);
    gl.uniform1i(u.uNP, b.glass.length / 2);
    gl.uniform3f(u.uBmin, ...b.bmin);
    gl.uniform3f(u.uBmax, ...b.bmax);
    const H = b.v.handle;
    gl.uniform4f(u.uHand, H?.x ?? 0, H?.y ?? 0, H?.hw ?? 1, H?.hh ?? 1);
    gl.uniform4f(u.uHand2, H?.corner ?? 0, H?.rod ?? 0, H?.clip ?? 0, H ? 1 : 0);
    gl.uniform1f(u.uLevel, s.level);
    gl.uniform1f(u.uFloorY, b.floorY);
    gl.uniform2f(u.uTilt, ...s.tilt);
    gl.uniform1f(u.uMen, MENISCUS);
    const lo = d.lower ?? d.liquid;
    gl.uniform4f(u.uLiqA, ...d.liquid.abs, d.liquid.scat);
    gl.uniform3f(u.uAlbA, ...d.liquid.alb);
    gl.uniform4f(u.uLiqB, ...lo.abs, lo.scat);
    gl.uniform3f(u.uAlbB, ...lo.alb);
    gl.uniform2f(u.uLayer, b.floorY + (d.split ?? 0) * (s.level - b.floorY), d.lower ? LAYER_SOFT : 0);
    gl.uniform2f(u.uFizz, d.fizz ?? 0, d.bead ? 1 : 0);
    gl.uniform1f(u.uTime, s.time);
    gl.uniform2f(u.uBag, b.v.bag ? 1 : 0, s.wetY);
    gl.uniform3f(u.uPouchC, ...BAG.pouch.c);
    gl.uniformMatrix3fv(u.uPouchM, false, POUCH_R);
    gl.uniform3f(u.uPouchB, ...BAG.pouch.half);
    gl.uniform3f(u.uTagC, ...BAG.tag.c);
    gl.uniformMatrix3fv(u.uTagM, false, TAG_R);
    gl.uniform3f(u.uTagB, ...BAG.tag.half);
    gl.uniform3fv(u.uStr, STRING);
    gl.uniform1f(u.uStrR, BAG.string);
    gl.uniform3f(u.uBg, ...this.bg);
    gl.uniform3f(u.uKey, ...KEY);
    gl.uniform1i(u.uSS, ss);
    gl.bindVertexArray(this.vao);
  }

  /** Draw into the canvas. `scale` < 1 renders smaller into a framebuffer and stretches it up (while dragging). */
  draw(s: Scene, ss: 1 | 2, scale = 1) {
    const gl = this.gl;
    if (!gl || !this.prog) return;
    const W = this.canvas.width;
    const H = this.canvas.height;
    if (scale >= 1) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      this.setup(s, W, H, ss, s.fill);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }
    const w = Math.max(2, Math.round(W * scale));
    const h = Math.max(2, Math.round(H * scale));
    const t = this.target(w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.viewport(0, 0, w, h);
    this.setup(s, w, h, ss, s.fill);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.fb);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Render a square thumbnail and copy it into a 2D canvas. */
  thumb(s: Scene, out: HTMLCanvasElement, px: number) {
    const gl = this.gl;
    if (!gl || !this.prog) return;
    const t = this.target(px, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.viewport(0, 0, px, px);
    this.setup(s, px, px, 2, 0.9);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const buf = new Uint8Array(px * px * 4);
    gl.readPixels(0, 0, px, px, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    out.width = px;
    out.height = px;
    const ctx = out.getContext('2d')!;
    const img = ctx.createImageData(px, px);
    for (let y = 0; y < px; y++) img.data.set(buf.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4);
    ctx.putImageData(img, 0, 0);
  }

  dispose() {
    const gl = this.gl;
    if (!gl) return;
    this.tex.forEach((t) => gl.deleteTexture(t));
    if (this.fbo) {
      gl.deleteFramebuffer(this.fbo.fb);
      gl.deleteTexture(this.fbo.tex);
    }
    if (this.prog) gl.deleteProgram(this.prog);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
