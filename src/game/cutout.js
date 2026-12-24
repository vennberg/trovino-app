// Garrafa sem cenário: tira o fundo liso da foto de produto (branco, cinza claro ou já transparente)
// e corta as sobras, para a garrafa "flutuar" na Adega e na ficha.
// Roda no aparelho, uma vez por foto (cache em memória e no Cache Storage), sem custo de servidor.
// Fotos com cenário (a do scan, tirada em casa) não passam aqui: precisam de recorte por IA.

/** Fundo da foto: média das bordas, ou 'alpha' se as bordas já são transparentes. */
function borderBg(d, w, h) {
  let n = 0, clear = 0, r = 0, g = 0, b = 0;
  const take = i => { n++; if (d[i + 3] < 24) { clear++; return; } r += d[i]; g += d[i + 1]; b += d[i + 2]; };
  for (let x = 0; x < w; x += 2) { take(x * 4); take(((h - 1) * w + x) * 4); }
  for (let y = 0; y < h; y += 2) { take(y * w * 4); take((y * w + w - 1) * 4); }
  if (clear > n * 0.6) return { alpha: true };
  const k = n - clear || 1;
  return { r: r / k, g: g / k, b: b / k };
}

/**
 * Recorta em cima dos pixels RGBA (Uint8ClampedArray, mexe no próprio array).
 * Inunda a partir das bordas tudo que é parecido com o fundo; a beirada ganha transparência suave.
 * Devolve a caixa da garrafa { x, y, w, h } ou null se a foto não tem fundo liso (aí não recorta).
 */
export function cutoutPixels(d, w, h, { tol = 34, soft = 22 } = {}) {
  const bg = borderBg(d, w, h);
  if (!bg.alpha) {
    // fundo precisa ser claro e liso; foto com cenário fica como está
    const lum = 0.3 * bg.r + 0.59 * bg.g + 0.11 * bg.b;
    if (lum < 170) return null;
    const dist = i => Math.max(Math.abs(d[i] - bg.r), Math.abs(d[i + 1] - bg.g), Math.abs(d[i + 2] - bg.b));
    const seen = new Uint8Array(w * h);
    const stack = [];
    const push = p => { if (!seen[p] && dist(p * 4) <= tol) { seen[p] = 1; stack.push(p); } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (stack.length) {
      const p = stack.pop(), x = p % w;
      if (x > 0) push(p - 1);
      if (x < w - 1) push(p + 1);
      if (p >= w) push(p - w);
      if (p < w * (h - 1)) push(p + w);
    }
    let bgCount = 0;
    for (let p = 0; p < w * h; p++) if (seen[p]) { d[p * 4 + 3] = 0; bgCount++; }
    if (bgCount < w * h * 0.15) return null; // quase nada de fundo: não é foto de produto
    // beirada: pixel da garrafa encostado no fundo fica meio transparente se ainda é parecido com o fundo
    for (let p = 0; p < w * h; p++) {
      if (seen[p]) continue;
      const x = p % w;
      const edge = (x > 0 && seen[p - 1]) || (x < w - 1 && seen[p + 1]) || (p >= w && seen[p - w]) || (p < w * (h - 1) && seen[p + w]);
      if (!edge) continue;
      const t = Math.min(1, (dist(p * 4) - tol) / soft);
      d[p * 4 + 3] = Math.round(d[p * 4 + 3] * Math.max(0.15, t));
    }
  }
  // fica só a maior peça (a garrafa): selos de prêmio, textos e sombras soltas saem
  const lab = new Int32Array(w * h);
  let best = 0, bestSize = 0, id = 0;
  const q = [];
  for (let p0 = 0; p0 < w * h; p0++) {
    if (lab[p0] || d[p0 * 4 + 3] <= 20) continue;
    id++; let size = 0; lab[p0] = id; q.push(p0);
    while (q.length) {
      const p = q.pop(), x = p % w; size++;
      const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p >= w ? p - w : -1, p < w * (h - 1) ? p + w : -1];
      for (const n of nb) if (n >= 0 && !lab[n] && d[n * 4 + 3] > 20) { lab[n] = id; q.push(n); }
    }
    if (size > bestSize) { bestSize = size; best = id; }
  }
  if (!best) return null;
  for (let p = 0; p < w * h; p++) if (lab[p] !== best) d[p * 4 + 3] = 0;
  slimToBottle(d, w, h);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let p = 0; p < w * h; p++) {
    if (d[p * 4 + 3] <= 20) continue;
    const x = p % w, y = (p - x) / w;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  // garrafa em pé é alta e fina; rótulo de perto ou foto deitada não serve de "garrafa"
  return { x: x0, y: y0, w: bw, h: bh, bottle: bw / bh > 0.12 && bw / bh < 0.45 };
}

