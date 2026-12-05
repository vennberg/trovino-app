// Shaders da biblioteca Scrolltide (Rose Swirl e Chrome Gold), com a biblioteca GLSL compartilhada
// em uma cópia só. O código GLSL é o original; só os comentários foram removidos e a paleta do
// Rose Swirl foi escurecida para servir de fundo a texto.

export const VERTEX = `#version 300 es
void main() {
  float x = float((gl_VertexID & 1) << 2);
  float y = float((gl_VertexID & 2) << 1);
  gl_Position = vec4(x - 1.0, y - 1.0, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform vec2  u_resolution;
uniform float u_time;
uniform float u_progress;
uniform float u_period;
uniform float u_seed;
out vec4 fragColor;
`;

const LIB = `
#define PI  3.141592653589793
#define TAU 6.283185307179586
uint hashU(uvec4 v) {
  uint h = v.x * 0x9E3779B1u;
  h ^= v.y + 0x85EBCA6Bu + (h << 6) + (h >> 2);
  h ^= v.z + 0xC2B2AE35u + (h << 6) + (h >> 2);
  h ^= v.w + 0x27D4EB2Fu + (h << 6) + (h >> 2);
  h ^= h >> 15; h *= 0x2C1B3C6Du;
  h ^= h >> 12; h *= 0x297A2D39u;
  h ^= h >> 15;
  return h;
}
float hash41(vec4 p) { return float(hashU(uvec4(ivec4(p) + 0x8000))) * (1.0 / 4294967296.0); }
float hash21(vec2 p) { return float(hashU(uvec4(ivec4(vec4(p, 0.0, 0.0)) + 0x8000))) * (1.0 / 4294967296.0); }
float vnoise4(vec4 x) {
  vec4 i = floor(x);
  vec4 f = fract(x);
  vec4 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float n0000 = hash41(i + vec4(0.0, 0.0, 0.0, 0.0));
  float n1000 = hash41(i + vec4(1.0, 0.0, 0.0, 0.0));
  float n0100 = hash41(i + vec4(0.0, 1.0, 0.0, 0.0));
  float n1100 = hash41(i + vec4(1.0, 1.0, 0.0, 0.0));
  float n0010 = hash41(i + vec4(0.0, 0.0, 1.0, 0.0));
  float n1010 = hash41(i + vec4(1.0, 0.0, 1.0, 0.0));
  float n0110 = hash41(i + vec4(0.0, 1.0, 1.0, 0.0));
  float n1110 = hash41(i + vec4(1.0, 1.0, 1.0, 0.0));
  float n0001 = hash41(i + vec4(0.0, 0.0, 0.0, 1.0));
  float n1001 = hash41(i + vec4(1.0, 0.0, 0.0, 1.0));
  float n0101 = hash41(i + vec4(0.0, 1.0, 0.0, 1.0));
  float n1101 = hash41(i + vec4(1.0, 1.0, 0.0, 1.0));
  float n0011 = hash41(i + vec4(0.0, 0.0, 1.0, 1.0));
  float n1011 = hash41(i + vec4(1.0, 0.0, 1.0, 1.0));
  float n0111 = hash41(i + vec4(0.0, 1.0, 1.0, 1.0));
  float n1111 = hash41(i + vec4(1.0, 1.0, 1.0, 1.0));
  float a0 = mix(n0000, n1000, u.x);
  float a1 = mix(n0100, n1100, u.x);
  float a2 = mix(n0010, n1010, u.x);
  float a3 = mix(n0110, n1110, u.x);
  float b0 = mix(n0001, n1001, u.x);
  float b1 = mix(n0101, n1101, u.x);
  float b2 = mix(n0011, n1011, u.x);
  float b3 = mix(n0111, n1111, u.x);
  float c0 = mix(a0, a1, u.y);
  float c1 = mix(a2, a3, u.y);
  float d0 = mix(b0, b1, u.y);
  float d1 = mix(b2, b3, u.y);
  return mix(mix(c0, c1, u.z), mix(d0, d1, u.z), u.w) * 2.0 - 1.0;
}
const mat2 FBM_ROT = mat2(0.80, 0.60, -0.60, 0.80);
float fbm4(vec4 p, int octaves, float lacunarity, float gain) {
  float amp = 0.5;
  float sum = 0.0;
  float norm = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= octaves) break;
    sum += amp * vnoise4(p);
    norm += amp;
    p = vec4(FBM_ROT * p.xy, p.zw) * lacunarity + 19.19;
    amp *= gain;
  }
  return sum / max(norm, 1e-5);
}
vec2 loopAxis(float progress, float radius) {
  float a = TAU * fract(progress);
  return vec2(cos(a), sin(a)) * radius;
}
float fbmL(vec2 p, vec2 loop, int octaves) { return fbm4(vec4(p, loop), octaves, 2.0, 0.5); }
vec3 ramp5(float t, vec3 c0, vec3 c1, vec3 c2, vec3 c3, vec3 c4, float s1, float s2, float s3, float s4) {
  t = clamp(t, 0.0, 1.0);
  vec3 c = mix(c0, c1, smoothstep(0.0, s1, t));
  c = mix(c, c2, smoothstep(s1, s2, t));
  c = mix(c, c3, smoothstep(s2, s3, t));
  c = mix(c, c4, smoothstep(s3, s4, t));
  return c;
}
vec3 saturation(vec3 c, float amount) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return mix(vec3(l), c, amount);
}
vec3 contrast(vec3 c, float amount) { return clamp((c - 0.5) * amount + 0.5, 0.0, 1.0); }
vec3 vignette(vec3 c, vec2 uv, float amount, float softness) {
  float d = length(uv - 0.5) * 1.41421356;
  return c * (1.0 - amount * smoothstep(1.0 - softness, 1.0, d));
}
float bayer2(vec2 a) {
  a = mod(floor(a), 2.0);
  return fract(a.x / 2.0 + a.y * a.y * 0.75);
}
#define bayer4(a) (bayer2(0.5 * (a)) * 0.25 + bayer2(a))
#define bayer8(a) (bayer4(0.5 * (a)) * 0.25 + bayer2(a))
vec3 ditherTo(vec3 c, vec2 fragCoord, float levels, float scale) {
  float d = bayer8(fragCoord / max(scale, 0.001)) - 0.5;
  return clamp(floor(c * levels + d + 0.5) / levels, 0.0, 1.0);
}
vec3 addGrain(vec3 c, vec2 fragCoord, float amount, float scale) {
  float g = hash21(floor(fragCoord / max(scale, 0.001))) - 0.5;
  return clamp(c + g * amount, 0.0, 1.0);
}
vec2 aspectUV(vec2 fragCoord, vec2 res) { return (fragCoord - 0.5 * res) / res.y; }
`;

