export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Local 0..1 progress of t through the window [a, b]. */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeOutBack = (t: number, s = 1.70158) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;

/** Damped spring integrated with semi-implicit Euler; sub-steps keep stiff springs stable on slow frames. */
export class Spring {
  x: number;
  v = 0;
  target: number;
  stiffness: number;
  damping: number;

  constructor(x = 0, stiffness = 170, damping = 20) {
    this.x = x;
    this.target = x;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  step(dt: number) {
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = (this.target - this.x) * this.stiffness - this.v * this.damping;
      this.v += a * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}
export const easeInOutSine = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
