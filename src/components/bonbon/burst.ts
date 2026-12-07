import {FULLSCREEN_VERT, fullscreenTriangle, link, uniforms} from '../../lib/gl';

/**
 * Light out of the pack (device px, y down, premultiplied):
 *   leak   while tearing: rainbow wisps rising off the torn part of the cut (uOpen = how far along it is)
 *   burst  when it opens: a fan of wavy rainbow ribbons shoots up out of the mouth, detaches and flies off,
 *          with a white flash at the mouth (uBurst = seconds since, < 0 = none)
 * Every ribbon holds the whole spectrum across its width, like a stack of candy-striped streamers.
 */
export const RAINBOW_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uMouth;
uniform float uW;
uniform float uOpen;
uniform float uBurst;
uniform float uTime;
uniform float uDpr;
out vec4 o;

vec3 rainbow(float u) {
  vec3 c = clamp(abs(mod(u * 0.84 * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return mix(c, vec3(1.0), 0.12);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 d = p - uMouth;
  d.y = -d.y;
  vec3 col = vec3(0.0);
  float a = 0.0;
  float px = uDpr;

  // Leak: wisps rising off the torn length of the cut.
  if (uOpen > 0.0 && uBurst < 0.0) {
    float u = (p.x - (uMouth.x - 0.5 * uW)) / uW;
    float v = d.y;
    float torn = (1.0 - smoothstep(uOpen - 0.06, uOpen, u)) * smoothstep(-0.02, 0.03, u);
    float hgt = (26.0 + 30.0 * uOpen) * px * (0.55 + 0.45 * sin(u * 23.0 + uTime * 6.0));
    float k = torn * smoothstep(-4.0 * px, 2.0 * px, v) * (1.0 - smoothstep(0.0, hgt, v));
    float hue = fract(u * 5.0 + sin(v * 0.06 / px - uTime * 9.0 + u * 30.0) * 0.08);
    col = rainbow(hue);
    a = k * 0.9;
    float core = torn * exp(-abs(v) / (3.0 * px)) * 0.9;
    col = mix(col, vec3(1.0), core / max(a + core, 1e-3));
    a = max(a, core);
  }

  // Burst: the fan.
  if (uBurst >= 0.0) {
    float t = uBurst;
    float r = length(d);
    float th = atan(d.y, max(abs(d.x), 1e-4) * sign(d.x + 1e-4));
    const float T0 = 0.42;
    const float T1 = 2.72;
    const float N = 11.0;
    float dTh = (T1 - T0) / N;
    float k = floor((th - T0) / dTh);
    float wob = (9.0 * px / max(r, 1.0)) * sin(r * 0.055 / px - t * 15.0 + k * 1.7);
    float u = (th + wob - T0) / dTh;
    float inFan = smoothstep(T0 - 0.06, T0 + 0.02, th + wob) * (1.0 - smoothstep(T1 - 0.02, T1 + 0.06, th + wob));
    float reach = 1500.0 * px * (1.0 - pow(1.0 - min(t / 0.6, 1.0), 3.0));
    float tail = max(0.0, t - 0.4) * 1300.0 * px;
    float body = smoothstep(tail, tail + 90.0 * px, r) * (1.0 - smoothstep(reach - 140.0 * px, reach, r));
    float fade = 1.0 - smoothstep(0.9, 1.7, t);
    float ka = inFan * body * fade * smoothstep(0.0, 30.0 * px, r);
    col = rainbow(fract(u));
    a = ka * 0.95;
    float flash = exp(-r / (70.0 * px)) * (1.0 - smoothstep(0.0, 0.5, t)) * 1.2;
    col = mix(col, vec3(1.0), clamp(flash / max(a + flash, 1e-3), 0.0, 1.0));
    a = clamp(max(a, flash), 0.0, 1.0);
  }
  o = vec4(col * a, a);
}
`;

export class Rainbow {
  private gl: WebGL2RenderingContext | null;
  private prog: WebGLProgram | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private vao: WebGLVertexArrayObject | null = null;
  private clean = true;

  constructor(private canvas: HTMLCanvasElement) {
    this.gl = canvas.getContext('webgl2', {premultipliedAlpha: true, alpha: true, antialias: false});
    const gl = this.gl;
    if (!gl) return;
    this.prog = link(gl, FULLSCREEN_VERT, RAINBOW_FRAG, ['aPos'], 'bonbon-rainbow');
    if (!this.prog) return;
    this.u = uniforms(gl, this.prog, ['uRes', 'uMouth', 'uW', 'uOpen', 'uBurst', 'uTime', 'uDpr']);
    this.vao = fullscreenTriangle(gl);
  }

  resize(w: number, h: number, dpr: number) {
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.clean = false;
  }

  /** mouth: css px; open 0..1; burst seconds (< 0 none). */
  draw(mouth: [number, number], packW: number, open: number, burst: number, time: number, dpr: number) {
    const gl = this.gl;
    if (!gl || !this.prog) return;
    const idle = open <= 0 && burst < 0;
    if (idle && this.clean) return;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.clean = idle;
    if (idle) return;
    gl.useProgram(this.prog);
    gl.uniform2f(this.u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u.uMouth, mouth[0] * dpr, mouth[1] * dpr);
    gl.uniform1f(this.u.uW, packW * dpr);
    gl.uniform1f(this.u.uOpen, open);
    gl.uniform1f(this.u.uBurst, burst);
    gl.uniform1f(this.u.uTime, time);
    gl.uniform1f(this.u.uDpr, dpr);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  destroy() {
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

const COLORS = ['#ff4f8b', '#ffd23f', '#3ddc97', '#4f8cff', '#b06bff', '#ff8a3d', '#ffffff', '#7ee8fa'];

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  flip: number;
  vf: number;
  w: number;
  h: number;
  color: string;
  shape: number; // 0 slip, 1 dot, 2 squiggle
  sway: number;
}

/** Confetti: flat bits that flutter (flip about their long axis), sway and drift down. */
export class Confetti {
  private ctx: CanvasRenderingContext2D;
  private bits: Bit[] = [];
  private w = 0;
  private h = 0;
  private dpr = 1;
  private seed = 99;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  private rnd() {
    this.seed = (this.seed * 16807) % 2147483647;
    return (this.seed - 1) / 2147483646;
  }

  resize(w: number, h: number, dpr: number) {
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }

  get alive() {
    return this.bits.length > 0;
  }

  burst(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (this.rnd() - 0.5) * 2.3;
      const sp = 500 + this.rnd() * 1100;
      const shape = this.rnd() < 0.62 ? 0 : this.rnd() < 0.6 ? 1 : 2;
      this.bits.push({
        x: x + (this.rnd() - 0.5) * 60,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        rot: this.rnd() * 6.28,
        vr: (this.rnd() - 0.5) * 14,
        flip: this.rnd() * 6.28,
        vf: 6 + this.rnd() * 10,
        w: shape === 1 ? 5 + this.rnd() * 3 : 5 + this.rnd() * 4,
        h: shape === 1 ? 0 : 9 + this.rnd() * 8,
        color: COLORS[Math.floor(this.rnd() * COLORS.length)],
        shape,
        sway: this.rnd() * 6.28,
      });
    }
  }

  step(dt: number, t: number) {
    for (const b of this.bits) {
      const drag = Math.exp(-(b.vy > 0 ? 2.6 : 1.4) * dt);
      b.vx *= drag;
      b.vy = b.vy * drag + 1250 * dt;
      b.vy = Math.min(b.vy, 260);
      b.x += (b.vx + Math.sin(t * 3 + b.sway) * 40) * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
      b.flip += b.vf * dt;
    }
    this.bits = this.bits.filter((b) => b.y < this.h + 40);
  }

  draw() {
    const {ctx} = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    for (const b of this.bits) {
      const f = Math.cos(b.flip);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.scale(1, Math.abs(f) * 0.85 + 0.15);
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.75 + 0.25 * Math.abs(f);
      if (b.shape === 1) {
        ctx.beginPath();
        ctx.arc(0, 0, b.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.shape === 0) {
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      } else {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.quadraticCurveTo(-3, -5, 0, 0);
        ctx.quadraticCurveTo(3, 5, 6, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  clear() {
    this.bits = [];
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}