/* Rose Swirl — faixas de rosa e vinho girando em espiral */
export const ROSE_SWIRL = {
  res: 0.7,
  period: 14,
  seed: 26,
  fragment:
    HEAD +
    `
#define PAL_0 vec3(0.043, 0.016, 0.030)
#define PAL_1 vec3(0.180, 0.045, 0.110)
#define PAL_2 vec3(0.440, 0.090, 0.220)
#define PAL_3 vec3(0.780, 0.180, 0.360)
#define PAL_4 vec3(0.960, 0.640, 0.420)
#define SCALE 1.10
#define LOOP_RADIUS 0.55
#define BANDS 3.0
#define TWIST 1.70
#define SPIN 1
#define CORE 0.16
#define GAMMA 1.00
#define OCT_WARP 3
#define WARP_SCALE 0.90
#define WARP 0.42
#define STOP_1 0.26
#define STOP_2 0.50
#define STOP_3 0.74
#define STOP_4 0.94
#define SATURATION 1.06
#define CONTRAST 1.02
#define VIGNETTE 0.24
#define VIGNETTE_SOFT 0.66
#define GRAIN 0.038
#define DITHER_LEVELS 16.0
` +
    LIB +
    `
void main() {
  vec2 fragCoord = gl_FragCoord.xy;
  vec2 uv = fragCoord / u_resolution;
  vec2 p = aspectUV(fragCoord, u_resolution) * SCALE;
  p += vec2(u_seed * 3.71, u_seed * 8.29);
  vec2 loop = loopAxis(u_progress, LOOP_RADIUS);
  vec2 w = vec2(fbmL(p * WARP_SCALE, loop, OCT_WARP), fbmL(p * WARP_SCALE + vec2(5.90, 1.40), loop, OCT_WARP));
  vec2 q = p + w * WARP;
  float r = length(q);
  float a = atan(q.y, q.x);
  float band = a / TAU * BANDS + r * TWIST + u_progress * float(SPIN);
  float t = 1.0 - abs(fract(band) * 2.0 - 1.0);
  t = pow(clamp(t, 0.0, 1.0), GAMMA);
  vec3 col = ramp5(t, PAL_0, PAL_1, PAL_2, PAL_3, PAL_4, STOP_1, STOP_2, STOP_3, STOP_4);
  col = mix(PAL_0, col, smoothstep(0.0, CORE, r));
  col = saturation(col, SATURATION);
  col = contrast(col, CONTRAST);
  col = vignette(col, uv, VIGNETTE, VIGNETTE_SOFT);
  col = addGrain(col, fragCoord, GRAIN, 1.0);
  col = ditherTo(col, fragCoord, DITHER_LEVELS, 1.0);
  fragColor = vec4(col, 1.0);
}`
};