/**
 * Garrafa é simétrica e nenhuma linha é mais larga que o corpo: em cada linha fica só o trecho
 * em volta do eixo, até a largura do corpo. Tira selo colado na garrafa e sombra no chão.
 */
function slimToBottle(d, w, h) {
  const on = (x, y) => d[(y * w + x) * 4 + 3] > 20;
  const runs = [];
  for (let y = 0; y < h; y++) {
    let a = -1, b = -1;
    for (let x = 0; x < w; x++) if (on(x, y)) { if (a < 0) a = x; b = x; }
    if (a >= 0) runs.push({ y, a, b });
  }
  if (runs.length < 20) return;
  const top = runs[0].y, bot = runs[runs.length - 1].y, H = bot - top;
  // corpo: linhas da metade de baixo; a largura "normal" é o 30º percentil (selo colado só alarga algumas linhas)
  const body = runs.filter(r => r.y > top + H * 0.4 && r.y < top + H * 0.97);
  if (!body.length) return;
  const pick = (arr, q) => arr.sort((m, n) => m - n)[Math.floor((arr.length - 1) * q)];
  const wid = pick(body.map(r => r.b - r.a), 0.3);
  const core = body.filter(r => r.b - r.a <= wid * 1.04);
  const xc = pick(core.map(r => (r.a + r.b) / 2), 0.5);
  const half = wid / 2 * 1.05 + 2;
  for (let y = 0; y < h; y++) {
    // trecho contínuo que passa pelo eixo (ou mais perto dele), limitado à largura do corpo
    let c = Math.round(xc);
    if (!on(c, y)) { let k = 1; while (k < half && !on(c - k, y) && !on(c + k, y)) k++; if (k >= half) { for (let x = 0; x < w; x++) d[(y * w + x) * 4 + 3] = 0; continue; } c = on(c - k, y) ? c - k : c + k; }
    let a = c, b = c;
    while (a > 0 && on(a - 1, y) && xc - (a - 1) <= half) a--;
    while (b < w - 1 && on(b + 1, y) && (b + 1) - xc <= half) b++;
    for (let x = 0; x < w; x++) if (x < a || x > b) d[(y * w + x) * 4 + 3] = 0;
  }
}

// ---------- no navegador ----------
const MAX_H = 720; // basta para a tela; deixa o recorte rápido
const mem = new Map();
const CACHE = 'trovino-cutout-v1';

function loadImg(url) {
  return new Promise((ok, fail) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.decoding = 'async';
    im.onload = () => ok(im);
    im.onerror = fail;
    im.src = url;
  });
}

async function make(url) {
  const im = await loadImg(url);
  const s = Math.min(1, MAX_H / im.naturalHeight);
  const w = Math.max(1, Math.round(im.naturalWidth * s)), h = Math.max(1, Math.round(im.naturalHeight * s));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h);
  const box = cutoutPixels(data.data, w, h);
  if (!box || !box.bottle) return null;
  g.putImageData(data, 0, 0);
  const pad = Math.round(box.h * 0.01);
  const bx = Math.max(0, box.x - pad), by = Math.max(0, box.y - pad);
  const bw = Math.min(w - bx, box.w + pad * 2), bh = Math.min(h - by, box.h + pad * 2);
  const out = document.createElement('canvas');
  out.width = bw; out.height = bh;
  out.getContext('2d').drawImage(c, bx, by, bw, bh, 0, 0, bw, bh);
  return new Promise(ok => out.toBlob(ok, 'image/png'));
}

/** URL (blob:) da garrafa recortada, ou null se a foto não dá para recortar. Guarda o resultado. */
export function cutoutUrl(url) {
  if (!url) return Promise.resolve(null);
  if (mem.has(url)) return mem.get(url);
  const job = (async () => {
    try {
      const store = typeof caches !== 'undefined' ? await caches.open(CACHE).catch(() => null) : null;
      const key = 'https://cutout.trovino/' + encodeURIComponent(url);
      const hit = store && await store.match(key);
      if (hit) { const b = await hit.blob(); return b.size ? URL.createObjectURL(b) : null; }
      const blob = await make(url);
      if (store) store.put(key, new Response(blob || new Blob([]), { headers: { 'Content-Type': 'image/png' } })).catch(() => {});
      return blob ? URL.createObjectURL(blob) : null;
    } catch { return null; }
  })();
  mem.set(url, job);
  return job;
}
