import {Spring, clamp, easeInOutSine, lerp} from '../../lib/motion';
import {prefersReducedMotion, watchVisible} from '../../lib/useNear';
import {Confetti, Rainbow} from './burst';

/** What the host app passes in: the cards (by name, for the live region), the pack's foil and the callbacks. */
export interface BonbonOptions {
  names: string[];
  edition: {name: string; foil: string; deep: string; hi: string};
  /** Once, as soon as the pack starts to tear (fill in what's inside before the burst). */
  onTear?: () => void;
  /** The button under the row. */
  onDone?: () => void;
}

const SLICES = 22; // the tear strip is cut into this many slivers so it can curl
const CURL = 2.6; // strip curvature, radians across the pack width
const LIFT = 0.25; // how far the torn end lifts straight away (rad)
const TEAR_DONE = 0.94;
const AUTO_TEAR = 0.55; // s for a tap-to-open tear, end to end
const LAUNCH = {first: 0.06, gap: 0.075, flight: 0.38}; // s
const GRAV = 2400; // px/s² while the cards are in the air (a toss that stays in view)
const CARD_SPRING = {stiff: 70, damp: 12};
const SETTLE = 2.1; // s after the burst when the row is considered settled

type Phase = 'pack' | 'burst' | 'cards' | 'leaving';

interface CardState {
  el: HTMLElement;
  inner: HTMLElement;
  art: HTMLCanvasElement;
  slot: {x: number; y: number; rz: number};
  launchAt: number;
  launched: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rz: number;
  vrz: number;
  ry: number;
  vry: number;
  s: number;
  vs: number;
  // Hover tilt.
  tx: Spring;
  ty: Spring;
  lift: Spring;
  mx: number;
  my: number;
  hover: boolean;
}

export class BonbonEngine {
  private root: HTMLElement;
  private pack: HTMLElement;
  private float: HTMLElement;
  private tilt: HTMLElement;
  private strip: HTMLElement;
  private slices: HTMLElement[] = [];
  private shadow: HTMLElement;
  private mascot: HTMLCanvasElement;
  private again: HTMLButtonElement;
  private status: HTMLElement;
  // no raymarched art in the app: the cards carry their own pictures and the pack its logo
  private art = {ok: false, destroy() {}, draw(..._a: unknown[]) {}};
  private opts: BonbonOptions;
  private torn = false;
  private rainbow: Rainbow;
  private confetti: Confetti;
  private cards: CardState[] = [];

  private W = 0;
  private H = 0;
  private dpr = 1;
  private pw = 0;
  private ph = 0;
  private cw = 0;
  private ch = 0;

  private phase: Phase = 'pack';
  private edition = 0;
  private order: number[] = [];
  private tear = 0;
  private autoTear: {from: number; t: number; dur: number} | null = null;
  private press: {id: number; x0: number; y0: number; tearing: boolean} | null = null;
  private burstT = -1;
  private mouth: [number, number] = [0, 0];
  private stripFly: {t: number; vx: number; vy: number; w: number} | null = null;
  private fall = {y: 0, vy: 0, r: 0, on: false};
  private enter = new Spring(0, 120, 13); // pack drop-in offset (px)
  private rx = new Spring(0, 120, 14);
  private ry = new Spring(0, 120, 14);
  private look: [number, number] = [0, 0];
  private hoverPack = false;
  private blink = 0;
  private nextBlink = 2.5;
  private time = 0;
  private seed = 2024;

  private raf = 0;
  private last = 0;
  private visible = true;
  private alive = true;
  private reduced = prefersReducedMotion();
  private timers: number[] = [];
  private cleanups: (() => void)[] = [];