/* Chrome Gold — ouro derretido sob luz dura */
export const CHROME_GOLD = {
  res: 0.45,
  period: 30,
  seed: 8,
  fragment:
    HEAD +
    `
#define PAL_0 vec3(0.039216, 0.027451, 0.011765)
#define PAL_1 vec3(0.231373, 0.164706, 0.062745)
#define PAL_2 vec3(0.658824, 0.462745, 0.164706)
#define PAL_3 vec3(0.941176, 0.768627, 0.388235)
#define PAL_4 vec3(1.000000, 0.964706, 0.866667)
#define SCALE 1.30
#define LOOP_RADIUS 0.60
#define OCT_WARP 3
#define OCT_BASE 4
#define WARP 1.60
#define EPS 0.004
#define RELIEF 0.55
#define LIGHT_X -0.45
#define LIGHT_Y 0.70
#define DIFFUSE 0.85
#define SHEEN 0.55
#define FIELD_TINT 0.18
#define BIAS 0.05
#define SHINE 42.0
#define SPEC 0.55
#define FRESNEL 2.40
#define STOP_1 0.26
#define STOP_2 0.48
#define STOP_3 0.72
#define STOP_4 0.95
#define SATURATION 1.05
#define CONTRAST 1.06
#define VIGNETTE 0.22
#define VIGNETTE_SOFT 0.65
#define GRAIN 0.035
#define DITHER_LEVELS 18.0
` +
    LIB +
    `
float heightField(vec2 q, vec2 loop) {
  vec2 w = vec2(fbmL(q, loop, OCT_WARP), fbmL(q + vec2(4.10, 1.90), loop, OCT_WARP));
  return fbmL(q + WARP * w, loop, OCT_BASE);
}
void main() {
  vec2 fragCoord = gl_FragCoord.xy;
  vec2 uv = fragCoord / u_resolution;
  vec2 p = aspectUV(fragCoord, u_resolution) * SCALE;
  p += vec2(u_seed * 9.13, u_seed * 4.77);
  vec2 loop = loopAxis(u_progress, LOOP_RADIUS);
  float e = EPS;
  float h = heightField(p, loop);
  float hx = heightField(p + vec2(e, 0.0), loop);
  float hy = heightField(p + vec2(0.0, e), loop);
  vec3 n = normalize(vec3((h - hx) / e, (h - hy) / e, RELIEF));
  vec3 L = normalize(vec3(LIGHT_X, LIGHT_Y, 1.0));
  float diff = max(dot(n, L), 0.0);
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), SHINE);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), FRESNEL);
  float shade = clamp(diff * DIFFUSE + fres * SHEEN + h * FIELD_TINT + BIAS, 0.0, 1.0);
  vec3 col = ramp5(shade, PAL_0, PAL_1, PAL_2, PAL_3, PAL_4, STOP_1, STOP_2, STOP_3, STOP_4);
  col += spec * SPEC * vec3(1.0);
  col = saturation(col, SATURATION);
  col = contrast(col, CONTRAST);
  col = vignette(col, uv, VIGNETTE, VIGNETTE_SOFT);
  col = addGrain(col, fragCoord, GRAIN, 1.0);
  col = ditherTo(col, fragCoord, DITHER_LEVELS, 1.0);
  fragColor = vec4(col, 1.0);
}`
};
