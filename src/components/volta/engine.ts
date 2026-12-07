import {Spring, clamp, easeOutBack, easeOutCubic, lerp, seg} from '../../lib/motion';
import {prefersReducedMotion, watchVisible} from '../../lib/useNear';

/** One slice of the ring: `value` sizes it, `shown` is what the copy says (defaults to value). */
export interface VoltaSlice {
  name: string;
  value: number;
  shown?: number;
  color: string;
  icon: string;
}
export interface VoltaData {
  slices: VoltaSlice[];
  totalLabel: string;
  unit: string;
  total?: number;
}
export const fmt = (n: number) => Math.round(n).toLocaleString('pt-BR');

// Everything below is in card px at --u = 1 (the card is CARD.w × CARD.h); angles are radians clockwise from 12 o'clock.
const CARD = {w: 400, h: 430};
const RING = {cx: 200, cy: 236, r: 124, t: 46, start: 3.65, gap: 0.05, dotBelow: 0.065}; // dotBelow: share under which a slice is a dot
const PAD = {x: 0, top: 0, bottom: 0}; // no section label or hint inside the app
const HOVER = {grow: 0.11, thin: 0.1, stretch: 0.2}; // thickness ±, and × t added to each end of the hovered slice
const PULL = {follow: 0.55, reach: 0.6, sigma: 0.95}; // share of the pointer offset the surface follows, max offset × t, falloff × t
const WOB = {hz: [3.1, 4.3, 5.6], modes: [2, 3, 5], zeta: 0.16, kick: 0.045, drift: [0.9, -1.3, 1.7]}; // normal wobble, kick × t
const BAND = [0.95, 0.85]; // hit band inside / outside the centreline, × t
const INTRO = {delay: 0.12, stagger: 0.06, dur: 0.62, count: 1.0};
const LABEL = {font: 13, icon: 19, inset: 0.04}; // amount size, icon size, how far both sit in from the caps (× t)
const STEP = 3.5; // contour sample spacing
const SWAP = {stagger: 42, out: 400}; // ms between new digits, ms before an old layer is dropped
const GREY: RGB = [238, 231, 222];
const INK: RGB = [30, 26, 29];
const INK_DIM: RGB = [172, 162, 158];
const MAX_DPR = 2;
const FONT = 'Outfit, ui-sans-serif, sans-serif';

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, t: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const px = (th: number, r: number) => [RING.cx + r * Math.sin(th), RING.cy - r * Math.cos(th)];

interface Mode {
  x: number;
  v: number;
  ph: number;
}
interface Slice {
  h0: number; // rest half-span of the centreline (0 = a dot)
  rest: number; // rest centre angle
  rgb: RGB;
  icon: Path2D;
  label: string;
  labelW: number;
  grow: Spring;
  dim: Spring;
  ox: Spring;
  oy: Spring;
  qx: number; // where the pull is anchored (nearest centreline point to the pointer)
  qy: number;
  wob: Mode[];
  c: number; // live layout
  h: number;
  t: number;
  intro: number;
}

export class VoltaEngine {
  private root: HTMLElement;
  private card: HTMLElement;
  private cv: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cap: HTMLElement;
  private num: HTMLElement;
  private live: HTMLElement;
  private keys: HTMLButtonElement[];
  private s: Slice[];
  private data: VoltaData;
  private total: number;
  private onPin?: (i: number) => void;
  private onOpen?: (i: number) => void;

  private u = 1;
  private dpr = 1;
  private hover = -1;
  private focusKey = -1;
  private focusRing = false;
  private pinned = -1;
  private active = -2; // -2 = nothing shown yet
  private ptr = {x: 0, y: 0};
  private numStr = '';
  private introT = -1;
  private counted = false;
  private pts: number[] = [];

  private raf = 0;
  private last = 0;
  private visible = false;
  private alive = true;
  private reduced = prefersReducedMotion();
  private cleanups: (() => void)[] = [];