  constructor(root: HTMLElement, opts: BonbonOptions) {
    this.root = root;
    this.opts = opts;
    const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
    this.pack = q('.bb-pack');
    this.float = q('.bb-pack-float');
    this.tilt = q('.bb-pack-tilt');
    this.strip = q('.bb-strip');
    this.shadow = q('.bb-pack-shadow');
    this.mascot = q<HTMLCanvasElement>('.bb-mascot');
    this.again = q<HTMLButtonElement>('.bb-again');
    this.status = q('.bb-sr');
    this.rainbow = new Rainbow(q<HTMLCanvasElement>('.bb-burst'));
    this.confetti = new Confetti(q<HTMLCanvasElement>('.bb-confetti'));

    for (let i = 0; i < SLICES; i++) {
      const s = document.createElement('i');
      s.className = 'bb-slice';
      this.strip.appendChild(s);
      this.slices.push(s);
    }
    root.querySelectorAll<HTMLElement>('.bb-card').forEach((el) => {
      this.cards.push({
        el,
        inner: el.querySelector('.bb-card-in')!,
        art: el.querySelector('canvas')!,
        slot: {x: 0, y: 0, rz: 0},
        launchAt: 0,
        launched: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        rz: 0,
        vrz: 0,
        ry: 0,
        vry: 0,
        s: 1,
        vs: 0,
        tx: new Spring(0, 160, 16),
        ty: new Spring(0, 160, 16),
        lift: new Spring(0, 170, 17),
        mx: 0.5,
        my: 0.5,
        hover: false,
      });
    });
    this.order = this.cards.map((_, i) => i);

    this.bind();
    this.fit();
    this.dressPack();
    const ro = new ResizeObserver(() => this.fit());
    ro.observe(root);
    this.cleanups.push(() => ro.disconnect());
    this.cleanups.push(
      watchVisible(root, (v) => {
        this.visible = v;
        if (v) this.start();
      }),
    );
    document.fonts?.ready.then(() => this.alive && this.start());
    this.start();
  }

