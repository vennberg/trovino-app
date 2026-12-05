import {NOISE_GLSL} from './lib/gl';

/**
 * GLASS_FRAG — one drink in a glass on a seamless studio sweep, raymarched in centimetres (y up, the table at y 0).
 *
 * The vessel is a lathe profile baked into `uSdf` (RG = signed distance to the glass / to the cavity over (r, y)), so
 * marching costs one texture read; normals come from the exact profile polygon `uP` with the segment normals blended
 * across the vertices (smooth reflections from a coarse profile). A loop handle (`uHand`) and the tea bag, string and
 * tag (`uBag`, `uPouch*`, `uTag*`, `uStr`) are analytic.
 *
 * `radiance()` follows one path through the media: air → glass → cavity air / liquid → glass → air, refracting at every
 * interface (glass 1.5, liquid 1.333, TIR followed) and adding the Fresnel share of the studio `env()` (two softboxes
 * in front, black flags at the sides for the dark edges). Glass absorbs a little green. Liquids integrate
 * Beer–Lambert absorption + single scattering toward `uAlb*` (turbid juice / milk), two layers split at `uLayer`;
 * the surface has a meniscus (`uMen`) and slosh tilt (`uTilt`); bubbles rise in cells (`uFizz.x`) and as a bead
 * column from the bottom point (`uFizz.y`). The table shows a contact shadow and the light marched toward `uKey`
 * through glass (dark where it grazes the walls) and liquid (tinted, with a caustic brightening).
 */
export const GLASS_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;

uniform vec2 uRes;
uniform vec3 uCam;
uniform vec3 uTgt;
uniform float uTan;
uniform sampler2D uSdf;
uniform vec4 uDom;
uniform vec2 uP[28];
uniform int uNP;
uniform vec3 uBmin;
uniform vec3 uBmax;
uniform vec4 uHand;
uniform vec4 uHand2;
uniform float uLevel;
uniform float uFloorY;
uniform vec2 uTilt;
uniform float uMen;
uniform vec4 uLiqA;
uniform vec3 uAlbA;
uniform vec4 uLiqB;
uniform vec3 uAlbB;
uniform vec2 uLayer;
uniform vec2 uFizz;
uniform float uTime;
uniform vec2 uBag;
uniform vec3 uPouchC;
uniform mat3 uPouchM;
uniform vec3 uPouchB;
uniform vec3 uTagC;
uniform mat3 uTagM;
uniform vec3 uTagB;
uniform vec3 uStr[4];
uniform float uStrR;
uniform vec3 uBg;
uniform vec3 uKey;
uniform int uSS;
// Always 0. Added to every loop bound so D3D's shader compiler (Windows / ANGLE) cannot unroll the loops: unrolled
// and inlined at every call site this shader took ~10 s to compile and stalled the whole browser.
uniform int uZero;
out vec4 outColor;

const float EPS = 0.0025;
const float IOR_G = 1.5;
const float IOR_L = 1.333;
const vec3 GLASS_ABS = vec3(0.085, 0.028, 0.05);
const vec3 PAPER = vec3(0.86, 0.8, 0.66);

vec2 gSeed;
${NOISE_GLSL}