  constructor(root: HTMLElement, data: VoltaData, onPin?: (i: number) => void, onOpen?: (i: number) => void) {
    this.root = root;
    this.data = data;
    this.onPin = onPin;
    this.onOpen = onOpen;
    const SLICES = data.slices;
    const sizeTotal = SLICES.reduce((a, s) => a + s.value, 0);
    this.total = data.total ?? SLICES.reduce((a, s) => a + (s.shown ?? s.value), 0);
    const q = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
    this.card = q('.vo-card');
    this.cv = q<HTMLCanvasElement>('.vo-cv');
    this.ctx = this.cv.getContext('2d')!;
    this.cap = q('.vo-cap');
    this.num = q('.vo-num');
    this.live = q('.vo-live');
    this.keys = [...root.querySelectorAll<HTMLButtonElement>('.vo-key')];

    // rest layout: every slice is its caps + a share of what is left of the circle, dots below RING.dotBelow
    const T = RING.t / RING.r;
    const over = SLICES.map((sl) => Math.max(0, sl.value - RING.dotBelow * sizeTotal));
    const room = Math.PI * 2 - SLICES.length * (T + RING.gap);
    const sum = over.reduce((a, b) => a + b, 0);
    const k = sum > 0 ? room / sum : 0; // nothing above the dot share: every slice is a dot
    let at = RING.start;
    this.s = SLICES.map((sl, i) => {
      const h0 = (over[i] * k) / 2;
      const rest = at + h0 + T / 2;
      at += 2 * h0 + T + RING.gap;
      return {
        h0,
        rest,
        rgb: hex(sl.color),
        icon: new Path2D(sl.icon),
        label: fmt(sl.shown ?? sl.value),
        labelW: 0,
        grow: new Spring(0, 260, 17),
        dim: new Spring(0, 220, 30),
        ox: new Spring(0, 170, 12),
        oy: new Spring(0, 170, 12),
        qx: 0,
        qy: 0,
        wob: WOB.modes.map((_, m) => ({x: 0, v: 0, ph: m * 2.1})),
        c: rest,
        h: h0,
        t: RING.t,
        intro: 0,
      };
    });

    this.setMid(-1, false);
    this.bind();
    this.fit();
    const ro = new ResizeObserver(() => this.fit());
    ro.observe(root);
    this.cleanups.push(() => ro.disconnect());
    this.cleanups.push(
      watchVisible(
        root,
        (v) => {
          this.visible = v;
          if (v && this.introT < 0) this.introT = 0;
          if (v) this.start();
        },
        0.1,
      ),
    );
    // the amounts are drawn into the canvas: measure and redraw once the font is in
    document.fonts?.load(`600 ${LABEL.font}px Outfit`).then(() => {
      if (!this.alive) return;
      this.measure();
      this.start();
    });
    this.measure();
  }

