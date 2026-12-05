import {VESSELS, type P, type Vessel, type VesselKey} from './content';

/** cm per texel of the baked distance field */
export const TEXEL = 0.035;

export interface Baked {
  key: VesselKey;
  v: Vessel;
  glass: Float32Array; // closed glass cross-section polygon (r, y) for the shader's normals
  w: number;
  h: number;
  dom: [number, number, number, number]; // r0, y0, r1, y1
  field: Float32Array; // RG = signed distance to the glass, to the cavity (cm), w × h, row 0 = y0
  floorY: number; // cavity floor
  rimY: number;
  vol: Float32Array; // ml below each row's centre
  maxMl: number;
  bmin: [number, number, number];
  bmax: [number, number, number];
}

const flat = (ps: P[]) => new Float32Array(ps.flat());

/** Signed distance to a closed polygon (negative inside); edges on the axis count for the sign only. */
function sdPoly(px: number, py: number, P: Float32Array) {
  const n = P.length / 2;
  let d = Infinity;
  let s = 1;
  for (let i = 0, j = n - 1; i < n; j = i, i++) {
    const vix = P[2 * i];
    const viy = P[2 * i + 1];
    const vjx = P[2 * j];
    const vjy = P[2 * j + 1];
    const ex = vjx - vix;
    const ey = vjy - viy;
    const wx = px - vix;
    const wy = py - viy;
    if (!(vix < 1e-6 && vjx < 1e-6)) {
      const h = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
      const bx = wx - ex * h;
      const by = wy - ey * h;
      d = Math.min(d, bx * bx + by * by);
    }
    const c1 = py >= viy;
    const c2 = py < vjy;
    const c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
}

export function bake(key: VesselKey): Baked {
  const v: Vessel = VESSELS[key];
  const rim = v.outer[v.outer.length - 1];
  const rimIn = v.inner[0];
  // the lip: a point over the rim between the two walls, so it reads rounded
  const lip: P = [(rim[0] + rimIn[0]) / 2, rim[1] + 0.42 * Math.abs(rim[0] - rimIn[0])];
  const glass = flat([...v.outer, lip, ...v.inner]);
  const cav = flat([...[...v.inner].reverse(), [0, rimIn[1]]]);
  const floorY = v.inner[v.inner.length - 1][1];
  const rimY = rimIn[1];

  const rmax = Math.max(...v.outer.map((p) => p[0]));
  const ymax = lip[1];
  const dom: [number, number, number, number] = [0, -0.5, rmax + 0.7, ymax + 0.7];
  const w = Math.ceil((dom[2] - dom[0]) / TEXEL);
  const h = Math.ceil((dom[3] - dom[1]) / TEXEL);
  dom[2] = dom[0] + w * TEXEL;
  dom[3] = dom[1] + h * TEXEL;
  const field = new Float32Array(w * h * 2);
  const vol = new Float32Array(h);
  let acc = 0;
  for (let j = 0; j < h; j++) {
    const y = dom[1] + (j + 0.5) * TEXEL;
    let rIn = 0;
    let prev = 0;
    for (let i = 0; i < w; i++) {
      const r = dom[0] + (i + 0.5) * TEXEL;
      const g = sdPoly(r, y, glass);
      const c = sdPoly(r, y, cav);
      field[2 * (j * w + i)] = g;
      field[2 * (j * w + i) + 1] = c;
      // the cavity's radius on this row: where its distance crosses zero going outward
      if (i > 0 && prev < 0 && c >= 0 && y < rimY) rIn = r - TEXEL * (c / (c - prev));
      prev = c;
    }
    acc += Math.PI * rIn * rIn * TEXEL;
    vol[j] = acc;
  }

  const H = v.handle;
  const right = H ? H.x + H.hw + H.rod : rmax;
  const left = v.bag ? rmax + 1.35 : rmax;
  const b: Baked = {
    key,
    v,
    glass,
    w,
    h,
    dom,
    field,
    floorY,
    rimY,
    vol,
    maxMl: 0,
    bmin: [-left - 0.08, -0.06, -rmax - 0.08],
    bmax: [Math.max(right, rmax) + 0.08, ymax + 0.08, rmax + 0.08],
  };
  b.maxMl = Math.floor(mlAt(b, rimY - v.margin) / 10) * 10;
  return b;
}

/** ml held below height y */
export function mlAt(b: Baked, y: number) {
  const f = (y - b.dom[1]) / TEXEL - 0.5;
  const j = Math.floor(f);
  if (j < 0) return 0;
  if (j >= b.h - 1) return b.vol[b.h - 1];
  return b.vol[j] + (b.vol[j + 1] - b.vol[j]) * (f - j);
}

/** the liquid height that holds `ml` (cm) */
export function levelOf(b: Baked, ml: number) {
  if (ml <= 0) return b.floorY - 0.05;
  let lo = b.floorY;
  let hi = b.rimY;
  for (let k = 0; k < 30; k++) {
    const m = (lo + hi) / 2;
    if (mlAt(b, m) < ml) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** Camera framing: aim at the vessel's middle, far enough back that it fills `fill` of the frame. */
export function frame(b: Baked, aspect: number, tanHalf: number, elev: number, fill = 0.82) {
  const cx = (b.bmin[0] + b.bmax[0]) / 2;
  const top = b.bmax[1];
  const halfW = (b.bmax[0] - b.bmin[0]) / 2;
  const halfH = Math.max((top / 2) / fill, halfW / fill / aspect);
  const dist = halfH / tanHalf;
  const ty = top * 0.47;
  return {
    target: [cx, ty, 0] as [number, number, number],
    cam: [cx, ty + dist * Math.sin(elev), dist * Math.cos(elev)] as [number, number, number],
  };
}