// ── shapes ───────────────────────────────────────────────────────────────────
vec2 prof(vec2 q) {
  vec2 span = uDom.zw - uDom.xy;
  vec2 uv = (q - uDom.xy) / span;
  vec2 c = clamp(uv, 0.0, 1.0);
  return texture(uSdf, c).rg + length((uv - c) * span);
}
float sdHandle(vec3 p) {
  if (uHand2.w < 0.5) return 1e3;
  vec2 q = p.xy - uHand.xy;
  vec2 d = abs(q) - (uHand.zw - uHand2.x);
  float loop = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - uHand2.x;
  return max(length(vec2(loop, p.z)) - uHand2.y, uHand2.z - p.x);
}
float sdGlass(vec3 p) {
  return min(prof(vec2(length(p.xz), p.y)).x, sdHandle(p));
}
float sdBox(vec3 p, vec3 b, float r) {
  vec3 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0) - r;
}
float sdSeg(vec3 p, vec3 a, vec3 b) {
  vec3 pa = p - a;
  vec3 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float sdOpaque(vec3 p, out int id) {
  id = -1;
  if (uBag.x < 0.5) return 1e3;
  vec3 q = uPouchM * (p - uPouchC);
  vec2 f = clamp(q.xy / uPouchB.xy, -1.0, 1.0);
  float pouch = sdBox(q, uPouchB, 0.05) - 0.06 * (1.0 - f.x * f.x) * (1.0 - f.y * f.y); // a little puffed
  float str = min(min(sdSeg(p, uStr[0], uStr[1]), sdSeg(p, uStr[1], uStr[2])), sdSeg(p, uStr[2], uStr[3])) - uStrR;
  float tag = sdBox(uTagM * (p - uTagC), uTagB, 0.02);
  float m = min(pouch, min(str, tag));
  id = m == pouch ? 0 : (m == str ? 1 : 2);
  return m;
}
bool wet() {
  return uLevel > uFloorY + 0.02;
}
float surfY(vec3 p) {
  float dw = max(0.0, -prof(vec2(length(p.xz), uLevel)).y);
  return uLevel + dot(uTilt, p.xz) + uMen * exp(-dw / 0.16);
}
float sdLiquid(vec3 p) {
  if (!wet()) return 1e3;
  return max(prof(vec2(length(p.xz), p.y)).y, p.y - surfY(p));
}
vec4 liqAt(float y, out vec3 alb) {
  float w = uLayer.y > 0.0 ? smoothstep(uLayer.x - uLayer.y, uLayer.x + uLayer.y, y) : 1.0;
  alb = mix(uAlbB, uAlbA, w);
  return mix(uLiqB, uLiqA, w);
}
float sdBubbles(vec3 q) {
  float cs = 0.44;
  vec2 cell = floor(q.xz / cs);
  float h = hash(cell);
  vec2 c = (cell + 0.2 + 0.6 * vec2(hash(cell + 7.13), hash(cell + 3.71))) * cs;
  float span = max(uLevel - uFloorY, 0.2);
  float y = uFloorY + mod(uTime * (1.1 + 1.5 * h) + h * 17.0, span);
  float r = (0.026 + 0.03 * hash(cell + 1.37)) * (0.65 + 0.35 * (y - uFloorY) / span);
  float d = h < uFizz.x ? length(q - vec3(c.x, y, c.y)) - r : 1e3;
  if (uFizz.y > 0.5) {
    float sp = 0.3;
    float yy = mod(q.y - uFloorY - uTime * 2.6, sp) - 0.5 * sp;
    d = min(d, length(vec2(length(q.xz), yy)) - 0.026);
  }
  return d;
}

// ── normals ──────────────────────────────────────────────────────────────────
vec2 segN(int k) {
  k = (k + uNP) % uNP;
  int j = (k + 1) % uNP;
  vec2 e = uP[j] - uP[k];
  return normalize(vec2(e.y, -e.x));
}
bool onAxis(int k) {
  k = (k + uNP) % uNP;
  int j = (k + 1) % uNP;
  return uP[k].x < 1e-4 && uP[j].x < 1e-4;
}
vec3 bodyNormal(vec3 p) {
  vec2 q = vec2(length(p.xz), p.y);
  float best = 1e9;
  int bi = 0;
  float bh = 0.0;
  for (int i = 0; i < 28 + uZero; i++) {
    if (i >= uNP) break;
    if (onAxis(i)) continue;
    vec2 a = uP[i];
    vec2 e = uP[(i + 1) % uNP] - a;
    float h = clamp(dot(q - a, e) / dot(e, e), 0.0, 1.0);
    vec2 w = q - a - e * h;
    float d = dot(w, w);
    if (d < best) {
      best = d;
      bi = i;
      bh = h;
    }
  }
  vec2 n1 = segN(bi);
  vec2 n0 = onAxis(bi - 1) ? n1 : segN(bi - 1);
  vec2 n2 = onAxis(bi + 1) ? n1 : segN(bi + 1);
  vec2 na = dot(n0, n1) < 0.55 ? n1 : normalize(n0 + n1); // creases stay sharp
  vec2 nb = dot(n1, n2) < 0.55 ? n1 : normalize(n1 + n2);
  vec2 n = normalize(mix(na, nb, bh));
  vec2 dir = q.x > 1e-4 ? p.xz / q.x : vec2(1.0, 0.0);
  return normalize(vec3(n.x * dir.x, n.y, n.x * dir.y));
}
vec3 handleNormal(vec3 p) {
  vec2 e = vec2(0.003, 0.0);
  return normalize(vec3(
    sdHandle(p + e.xyy) - sdHandle(p - e.xyy),
    sdHandle(p + e.yxy) - sdHandle(p - e.yxy),
    sdHandle(p + e.yyx) - sdHandle(p - e.yyx)));
}
vec3 glassNormal(vec3 p) {
  return sdHandle(p) < prof(vec2(length(p.xz), p.y)).x ? handleNormal(p) : bodyNormal(p);
}
vec3 surfNormal(vec3 p) {
  float e = 0.012;
  float h = surfY(p);
  return normalize(vec3(h - surfY(p + vec3(e, 0.0, 0.0)), e, h - surfY(p + vec3(0.0, 0.0, e))));
}
vec3 opaqueNormal(vec3 p) {
  int id;
  vec2 e = vec2(0.002, 0.0);
  return normalize(vec3(
    sdOpaque(p + e.xyy, id) - sdOpaque(p - e.xyy, id),
    sdOpaque(p + e.yxy, id) - sdOpaque(p - e.yxy, id),
    sdOpaque(p + e.yyx, id) - sdOpaque(p - e.yyx, id)));
}

// ── light ────────────────────────────────────────────────────────────────────
float fresnel(float c, float n1, float n2) {
  float r0 = (n1 - n2) / (n1 + n2);
  r0 *= r0;
  return r0 + (1.0 - r0) * pow(1.0 - clamp(c, 0.0, 1.0), 5.0);
}
float band(float x, float a, float b, float s) {
  return smoothstep(a - s, a, x) * (1.0 - smoothstep(b, b + s, x));
}
vec3 env(vec3 d) {
  float az = atan(d.x, d.z);
  float el = asin(clamp(d.y, -1.0, 1.0));
  vec3 c = uBg * 1.02;
  c += 2.0 * band(az, -1.0, -0.62, 0.08) * band(el, 0.0, 0.7, 0.12); // tall softbox, front left
  c += 0.9 * band(az, 0.72, 0.88, 0.05) * band(el, -0.05, 0.55, 0.1); // strip, front right
  c *= 1.0 - 0.8 * band(abs(az), 1.45, 2.3, 0.3) * band(el, -0.2, 0.8, 0.25); // black flags at the sides
  c *= mix(1.0, 0.8, smoothstep(0.05, -0.5, d.y)); // the table
  return c;
}
vec2 boxHit(vec3 ro, vec3 rd, vec3 mn, vec3 mx) {
  vec3 inv = 1.0 / (rd + vec3(1e-7));
  vec3 t0 = (mn - ro) * inv;
  vec3 t1 = (mx - ro) * inv;
  vec3 a = min(t0, t1);
  vec3 b = max(t0, t1);
  return vec2(max(max(a.x, a.y), a.z), min(min(b.x, b.y), b.z));
}
vec3 floorShade(vec3 f) {
  float g0 = prof(vec2(length(f.xz), 0.12)).x;
  float ao = 1.0 - 0.3 * exp(-abs(g0) * 5.0) - 0.1 * exp(-max(g0, 0.0) * 1.3);
  // a soft key: the direction wobbles a little per pixel, the samples average it into a penumbra
  vec3 k = normalize(uKey + 0.075 * vec3(hash(gSeed) - 0.5, 0.0, hash(gSeed + 11.3) - 0.5));
  vec2 tb = boxHit(f, k, uBmin, uBmax);
  if (tb.x > tb.y || tb.y < 0.0) return vec3(ao);
  float t = max(tb.x, 0.0) + 0.01;
  float lg = 0.0;
  float ll = 0.0;
  float bag = 0.0;
  vec3 ext = vec3(0.0);
  for (int i = 0; i < 64 + uZero; i++) {
    if (t > tb.y) break;
    vec3 p = f + k * t;
    vec2 pr = prof(vec2(length(p.xz), p.y));
    float g = min(pr.x, sdHandle(p));
    float st;
    if (g < 0.0) {
      st = 0.05;
      lg += st;
    } else if (wet() && pr.y < 0.0 && p.y < surfY(p)) {
      st = 0.1;
      vec3 alb;
      vec4 m = liqAt(p.y, alb);
      ext += (m.rgb + m.a * (1.0 - alb)) * st;
      ll += st;
    } else {
      st = max(0.03, min(g, pr.y > 0.0 ? pr.y : (wet() ? max(p.y - surfY(p), 0.03) : 1.0)));
    }
    if (uBag.x > 0.5) {
      int id;
      float o = sdOpaque(p, id);
      bag = max(bag, 1.0 - smoothstep(0.0, 0.25, o));
      st = min(st, max(o, 0.03));
    }
    t += st;
  }
  vec3 T = exp(-ext);
  float caustic = ll > 0.0 ? 1.1 * smoothstep(0.4, 3.0, ll) * dot(T, vec3(0.33)) : 0.0;
  return ao * exp(-0.35 * lg) * T * (1.0 + caustic) * (1.0 - 0.5 * bag);
}
vec3 background(vec3 p, vec3 d) {
  if (d.y < -1e-4) {
    float t = -p.y / d.y;
    if (t >= 0.0) return uBg * floorShade(p + d * t);
  }
  return uBg;
}
vec3 inLight(vec3 q) {
  float side = clamp(-q.x * 0.22 + q.z * 0.12, -1.0, 1.0);
  return vec3((0.74 + 0.26 * side) * mix(0.78, 1.04, smoothstep(uFloorY, uLevel, q.y)));
}
vec3 shadeOpaque(vec3 p, vec3 d, int id) {
  vec3 n = opaqueNormal(p);
  if (dot(n, d) > 0.0) n = -n;
  float lam = 0.6 + 0.4 * max(dot(n, uKey), 0.0);
  vec3 base;
  if (id == 0) {
    vec3 q = uPouchM * (p - uPouchC);
    base = mix(PAPER, vec3(0.84, 0.64, 0.2), smoothstep(0.55, 0.8, vnoise(q.xy * 5.0 + 3.0)) * 0.8); // flowers inside
    base = mix(base, vec3(0.55, 0.5, 0.3), smoothstep(0.72, 0.9, vnoise(q.xy * 13.0)) * 0.5); // stems
    base *= 1.0 - 0.18 * smoothstep(uPouchB.y - 0.28, uPouchB.y - 0.12, q.y); // the fold at the top
    base = mix(base, base * vec3(0.62, 0.5, 0.33), smoothstep(uBag.y + 0.05, uBag.y - 0.05, p.y)); // wet
  } else if (id == 1) {
    base = vec3(0.9, 0.88, 0.82);
  } else {
    vec3 q = uTagM * (p - uTagC);
    base = vec3(0.94, 0.91, 0.84);
    vec2 u = (q.xy - vec2(0.0, -0.08)) / 0.36;
    float rr = length(u);
    float petal = abs(rr - (0.62 + 0.18 * cos(8.0 * atan(u.y, u.x))));
    float ink = max(1.0 - smoothstep(0.03, 0.1, petal), 1.0 - smoothstep(0.16, 0.22, rr)) * step(rr, 0.9);
    base = mix(base, vec3(0.36, 0.5, 0.3), ink * 0.85); // a printed chamomile
    base *= mix(0.55, 1.0, smoothstep(0.035, 0.06, length(q.xy - vec2(0.0, uTagB.y - 0.12)))); // the punched hole
  }
  return base * lam;
}

// ── the path ─────────────────────────────────────────────────────────────────
vec3 radiance(vec3 ro, vec3 rd) {
  vec2 tb = boxHit(ro, rd, uBmin, uBmax);
  if (tb.x > tb.y || tb.y < 0.0) return background(ro, rd);
  vec3 col = vec3(0.0);
  vec3 thr = vec3(1.0);
  vec3 p = ro + rd * max(tb.x, 0.0);
  vec3 d = rd;
  int med = 0; // 0 air, 1 glass, 2 liquid
  for (int k = 0; k < 10 + uZero; k++) {
    if (max(thr.r, max(thr.g, thr.b)) < 0.004) return col;
    if (med == 0) {
      int hit = 0;
      float t = 0.0;
      for (int i = 0; i < 110 + uZero; i++) {
        vec3 q = p + d * t;
        if (any(lessThan(q, uBmin - 0.05)) || any(greaterThan(q, uBmax + 0.05))) break;
        float g = sdGlass(q);
        float l = sdLiquid(q);
        int oid;
        float o = sdOpaque(q, oid);
        float m = min(g, min(l, o));
        if (m < EPS) {
          hit = m == g ? 1 : (m == l ? 2 : 10 + oid);
          break;
        }
        t += max(m * 0.85, 0.002);
      }
      p += d * t;
      if (hit == 0) return col + thr * background(p, d);
      if (hit >= 10) return col + thr * shadeOpaque(p, d, hit - 10);
      vec3 n = hit == 1 ? glassNormal(p) : surfNormal(p);
      if (dot(n, d) > 0.0) n = -n;
      float ior = hit == 1 ? IOR_G : IOR_L;
      float F = fresnel(-dot(n, d), 1.0, ior);
      col += thr * F * env(reflect(d, n));
      thr *= 1.0 - F;
      d = refract(d, n, 1.0 / ior);
      p -= n * EPS * 2.0;
      med = hit == 1 ? 1 : 2;
    } else if (med == 1) {
      float t = 0.0;
      for (int i = 0; i < 64 + uZero; i++) {
        float g = -sdGlass(p + d * t);
        if (g < EPS) break;
        t += max(g * 0.9, 0.003);
      }
      thr *= exp(-GLASS_ABS * t);
      p += d * t;
      vec3 no = glassNormal(p);
      vec3 n = dot(no, d) > 0.0 ? -no : no;
      bool toLiq = sdLiquid(p - n * 0.01) < 0.0;
      float n2 = toLiq ? IOR_L : 1.0;
      vec3 r = refract(d, n, IOR_G / n2);
      if (dot(r, r) < 0.5) {
        d = reflect(d, n);
        p += n * EPS * 2.0;
        continue;
      }
      float F = fresnel(-dot(n, d), IOR_G, n2);
      col += thr * F * env(reflect(d, n)) * 0.6;
      thr *= 1.0 - F;
      d = r;
      p -= n * EPS * 2.0;
      med = toLiq ? 2 : 0;
    } else {
      float t = 0.0;
      int hit = 0;
      for (int i = 0; i < 110 + uZero; i++) {
        vec3 q = p + d * t;
        float l = -sdLiquid(q);
        int oid;
        float o = sdOpaque(q, oid);
        if (o < EPS) {
          hit = 10 + oid;
          break;
        }
        if (l < EPS) {
          hit = 1;
          break;
        }
        float st = min(l, o);
        if (uFizz.x + uFizz.y > 0.0) {
          float b = sdBubbles(q);
          if (b < 0.003) {
            col += thr * 0.5 * uBg; // a bead: bright, and it hides a little of what is behind
            thr *= 0.62;
            t += 0.07;
            continue;
          }
          st = min(st, max(b, 0.006));
        }
        st = clamp(st * 0.9, 0.004, 0.12);
        vec3 alb;
        vec4 m = liqAt(q.y, alb);
        vec3 ex = m.rgb + m.a;
        vec3 tr = exp(-ex * st);
        col += thr * alb * (m.a / max(ex, vec3(1e-4))) * (1.0 - tr) * inLight(q);
        thr *= tr;
        t += st;
        if (max(thr.r, max(thr.g, thr.b)) < 0.004) return col;
      }
      p += d * t;
      if (hit >= 10) return col + thr * shadeOpaque(p, d, hit - 10);
      if (hit == 0) return col;
      bool wall = prof(vec2(length(p.xz), p.y)).y > p.y - surfY(p);
      if (wall) {
        vec3 no = glassNormal(p);
        vec3 n = dot(no, d) > 0.0 ? -no : no;
        float F = fresnel(-dot(n, d), IOR_L, IOR_G);
        col += thr * F * env(reflect(d, n)) * 0.5;
        thr *= 1.0 - F;
        d = refract(d, n, IOR_L / IOR_G);
        p -= n * EPS * 2.0;
        med = 1;
      } else {
        vec3 no = surfNormal(p);
        vec3 n = dot(no, d) > 0.0 ? -no : no;
        vec3 r = refract(d, n, IOR_L);
        if (dot(r, r) < 0.5) {
          d = reflect(d, n);
          p += n * EPS * 2.0;
          continue;
        }
        thr *= 1.0 - fresnel(-dot(n, d), IOR_L, 1.0);
        d = r;
        p -= n * EPS * 2.0;
        med = 0;
      }
    }
  }
  return col + thr * uBg;
}

void main() {
  vec3 fw = normalize(uTgt - uCam);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(rt, fw);
  vec3 acc = vec3(0.0);
  for (int sy = 0; sy < uSS; sy++) {
    for (int sx = 0; sx < uSS; sx++) {
      vec2 o = uSS == 1 ? vec2(0.0) : vec2(float(sx), float(sy)) * 0.5 - 0.25;
      gSeed = gl_FragCoord.xy + o * 7.0 + float(sx + 2 * sy) * 31.7;
      vec2 uv = (gl_FragCoord.xy + o - 0.5 * uRes) / (0.5 * uRes.y);
      acc += radiance(uCam, normalize(fw + (uv.x * rt + uv.y * up) * uTan));
    }
  }
  vec3 c = acc / float(uSS * uSS);
  c = mix(c, 0.95 + 0.05 * (1.0 - exp(-(c - 0.95) * 6.0)), step(vec3(0.95), c)); // soft shoulder over the sweep
  outColor = vec4(pow(max(c, 0.0), vec3(1.0 / 2.2)), 1.0);
}
`;