  destroy() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.cleanups.forEach((f) => f());
  }

  /** Pin a slice from outside (or -1 to clear). */
  pin(i: number) {
    this.pinned = i;
    this.keys.forEach((k, j) => k.setAttribute('aria-pressed', String(this.pinned === j)));
    this.onPin?.(this.pinned);
    this.start();
  }

  private measure() {
    this.ctx.font = `600 ${LABEL.font}px ${FONT}`;
    this.s.forEach((sl) => (sl.labelW = this.ctx.measureText(sl.label).width));
  }

  private bind() {
    const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, ev: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      el.addEventListener(ev, fn as EventListener);
      this.cleanups.push(() => el.removeEventListener(ev, fn as EventListener));
    };
    const local = (e: PointerEvent | MouseEvent) => {
      const r = this.card.getBoundingClientRect();
      // the app may zoom the page (--fz): read the real scale from the box
      const z = r.width / (CARD.w * this.u) || 1;
      return {x: (e.clientX - r.left) / (this.u * z), y: (e.clientY - r.top) / (this.u * z)};
    };
    on(this.card, 'pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      this.ptr = local(e);
      this.hover = this.hit(this.ptr.x, this.ptr.y);
      this.card.style.cursor = this.hover >= 0 ? 'pointer' : '';
      this.start();
    });
    on(this.card, 'pointerleave', () => {
      this.hover = -1;
      this.start();
    });
    on(this.card, 'click', (e) => {
      if ((e.target as HTMLElement).closest('.vo-key, .vo-go')) return;
      const p = local(e);
      const i = this.hit(p.x, p.y);
      this.ptr = p;
      if (i >= 0 && i === this.pinned && this.onOpen) return this.onOpen(i); // a second tap on the pinned slice opens it
      this.pin(i >= 0 ? i : -1);
    });
    this.keys.forEach((b, i) => {
      on(b, 'focus', () => {
        this.focusKey = i;
        this.focusRing = b.matches(':focus-visible');
        this.start();
      });
      on(b, 'blur', () => {
        if (this.focusKey === i) this.focusKey = -1;
        this.focusRing = false;
        this.start();
      });
      on(b, 'click', () => (this.pinned === i && this.onOpen ? this.onOpen(i) : this.pin(i)));
      on(b, 'keydown', (e) => {
        const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (d) {
          e.preventDefault();
          this.keys[(i + d + this.keys.length) % this.keys.length].focus();
        } else if (e.key === 'Escape') {
          this.pin(-1);
          b.blur();
        }
      });
    });
  }

  /** Which slice the point is over: the slices + their shares of the gaps tile the circle, inside the hit band. */
  private hit(x: number, y: number) {
    const dx = x - RING.cx;
    const dy = y - RING.cy;
    const r = Math.hypot(dx, dy);
    if (r < RING.r - BAND[0] * RING.t || r > RING.r + BAND[1] * RING.t) return -1;
    const a = Math.atan2(dx, -dy);
    let best = -1;
    let bd = Infinity;
    this.s.forEach((sl, i) => {
      const d = Math.abs(wrap(a - sl.c)) - (sl.h + sl.t / 2 / RING.r);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }

  private fit() {
    const r = this.root.getBoundingClientRect();
    const z = (this.root.offsetWidth && r.width / this.root.offsetWidth) || 1; // page zoom, if any
    const W = Math.max(1, this.root.offsetWidth || r.width);
    const H = Math.max(1, this.root.offsetHeight || r.height);
    const u = clamp(Math.min((W - 2 * PAD.x) / CARD.w, (H - PAD.top - PAD.bottom) / CARD.h), 0.55, 1.35);
    this.u = u;
    this.root.style.setProperty('--u', `${u}`);
    this.root.style.setProperty('--top', `${PAD.top + Math.max(0, (H - PAD.top - PAD.bottom - CARD.h * u) / 2)}px`);
    this.dpr = Math.min(MAX_DPR * 1.5, (window.devicePixelRatio || 1) * z);
    const w = Math.round(CARD.w * u * this.dpr);
    const h = Math.round(CARD.h * u * this.dpr);
    if (this.cv.width !== w || this.cv.height !== h) {
      this.cv.width = w;
      this.cv.height = h;
    }
    // the keyboard targets sit on the slices' rest centres
    this.s.forEach((sl, i) => {
      const [x, y] = px(sl.rest, RING.r);
      this.keys[i].style.setProperty('--x', `${x}`);
      this.keys[i].style.setProperty('--y', `${y}`);
    });
    this.start();
  }

  private start() {
    if (!this.raf && this.alive && this.visible) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (!this.alive || !this.visible) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    let moving = false;

    // intro: slices grow in one after another, the total counts up
    if (this.introT >= 0 && this.introT < 9) {
      this.introT = this.reduced ? 9 : this.introT + dt;
      moving = this.introT < INTRO.delay + this.s.length * INTRO.stagger + INTRO.dur + 0.2;
      if (!this.counted) {
        const c = easeOutCubic(seg(this.introT, INTRO.delay, INTRO.delay + INTRO.count));
        if (this.active === -1) this.setNumNow(fmt(this.total * c));
        if (c >= 1) this.counted = true;
      }
    }
    this.s.forEach((sl, i) => {
      const p = this.reduced ? 1 : seg(this.introT, INTRO.delay + i * INTRO.stagger, INTRO.delay + i * INTRO.stagger + INTRO.dur);
      if (sl.intro < 1 && p >= 1) this.kick(sl, 0.6);
      sl.intro = p;
    });

    const act = this.hover >= 0 ? this.hover : this.focusKey >= 0 ? this.focusKey : this.pinned;
    if (act !== this.active) {
      const prev = this.active;
      if (prev >= 0) this.kick(this.s[prev], 0.5);
      if (act >= 0) this.kick(this.s[act], 1);
      this.active = act;
      if (prev !== -2) this.setMid(act, !this.reduced);
    }

    // springs: the active slice grows, the rest thin and go grey; the active one leans toward the pointer
    for (let i = 0; i < this.s.length; i++) {
      const sl = this.s[i];
      sl.grow.target = act === i ? 1 : 0;
      sl.dim.target = act >= 0 && act !== i ? 1 : 0;
      const byPtr = this.hover === i;
      if (byPtr) {
        const a = clamp(wrap(Math.atan2(this.ptr.x - RING.cx, RING.cy - this.ptr.y) - sl.c), -sl.h, sl.h) + sl.c;
        [sl.qx, sl.qy] = px(a, RING.r);
        let ox = this.ptr.x - sl.qx;
        let oy = this.ptr.y - sl.qy;
        const m = Math.hypot(ox, oy);
        const lim = PULL.reach * RING.t;
        if (m > lim) {
          ox *= lim / m;
          oy *= lim / m;
        }
        sl.ox.target = ox;
        sl.oy.target = oy;
      } else {
        sl.ox.target = 0;
        sl.oy.target = 0;
      }
      for (const sp of [sl.grow, sl.dim, sl.ox, sl.oy]) {
        sp.step(dt);
        if (Math.abs(sp.v) > 1e-3 || Math.abs(sp.x - sp.target) > 1e-3) moving = true;
      }
      sl.wob.forEach((w, m) => {
        const om = WOB.hz[m] * Math.PI * 2;
        const n = Math.ceil(dt * 120);
        for (let k = 0; k < n; k++) {
          w.v += (-om * om * w.x - 2 * WOB.zeta * om * w.v) * (dt / n);
          w.x += w.v * (dt / n);
        }
        w.ph += WOB.drift[m] * dt;
        if (Math.abs(w.x) > 2e-4 || Math.abs(w.v) > 2e-3) moving = true;
      });
    }

    this.layout();
    this.draw();
    if (moving) this.start();
  };

  private kick(sl: Slice, amt: number) {
    if (this.reduced) return;
    sl.wob.forEach((w, m) => {
      w.v += WOB.kick * amt * WOB.hz[m] * Math.PI * 2 * (Math.random() < 0.5 ? -1 : 1) * (0.6 + 0.4 * Math.random());
    });
  }

  /** Sizes from the springs, then the slices are laid round the circle with equal gaps, anchored on the active one. */
  private layout() {
    const R = RING.r;
    const T = RING.t;
    let E = 0;
    const ext = this.s.map((sl) => {
      const t = T * (1 + HOVER.grow * sl.grow.x - HOVER.thin * sl.dim.x);
      const h = sl.h0 + (Math.max(0, sl.grow.x) * HOVER.stretch * T) / R;
      sl.t = t * easeOutBack(sl.intro, 2.2);
      sl.h = h * easeOutCubic(sl.intro);
      const e = 2 * h + t / R;
      E += e;
      return e;
    });
    const gap = Math.max(0.006, (Math.PI * 2 - E) / this.s.length);
    let at = RING.start;
    let shift = 0;
    let wsum = 0;
    const c = ext.map((e, i) => {
      const ci = at + e / 2;
      at += e + gap;
      const w = 0.2 + 3 * Math.max(0, this.s[i].grow.x);
      shift += w * (this.s[i].rest - ci);
      wsum += w;
      return ci;
    });
    this.s.forEach((sl, i) => (sl.c = c[i] + shift / wsum));
  }

  private draw() {
    const {ctx} = this;
    const k = this.u * this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const order = this.s.map((_, i) => i).sort((a, b) => this.s[a].grow.x - this.s[b].grow.x);
    for (const i of order) {
      const sl = this.s[i];
      if (sl.intro <= 0 || sl.t < 0.5) continue;
      const n = this.contour(sl);
      const P = this.pts;
      ctx.beginPath();
      ctx.moveTo(P[0], P[1]);
      for (let j = 4; j < n; j += 4) ctx.lineTo(P[j], P[j + 1]);
      ctx.closePath();
      const d = clamp(sl.dim.x);
      ctx.fillStyle = mix(sl.rgb, GREY, d);
      ctx.fill();
      if (this.focusRing && this.focusKey === i) {
        ctx.beginPath();
        for (let j = 0; j < n; j += 4) ctx[j ? 'lineTo' : 'moveTo'](P[j] + P[j + 2] * 4, P[j + 1] + P[j + 3] * 4);
        ctx.closePath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = `rgb(${INK.join(',')})`;
        ctx.stroke();
      }
      this.marks(sl, d);
    }
  }

  /** The slice's outline (x, y, nx, ny per point) with the wobble along the normals and the pull toward the pointer. */
  private contour(sl: Slice) {
    const P = this.pts;
    P.length = 0;
    const R = RING.r;
    const hw = sl.t / 2;
    const {c, h} = sl;
    const push = (x: number, y: number, nx: number, ny: number) => P.push(x, y, nx, ny);
    const edge = (r: number, from: number, to: number, out: number) => {
      const n = Math.max(1, Math.ceil((Math.abs(to - from) * r) / STEP));
      for (let k = 0; k < n; k++) {
        const th = from + ((to - from) * k) / n;
        const [x, y] = px(th, r);
        push(x, y, out * Math.sin(th), -out * Math.cos(th));
      }
    };
    const cap = (th: number, side: number) => {
      const [cx, cy] = px(th, R);
      const rx = Math.sin(th) * side;
      const ry = -Math.cos(th) * side;
      const tx = Math.cos(th) * side;
      const ty = Math.sin(th) * side;
      const n = Math.max(8, Math.ceil((Math.PI * hw) / STEP));
      for (let k = 0; k < n; k++) {
        const f = (Math.PI * k) / n;
        const dx = Math.cos(f) * rx + Math.sin(f) * tx;
        const dy = Math.cos(f) * ry + Math.sin(f) * ty;
        push(cx + hw * dx, cy + hw * dy, dx, dy);
      }
    };
    edge(R + hw, c - h, c + h, 1);
    cap(c + h, 1);
    edge(R - hw, c + h, c - h, -1);
    cap(c - h, -1);

    // arc length for the wobble phase
    const n = P.length;
    let L = 0;
    const s: number[] = [0];
    for (let j = 4; j < n; j += 4) {
      L += Math.hypot(P[j] - P[j - 4], P[j + 1] - P[j - 3]);
      s.push(L);
    }
    L += Math.hypot(P[0] - P[n - 4], P[1] - P[n - 3]);
    const {ox, oy} = sl;
    const pull = Math.abs(ox.x) + Math.abs(oy.x) > 0.01;
    const cx = sl.qx + ox.x;
    const cy = sl.qy + oy.x;
    const sig2 = 2 * (PULL.sigma * RING.t) ** 2;
    for (let j = 0, q = 0; j < n; j += 4, q++) {
      let w = 0;
      const u = (s[q] / L) * Math.PI * 2;
      for (let m = 0; m < WOB.modes.length; m++) w += sl.wob[m].x * Math.sin(WOB.modes[m] * u + sl.wob[m].ph);
      w *= RING.t;
      P[j] += P[j + 2] * w;
      P[j + 1] += P[j + 3] * w;
      if (pull) {
        const f = PULL.follow * Math.exp(-((P[j] - cx) ** 2 + (P[j + 1] - cy) ** 2) / sig2);
        P[j] += ox.x * f;
        P[j + 1] += oy.x * f;
      }
    }
    return n;
  }

  /** Icon at the clockwise cap (or the middle of a dot), amount at the other cap when the slice is long enough. */
  private marks(sl: Slice, d: number) {
    const {ctx} = this;
    const R = RING.r;
    const inset = Math.min(sl.h, (LABEL.inset * sl.t) / R);
    const ride = (th: number) => {
      let [x, y] = px(th, R);
      if (Math.abs(sl.ox.x) + Math.abs(sl.oy.x) > 0.01) {
        const f = 0.5 * PULL.follow * Math.exp(-((x - sl.qx - sl.ox.x) ** 2 + (y - sl.qy - sl.oy.x) ** 2) / (2 * (PULL.sigma * RING.t) ** 2));
        x += sl.ox.x * f;
        y += sl.oy.x * f;
      }
      return [x, y];
    };
    const ink = mix(INK, INK_DIM, d);
    const sc = clamp(sl.t / RING.t, 0, 1.15);
    const [ix, iy] = ride(sl.h0 > 0 ? sl.c + sl.h - inset : sl.c);
    const size = LABEL.icon * sc;
    ctx.save();
    ctx.translate(ix, iy);
    ctx.scale(size / 24, size / 24);
    ctx.translate(-12, -12);
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = ink;
    ctx.stroke(sl.icon);
    ctx.restore();

    // the amount needs the room between the caps for itself and half the icon
    const room = 2 * sl.h * R - sl.labelW - 0.5 * LABEL.icon - 8;
    const a = clamp(room / 14);
    if (a <= 0.01) return;
    const [lx, ly] = ride(sl.c - sl.h + inset);
    ctx.globalAlpha = a;
    ctx.font = `600 ${LABEL.font * sc}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.fillText(sl.label, lx, ly + 0.5);
    ctx.globalAlpha = 1;
  }

  /** Centre copy: label crossfades through a blur, the number swaps digit by digit (kept leading digits slide). */
  private setMid(i: number, animate: boolean) {
    const SLICES = this.data.slices;
    const {totalLabel, unit} = this.data;
    const label = i >= 0 ? SLICES[i].name : totalLabel;
    const value = i >= 0 ? SLICES[i].shown ?? SLICES[i].value : this.total;
    this.live.textContent = `${label}: ${fmt(value)}`;
    this.root.querySelector('.vo-sub')!.textContent = i >= 0 ? 'toque de novo para abrir' : unit;
    this.root.classList.toggle('is-pinned', i >= 0);

    const oldCap = this.cap.querySelector<HTMLElement>('.vo-l:not(.out)');
    const cap = document.createElement('span');
    cap.className = animate ? 'vo-l in' : 'vo-l';
    cap.textContent = label;
    this.cap.append(cap);
    if (oldCap) this.retire(oldCap, animate);

    const shown = !this.counted && i < 0 ? '0' : fmt(value);
    this.swapNum(shown, animate);
  }

  private swapNum(next: string, animate: boolean) {
    const old = this.num.querySelector<HTMLElement>('.vo-n:not(.out)');
    const prev = this.numStr;
    this.numStr = next;
    let keep = 0;
    while (animate && keep < next.length && next[keep] === prev[keep]) keep++;
    const layer = document.createElement('span');
    layer.className = 'vo-n';
    [...next].forEach((ch, j) => {
      const c = document.createElement('span');
      c.className = j >= keep && animate ? 'vo-ch in' : 'vo-ch';
      c.style.setProperty('--d', `${(j - keep) * SWAP.stagger}ms`);
      c.textContent = ch;
      layer.append(c);
    });
    this.num.append(layer);
    if (!old) return;
    if (keep) {
      const was = [...old.children].slice(0, keep).map((c) => c.getBoundingClientRect().left);
      [...layer.children].slice(0, keep).forEach((c, j) => {
        const dx = was[j] - c.getBoundingClientRect().left;
        if (Math.abs(dx) > 0.5) c.animate([{transform: `translateX(${dx}px)`}, {transform: 'none'}], {duration: 280, easing: 'cubic-bezier(.22,1,.36,1)'});
        (old.children[j] as HTMLElement).style.visibility = 'hidden';
      });
    }
    this.retire(old, animate);
  }

  private setNumNow(str: string) {
    const cur = this.num.querySelector<HTMLElement>('.vo-n:not(.out)');
    if (!cur || str === this.numStr) return;
    this.numStr = str;
    cur.replaceChildren(
      ...[...str].map((ch) => {
        const c = document.createElement('span');
        c.className = 'vo-ch';
        c.textContent = ch;
        return c;
      }),
    );
  }

  private retire(el: HTMLElement, animate: boolean) {
    if (!animate) return el.remove();
    el.classList.add('out');
    setTimeout(() => el.remove(), SWAP.out);
  }
}