  destroy() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.timers.forEach((t) => clearTimeout(t));
    this.cleanups.forEach((f) => f());
    this.art.destroy();
    this.rainbow.destroy();
  }

  private rnd() {
    this.seed = (this.seed * 16807) % 2147483647;
    return (this.seed - 1) / 2147483646;
  }

  private listen<K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void) {
    el.addEventListener(type, fn as EventListener);
    this.cleanups.push(() => el.removeEventListener(type, fn as EventListener));
  }

  // ── Events ──────────────────────────────────────────────────────────────────
  private bind() {
    const {pack, root} = this;
    const local = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      const z = (root.offsetWidth && r.width / root.offsetWidth) || 1; // the app may zoom the page
      return [(e.clientX - r.left) / z, (e.clientY - r.top) / z] as const;
    };
    this.listen(root, 'pointermove', (e) => {
      const [x, y] = local(e);
      // The mascot watches you; the pack leans toward you while you're over it.
      const cx = this.W / 2;
      const cy = this.H / 2;
      this.look = [clamp((x - cx) / (this.pw * 1.2), -1, 1), clamp(-(y - cy) / (this.ph * 1.2), -1, 1)];
      const p = this.press;
      if (p?.tearing) this.tearTo((x - (this.W - this.pw) / 2) / this.pw);
      this.start();
    });
    this.listen(pack, 'pointerenter', () => {
      this.hoverPack = true;
      this.start();
    });
    this.listen(pack, 'pointerleave', () => {
      this.hoverPack = false;
      this.start();
    });
    this.listen(pack, 'pointerdown', (e) => {
      if (this.phase !== 'pack' || e.button !== 0) return;
      const [x, y] = local(e);
      const top = this.H / 2 - this.ph / 2 + this.enter.x;
      const tearing = y - top < this.ph * 0.3;
      this.press = {id: e.pointerId, x0: x, y0: y, tearing};
      pack.setPointerCapture(e.pointerId);
      if (tearing) {
        this.tearing();
        this.autoTear = null;
        this.tearTo((x - (this.W - this.pw) / 2) / this.pw);
      }
      e.preventDefault();
      this.start();
    });
    const end = (e: PointerEvent) => {
      const p = this.press;
      if (!p || e.pointerId !== p.id) return;
      this.press = null;
      if (this.phase !== 'pack') return;
      const [x, y] = local(e);
      const moved = Math.hypot(x - p.x0, y - p.y0) > 6;
      // A tap opens it; a drag that got a third of the way carries on by itself; a short one stays put.
      if (!p.tearing && !moved) this.startAutoTear();
      else if (p.tearing && this.tear > 0.3) this.startAutoTear();
      this.start();
    };
    this.listen(pack, 'pointerup', end);
    this.listen(pack, 'pointercancel', end);
    this.listen(pack, 'keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && this.phase === 'pack') {
        e.preventDefault();
        this.startAutoTear();
      }
    });
    this.listen(this.again, 'click', () => (this.opts.onDone ? this.opts.onDone() : this.nextPack()));

    this.cards.forEach((c) => {
      this.listen(c.el, 'pointermove', (e) => {
        if (this.phase !== 'cards') return;
        const r = c.el.getBoundingClientRect();
        c.mx = clamp((e.clientX - r.left) / r.width);
        c.my = clamp((e.clientY - r.top) / r.height);
        c.hover = true;
        this.start();
      });
      this.listen(c.el, 'pointerleave', () => {
        c.hover = false;
        this.start();
      });
    });
  }

  private tearTo(u: number) {
    if (this.phase !== 'pack') return;
    this.tear = Math.max(this.tear, clamp(u));
    if (this.tear >= TEAR_DONE) this.open();
  }

  private tearing() {
    if (this.torn) return;
    this.torn = true;
    this.opts.onTear?.();
  }

  private startAutoTear() {
    if (this.phase !== 'pack') return;
    this.tearing();
    this.autoTear = {from: this.tear, t: 0, dur: (this.reduced ? 0.2 : AUTO_TEAR) * (1 - this.tear * 0.7)};
    this.start();
  }

  // ── The pack opens ──────────────────────────────────────────────────────────
  private open() {
    this.phase = 'burst';
    this.tear = 1;
    this.autoTear = null;
    this.press = null;
    this.burstT = 0;
    this.stripFly = {t: 0, vx: 260 + this.rnd() * 160, vy: -620 - this.rnd() * 200, w: 300 + this.rnd() * 200};
    this.fall = {y: 0, vy: -120, r: 0, on: true};
    this.pack.classList.add('is-open');
    if (!this.reduced) this.confetti.burst(this.mouth[0], this.mouth[1], 150);

    // Shuffle the draw, deal it out.
    for (let i = this.order.length - 1; i > 0; i--) {
      const j = Math.floor(this.rnd() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    }
    this.layoutSlots();
    this.cards.forEach((c) => {
      const slotIdx = this.order.indexOf(this.cards.indexOf(c));
      c.launchAt = LAUNCH.first + slotIdx * LAUNCH.gap;
      c.launched = false;
      c.el.style.zIndex = String(10 + slotIdx);
      c.el.style.visibility = 'hidden';
    });
    const names = this.order.map((i) => this.opts.names[i]);
    this.status.textContent = `Pacote aberto: ${names.join(', ')}.`;
    this.start();
  }

  private launch(c: CardState) {
    c.launched = true;
    c.el.style.visibility = 'visible';
    c.el.setAttribute('aria-hidden', 'false');
    c.x = this.mouth[0] + (this.rnd() - 0.5) * this.pw * 0.3;
    c.y = this.mouth[1] + this.ch * 0.52;
    c.rz = (this.rnd() - 0.5) * 24;
    c.ry = (this.rnd() - 0.5) * 30;
    c.s = 0.84;
    c.vx = (c.slot.x - c.x) * 1.1 + (this.rnd() - 0.5) * 240;
    c.vy = -(800 + this.rnd() * 260);
    c.vrz = (this.rnd() - 0.5) * 240;
    c.vry = (this.rnd() - 0.5) * 160;
    c.vs = 0;
    if (this.reduced) {
      c.x = c.slot.x;
      c.y = c.slot.y;
      c.rz = c.slot.rz;
      c.ry = 0;
      c.s = 1;
      c.vx = c.vy = c.vrz = c.vry = 0;
    }
  }

  private nextPack() {
    if (this.phase !== 'cards') return;
    this.phase = 'leaving';
    this.again.classList.remove('is-shown');
    this.burstT = -1;
    this.cards.forEach((c) => {
      c.hover = false;
      const k = this.order.indexOf(this.cards.indexOf(c));
      // Sweep them away, down and off, one after another.
      c.slot = {x: c.slot.x + (k - 2) * 30, y: this.H + this.ch, rz: c.slot.rz + (k - 2) * 8};
      c.launchAt = this.burstT;
      c.vy = -180 - k * 40;
    });
    this.later(this.reduced ? 0.05 : 0.7, () => {
      this.cards.forEach((c) => {
        c.launched = false;
        c.el.style.visibility = 'hidden';
        c.el.setAttribute('aria-hidden', 'true');
      });
      this.confetti.clear();
      this.tear = 0;
      this.stripFly = null;
      this.fall = {y: 0, vy: 0, r: 0, on: false};
      this.pack.classList.remove('is-open');
      this.strip.style.transform = '';
      this.strip.style.opacity = '';
      this.dressPack();
      this.enter.x = -this.H * 0.75;
      this.enter.v = 0;
      this.enter.target = 0;
      this.phase = 'pack';
      this.status.textContent = `Um novo pacote.`;
      this.start();
    });
  }

  private later(s: number, fn: () => void) {
    this.timers.push(window.setTimeout(fn, s * 1000));
  }

  private dressPack() {
    const e = this.opts.edition;
    const st = this.pack.style;
    st.setProperty('--foil', e.foil);
    st.setProperty('--deep', e.deep);
    st.setProperty('--hi', e.hi);
    this.pack.querySelector('.bb-edition')!.textContent = e.name;
    this.pack.setAttribute('aria-label', `Rasgue para abrir o pacote ${e.name}`);
  }

  // ── Layout ──────────────────────────────────────────────────────────────────
  private fit() {
    const r = this.root.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.W = this.root.offsetWidth || r.width;
    this.H = this.root.offsetHeight || r.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.ph = clamp(this.H * 0.5, 250, 390);
    this.pw = this.ph * 0.72;
    const n = Math.max(1, this.cards.length);
    this.cw = clamp(Math.min((this.W - 64) / (n + 0.1), this.H * (n > 2 ? 0.32 : 0.4)), 116, n > 2 ? 214 : 250);
    this.ch = this.cw * 1.4;
    const st = this.root.style;
    st.setProperty('--pw', `${this.pw}px`);
    st.setProperty('--ph', `${this.ph}px`);
    st.setProperty('--cw', `${this.cw}px`);
    st.setProperty('--ch', `${this.ch}px`);
    this.slices.forEach((s, i) => {
      const left = (i * this.pw) / SLICES;
      s.style.left = `${left}px`;
      s.style.width = `${this.pw / SLICES + 1}px`;
      s.style.setProperty('--ox', `${-left}px`);
    });
    const md = Math.round(this.pw * 0.68 * Math.min(this.dpr, 1.5));
    this.mascot.width = this.mascot.height = md;
    this.rainbow.resize(this.W, this.H, this.dpr);
    this.confetti.resize(this.W, this.H, this.dpr);
    this.layoutSlots();
    if (this.phase === 'cards') this.cards.forEach((c) => Object.assign(c, {x: c.slot.x, y: c.slot.y, rz: c.slot.rz}));
    this.paintArt();
    this.start();
  }

  /** The row the cards settle into (a fan that overlaps when there's no room). */
  private layoutSlots() {
    const n = this.cards.length;
    const room = this.W - 32 - this.cw;
    const spacing = n > 1 ? Math.min(this.cw + 18, room / (n - 1)) : 0;
    const tight = spacing < this.cw;
    const cy = this.H * 0.47;
    this.order.forEach((ci, k) => {
      const c = this.cards[ci];
      const off = k - (n - 1) / 2;
      const jx = (((ci * 37) % 7) - 3) * 1.2;
      const jr = (((ci * 53) % 5) - 2) * 0.9;
      c.slot = {x: this.W / 2 + off * spacing + jx, y: cy + off * off * (tight ? 7 : 3) + jr * 2, rz: off * (tight ? 5 : 1.6) + jr};
    });
  }

  private paintArt() {
    if (!this.art.ok) return;
    this.cards.forEach((c, i) => {
      const box = c.art.parentElement!;
      const w = Math.round(box.clientWidth * this.dpr);
      const h = Math.round(box.clientHeight * this.dpr);
      if (!w || !h) return;
      c.art.width = w;
      c.art.height = h;
      this.art.draw(c.art, i, {time: 0.6});
    });
  }

  // ── Frame ───────────────────────────────────────────────────────────────────
  private start() {
    if (!this.raf && this.alive && this.visible) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (!this.alive || !this.visible) return;
    const dt = Math.min(1 / 30, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    const busy = this.update(dt);
    // The pack is always gently alive while it's on show; the cards rest once settled.
    if (busy || this.phase === 'pack') this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number) {
    let busy = false;
    if (this.phase === 'pack' || this.phase === 'burst') busy = this.updatePack(dt) || busy;
    if (this.burstT >= 0 && this.phase === 'burst') {
      this.burstT += dt;
      busy = true;
      if (this.burstT > SETTLE) {
        this.phase = 'cards';
        this.again.classList.add('is-shown');
        // Whatever happened in the air, all five end up dealt and showing.
        this.cards.forEach((c) => {
          if (!c.launched) this.launch(c);
          c.el.style.visibility = 'visible';
          if (!Number.isFinite(c.x + c.y + c.rz + c.ry + c.s)) Object.assign(c, {x: c.slot.x, y: c.slot.y, rz: c.slot.rz, ry: 0, s: 1, vx: 0, vy: 0, vrz: 0, vry: 0, vs: 0});
        });
      }
    }
    busy = this.updateCards(dt) || busy;
    this.rainbow.draw(this.mouth, this.pw, this.phase === 'pack' ? this.tear : 0, this.phase === 'burst' && !this.reduced ? this.burstT : -1, this.time, this.dpr);
    if (this.confetti.alive) {
      this.confetti.step(dt, this.time);
      this.confetti.draw();
      busy = true;
    }
    return busy;
  }

  private updatePack(dt: number) {
    const t = this.time;
    // Tap-to-open runs the tear along by itself.
    if (this.autoTear) {
      const a = this.autoTear;
      a.t += dt;
      const k = clamp(a.t / Math.max(a.dur, 0.01));
      this.tear = lerp(a.from, 1, easeInOutSine(k));
      if (k >= 1) this.open();
    }
    this.enter.step(dt);
    const tilting = this.phase === 'pack' && this.hoverPack;
    this.rx.target = tilting ? this.look[1] * 9 : 0;
    this.ry.target = tilting ? this.look[0] * 12 : 0;
    this.rx.step(dt);
    this.ry.step(dt);

    // Float, or fall away once it's open.
    let y = this.enter.x + (this.reduced ? 0 : Math.sin(t * 1.6) * 6);
    let rot = 0;
    if (this.fall.on) {
      this.fall.vy += 3000 * dt;
      this.fall.y += this.fall.vy * dt;
      this.fall.r += dt * 10;
      y += this.fall.y;
      rot = this.fall.r;
    }
    if (this.phase === 'pack') this.mouth = [this.W / 2, this.H / 2 - this.ph / 2 + y + this.ph * 0.085];
    this.float.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    this.tilt.style.transform = `rotateX(${this.rx.x.toFixed(2)}deg) rotateY(${this.ry.x.toFixed(2)}deg)`;
    this.tilt.style.setProperty('--sheen', `${(50 + this.ry.x * 4).toFixed(1)}%`);
    const lift = 1 - clamp((y - this.enter.x) / 40, -0.3, 1) * 0.12;
    this.shadow.style.transform = `translateX(-50%) scale(${(lift * (this.fall.on ? Math.max(0, 1 - this.fall.y / 200) : 1)).toFixed(3)})`;
    this.shadow.style.opacity = String(this.fall.on ? Math.max(0, 1 - this.fall.y / 200) : 1);

    this.drawStrip(dt);

    // The mascot: watches the pointer, blinks, grins when you're near, braces when you tear.
    if (this.art.ok && (!this.fall.on || this.fall.y < this.H)) {
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) {
        this.blink += dt * 9;
        if (this.blink >= 2) {
          this.blink = 0;
          this.nextBlink = 2.2 + this.rnd() * 2.8;
        }
      }
      const b = this.blink > 0 ? 1 - Math.abs(this.blink - 1) : 0;
      const idle = [0, 4, 1, 0][this.edition];
      const face = this.tear > 0 || this.press ? 2 : this.hoverPack ? 1 : idle;
      this.art.draw(this.mascot, 0, {
        time: t,
        spin: Math.sin(t * 0.9) * 0.2 + this.ry.x * 0.012,
        look: [this.look[0], this.look[1]],
        blink: face === 0 || face === 4 ? b : 0,
        face,
      });
    }
    return true;
  }

  /** Each sliver of the strip follows a curl that starts at the tear point and lifts the torn end up and over. */
  private drawStrip(dt: number) {
    const pw = this.pw;
    const hS = this.ph * 0.085;
    const p = this.tear;
    const k = CURL / pw;
    const a0 = LIFT + 0.3 * p;
    const xp = p * pw;
    for (let i = 0; i < SLICES; i++) {
      const s = this.slices[i];
      const u = (i + 0.5) / SLICES;
      const cx0 = u * pw;
      const cy0 = hS / 2;
      const arc = (p - u) * pw;
      if (arc <= 0 || p <= 0) {
        s.style.transform = '';
        s.style.filter = '';
        continue;
      }
      const phi = a0 + k * arc;
      // Lower-edge point on the curl, then up by half the strip height along the sliver.
      const ex = xp - (Math.sin(phi) - Math.sin(a0)) / k;
      const ey = hS + (Math.cos(phi) - Math.cos(a0)) / k;
      const cx = ex + Math.sin(phi) * hS * 0.5;
      const cy = ey - Math.cos(phi) * hS * 0.5;
      s.style.transform = `translate(${(cx - cx0).toFixed(2)}px, ${(cy - cy0).toFixed(2)}px) rotate(${phi.toFixed(4)}rad)`;
      s.style.filter = `brightness(${(1 - 0.32 * Math.sin(Math.min(phi, Math.PI) / 2)).toFixed(3)})`;
    }
    // Torn right off: the whole curl tumbles away.
    if (this.stripFly) {
      const f = this.stripFly;
      f.t += dt;
      const x = f.vx * f.t;
      const y = f.vy * f.t + 0.5 * 2400 * f.t * f.t;
      this.strip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(f.w * f.t).toFixed(1)}deg)`;
      this.strip.style.opacity = String(Math.max(0, 1 - Math.max(0, f.t - 0.5) / 0.4));
    }
  }

  private updateCards(dt: number) {
    let busy = false;
    const bt = this.burstT;
    const leaving = this.phase === 'leaving';
    for (const c of this.cards) {
      if (!c.launched) {
        if ((this.phase === 'burst' || this.phase === 'cards') && bt >= c.launchAt) this.launch(c);
        else continue;
      }
      const age = bt - c.launchAt;
      // In flight it's ballistic; then a spring takes over (eased in so the hand-off doesn't snap).
      const hold = leaving ? 1 : clamp((age - LAUNCH.flight) / 0.3);
      const k = CARD_SPRING.stiff * hold;
      const d = CARD_SPRING.damp * (0.25 + 0.75 * hold);
      const n = Math.max(1, Math.ceil(dt * 240));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        const g = leaving ? 1800 : GRAV * (1 - hold);
        c.vx += (k * (c.slot.x - c.x) - d * c.vx) * h;
        c.vy += (k * (c.slot.y - c.y) - d * c.vy + g) * h;
        c.vrz += (k * 1.2 * (c.slot.rz - c.rz) - d * c.vrz) * h;
        c.vry += (k * 1.2 * (0 - c.ry) - d * c.vry) * h;
        c.vs += (k * 1.4 * (1 - c.s) - d * c.vs) * h;
        c.x += c.vx * h;
        c.y += c.vy * h;
        c.rz += c.vrz * h;
        c.ry += c.vry * h;
        c.s += c.vs * h;
      }
      if (Math.abs(c.vx) + Math.abs(c.vy) + Math.abs(c.vrz) + Math.abs(c.vry) > 0.5) busy = true;

      // Hover: lean toward the pointer, lift, slide the foil.
      const on = c.hover && this.phase === 'cards';
      c.tx.target = on ? (c.my - 0.5) * -22 : 0;
      c.ty.target = on ? (c.mx - 0.5) * 26 : 0;
      c.lift.target = on ? 1 : 0;
      c.tx.step(dt);
      c.ty.step(dt);
      c.lift.step(dt);
      if (Math.abs(c.tx.x - c.tx.target) + Math.abs(c.ty.x - c.ty.target) + Math.abs(c.lift.x - c.lift.target) > 0.002) busy = true;

      c.el.style.transform = `translate3d(${(c.x - this.cw / 2).toFixed(2)}px, ${(c.y - this.ch / 2).toFixed(2)}px, 0) rotateZ(${c.rz.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) scale(${c.s.toFixed(4)})`;
      c.inner.style.transform = `translateY(${(-12 * c.lift.x).toFixed(2)}px) rotateX(${c.tx.x.toFixed(2)}deg) rotateY(${c.ty.x.toFixed(2)}deg) scale(${(1 + 0.05 * c.lift.x).toFixed(4)})`;
      const st = c.inner.style;
      // Without hover the foil still drifts a little with the card's own tilt.
      const fx = on ? c.mx : 0.5 + c.ry / 90;
      const fy = on ? c.my : 0.5 + c.rz / 60;
      st.setProperty('--mx', fx.toFixed(3));
      st.setProperty('--my', fy.toFixed(3));
      st.setProperty('--glare', (0.25 + 0.75 * c.lift.x).toFixed(3));
      c.el.style.zIndex = String((on ? 30 : 10) + this.order.indexOf(this.cards.indexOf(c)));
    }
    return busy;
  }
}
