import {Spring, clamp} from '../../lib/motion';
import {prefersReducedMotion, watchVisible} from '../../lib/useNear';

/** Board thickness (px): covers, inner boards. */
export const THICK = {cover: 6, board: 2.4};
const TURN = {k: 64, d: 14.5}; // heavy boards: a little slow, no overshoot (clamped)
const LIFT = 26; // px a board rises off the stack mid-turn
const CASCADE = 110; // ms between boards when several turn at once

export type Mode = 'single' | 'spread';

/**
 * Leaves 0 … n−1 (0 = front cover) hinge on the spine at x = 0. Step s means leaves < s are turned.
 * "spread": two pages side by side, the book slides so whatever is showing stays centred (the original Quarto).
 * "single": one page fills the stage, the spine sits on its left edge and turned boards fall away to the left.
 */
export class QuartoEngine {
  private root: HTMLElement;
  private book: HTMLElement;
  private leaves: HTMLElement[];
  private ang: Spring[];
  private thick: number[];
  private mode: Mode;
  private max: number;
  private onStep?: (s: number) => void;
  step = 0;
  private pw = 300;
  private raf = 0;
  private last = 0;
  private visible = false;
  private reduced = prefersReducedMotion();
  private timers: number[] = [];
  private cleanups: (() => void)[] = [];

  constructor(root: HTMLElement, mode: Mode, start: number, onStep?: (s: number) => void) {
    this.root = root;
    this.mode = mode;
    this.onStep = onStep;
    this.book = root.querySelector('.qt-book')!;
    this.leaves = [...root.querySelectorAll<HTMLElement>('.qt-leaf')];
    this.max = this.leaves.length - 1; // the last leaf always stays down on the right
    this.ang = this.leaves.map(() => new Spring(0, TURN.k, TURN.d));
    this.thick = this.leaves.map((_, i) => (i === 0 || (mode === 'spread' && i === this.leaves.length - 1) ? THICK.cover : THICK.board));

    // swipe to turn (vertical scrolling inside a page stays native: touch-action pan-y)
    const stage = root.querySelector<HTMLElement>('.qt-stage')!;
    let x0 = 0, y0 = 0, down = false;
    const pd = (e: PointerEvent) => ((x0 = e.clientX), (y0 = e.clientY), (down = true));
    const pu = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) this.go(dx < 0 ? 1 : -1);
      else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && this.step === 0) this.go(1); // tap the closed book to open it
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') this.go(1);
      else if (e.key === 'ArrowLeft') this.go(-1);
      else return;
      e.preventDefault();
    };
    stage.addEventListener('pointerdown', pd);
    window.addEventListener('pointerup', pu);
    root.addEventListener('keydown', key);
    this.cleanups.push(() => {
      stage.removeEventListener('pointerdown', pd);
      window.removeEventListener('pointerup', pu);
      root.removeEventListener('keydown', key);
    });
    const ro = new ResizeObserver(() => this.fit());
    ro.observe(root);
    this.cleanups.push(() => ro.disconnect());
    this.cleanups.push(watchVisible(root, (v) => ((this.visible = v), v && this.kick())));

    // open straight to `start` without animating
    this.step = clamp(start, 0, this.max);
    this.ang.forEach((a, i) => (a.x = a.target = i < this.step ? 180 : 0));
    this.root.dataset.step = String(this.step);
    this.fit();
  }

  go(by: number) {
    const next = clamp(this.step + by, 0, this.max);
    if (next === this.step) return;
    this.timers.forEach(clearTimeout);
    this.timers = [];
    const from = this.step;
    this.step = next;
    // several boards at once fall one after another
    const order = this.ang.map((_, i) => i).filter((i) => (i < next ? 180 : 0) !== this.ang[i].target);
    if (by < 0) order.reverse();
    order.forEach((i, k) => {
      const run = () => {
        this.ang[i].target = i < next ? 180 : 0;
        this.kick();
      };
      if (k === 0 || this.reduced) run();
      else this.timers.push(window.setTimeout(run, k * CASCADE));
    });
    this.root.dataset.step = String(this.step);
    if (from !== next) this.onStep?.(this.step);
    this.kick();
  }

  private fit() {
    const st = this.root.querySelector<HTMLElement>('.qt-stage')!;
    const W = st.clientWidth, H = st.clientHeight;
    let pw: number, ph: number;
    if (this.mode === 'spread') {
      ph = Math.max(200, H - 24);
      pw = Math.min((W - 40) / 2, ph * 0.78);
    } else {
      pw = Math.max(200, W - 14);
      ph = Math.max(200, H - 16);
    }
    this.pw = pw;
    this.root.style.setProperty('--pw', `${pw}px`);
    this.root.style.setProperty('--ph', `${ph}px`);
    this.leaves.forEach((l, i) => l.style.setProperty('--t', `${this.thick[i]}px`));
    this.kick();
  }

  /** How far the book is slid right of centre (px): closed front −W/2, open 0 (spread only). */
  private shiftPx() {
    if (this.mode === 'single') return 0;
    const front = this.ang[0].x / 180;
    return (-this.pw / 2) * (1 - front);
  }

  private kick() {
    if (!this.raf && this.visible) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private frame = (now: number) => {
    this.raf = 0;
    const dt = Math.min(1 / 30, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    let moving = false;
    for (const a of this.ang) {
      if (this.reduced) {
        a.x = a.target;
        a.v = 0;
      } else a.step(dt);
      if (a.x < 0) (a.x = 0), (a.v = 0);
      if (a.x > 180) (a.x = 180), (a.v = 0);
      if (Math.abs(a.x - a.target) > 0.05 || Math.abs(a.v) > 0.05) moving = true;
    }
    this.layout();
    if (moving && this.visible) this.raf = requestAnimationFrame(this.frame);
  };

  private layout() {
    const n = this.leaves.length;
    // stack heights: unturned boards pile on the right (first on top), turned ones on the left (last on top)
    let right = 0;
    const zRight: number[] = [];
    for (let i = n - 1; i >= 0; i--) {
      zRight[i] = right + this.thick[i] / 2;
      right += this.thick[i];
    }
    let left = 0;
    const zLeft: number[] = [];
    for (let i = 0; i < n; i++) {
      zLeft[i] = left + this.thick[i] / 2;
      left += this.thick[i];
    }
    for (let i = 0; i < n; i++) {
      const a = this.ang[i].x;
      const f = a / 180;
      const z = zRight[i] + (zLeft[i] - zRight[i]) * f + Math.sin((a * Math.PI) / 180) * LIFT;
      const el = this.leaves[i];
      // turning boards: z then rotate about the spine; on the left a turned board's back faces up
      el.style.transform = `translateZ(${z.toFixed(2)}px) rotateY(${(-a).toFixed(3)}deg)`;
      // faces darken as the board stands up (light comes from the front)
      el.style.setProperty('--shade', (Math.sin((a * Math.PI) / 180) * 0.3).toFixed(3));
      // boards lying turned in single mode are out of sight: skip painting them
      el.style.visibility = this.mode === 'single' && a >= 179.9 && i < this.step - 1 ? 'hidden' : '';
    }
    this.book.style.transform = `translateX(${this.shiftPx().toFixed(2)}px)`;
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.timers.forEach(clearTimeout);
    this.cleanups.forEach((f) => f());
  }
}
