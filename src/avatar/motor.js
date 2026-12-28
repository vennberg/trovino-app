// Avatar ilustrado: empilha recortes em cinza (public/img/avatar) e pinta cada um na hora.
// Coordenadas numa tela de 768 x 1360; a posição de cada recorte está em pecas.json (gerado por scripts/avatar/build.py).
import P from './pecas.json';

export const W = 768, H = 1360;
const BASE = 'img/avatar/';
const imgs = new Map(), tintas = new Map();
function img(n) { let p = imgs.get(n); if (!p) { p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { imgs.delete(n); no(new Error('sem imagem ' + n)); }; i.src = BASE + n + '.webp'; }); imgs.set(n, p); } return p; }
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const PELE_REF = [238, 186, 152];
function pinta(i, cor, pele) {
  const c = tela(i.width, i.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
  const D = g.getImageData(0, 0, c.width, c.height), d = D.data, k = rgb(cor);
  if (pele) { // a pele é o que tem saturação quente; dentes, olhos e malha cinza ficam como estão
    const r = k.map((v, j) => v / PELE_REF[j]);
    for (let p = 0; p < d.length; p += 4) { if (!d[p + 3]) continue; const a = d[p], b = d[p + 1], e = d[p + 2], mx = Math.max(a, b, e); if (mx > 120 && (a < b || b < e - 6)) continue; let w = Math.max(((mx - Math.min(a, b, e)) / (mx || 1) - .1) / .12, (120 - mx) / 30); if (w <= 0) continue; if (w > 1) w = 1; d[p] = a * (1 - w + r[0] * w); d[p + 1] = b * (1 - w + r[1] * w); d[p + 2] = e * (1 - w + r[2] * w); }
  } else {
    const lum = (k[0] * .3 + k[1] * .59 + k[2] * .11) / 255, ex = 1.15 - .45 * Math.max(0, lum - .45) / .55, L = [0, 1, 2].map(j => Uint8ClampedArray.from({ length: 256 }, (_, v) => { const t = v / 170; return t <= 1 ? k[j] * t ** ex : k[j] + (255 - k[j]) * (t - 1) * .9; }));
    for (let p = 0; p < d.length; p += 4) { const v = d[p]; d[p] = L[0][v]; d[p + 1] = L[1][v]; d[p + 2] = L[2][v]; }
  }
  g.putImageData(D, 0, 0); return c;
}
async function camada(n, cor, pele) { const i = await img(n); if (!cor) return i; const k = n + cor; let c = tintas.get(k); if (c) tintas.delete(k); else c = pinta(i, cor, pele); tintas.set(k, c); if (tintas.size > 60) tintas.delete(tintas.keys().next().value); return c; }
// ajuste da cabeça de cada corpo em relação à cabeça média: desloca x, y e largura
const AJ_CAB = { m0: [0, 0, 1], m1: [0, 0, 1], m2: [0, 0, 1.095], f0: [0, 0, 1], f1: [0, 0, 1], f2: [0, -.5, 1.02] };
const AJ_OLHO = { m2: [-1.5, .5, 1], f2: [0, -.5, 1] };
function plano(c) {
  const s = c.sexo, id = s + c.corpo, cab = AJ_CAB[id], olho = AJ_OLHO[id] || [0, 0, 1];
  const inteiro = c.top === 'vestido' || c.top === 'gala', terno = c.top === 'gala' && s === 'm';
  const corpo = [], tira = [], pele = [], roupa = [], rosto = [], cabelo = [], fim = [];
  const poe = (l, n, k, cor, aj, ehPele) => { const b = P[n]?.[k]; if (b) l.push({ n: n + '.' + k, b, cor, aj, pele: ehPele }); };
  poe(corpo, 'b' + id, 0, c.pele, null, true);
  const top = id + '-' + c.top, baixo = inteiro ? null : id + '-' + c.baixo, pe = terno ? null : id + '-' + c.pe;
  for (const n of [baixo, top, pe]) if (n) { poe(tira, n, 'x'); poe(pele, n, 'p', c.pele, null, true); }
  if (pe) poe(roupa, pe, 0, c.corPe);
  if (baixo) poe(roupa, baixo, 0, c.corBaixo);
  const X = { blazer: { 1: '#F6F2EA' }, colete: { 1: '#F6F2EA', 2: '#8A2140' }, sommelier: { 0: '#34323B', 1: '#F6F2EA', 2: c.corTop }, gala: { 1: '#F8F5EE', 2: '#8A2140' } }[c.top] || {};
  for (const k of [1, 0, 2]) poe(roupa, top, k, X[k] || c.corTop);
  if (c.rosto > 1) poe(rosto, `r${s}-${c.rosto}`, 0, c.pele, olho, true);
  if (s === 'm' && c.barba !== 'nada') { const g = c.barba === 'barba' && c.corpo === 2; poe(rosto, g ? 'xm2-barba' : 'xm-' + c.barba, 0, c.corCabelo, g ? null : olho); }
  if (s === 'f' && c.brinco !== 'nada') poe(rosto, 'bf-' + c.brinco, 0, c.corBrinco, cab);
  if (c.oculos !== 'nada') { poe(rosto, `o${s}-${c.oculos}`, 1, '#3A3440', cab); poe(rosto, `o${s}-${c.oculos}`, 0, c.corOculos, cab); }
  const h = c['cab_' + s]; if (h !== 'careca') poe(cabelo, `h${s}-${h}`, 0, c.corCabelo, cab);
  let corte = null;
  if (c.chapeu !== 'nada') { const n = `c${s}-${c.chapeu}`, palha = c.chapeu === 'palha'; corte = P[n].corte.map(([x, y]) => [384 + (x - 384) * cab[2], y + cab[1]]); poe(fim, n, 0, palha ? '#E8CB8C' : c.corChapeu, cab); poe(fim, n, 1, c.corChapeu, cab); }
  return { corpo, tira, pele, roupa, rosto, cabelo, corte, fim };
}
const caixa = ({ b, aj }) => aj ? [384 + (b[0] - 384) * aj[2] + aj[0], b[1] + aj[1], b[2] * aj[2], b[3]] : b;
// desenha o recorte [x, y, w, h] da pessoa numa tela de pw x ph pixels; fundo: cor opcional atrás
export async function monta(c, r, pw, ph, fundo) {
  const p = plano(c), dentro = l => { const b = caixa(l); return b[0] < r[0] + r[2] && b[0] + b[2] > r[0] && b[1] < r[1] + r[3] && b[1] + b[3] > r[1]; };
  for (const k of ['corpo', 'tira', 'pele', 'roupa', 'rosto', 'cabelo', 'fim']) p[k] = p[k].filter(dentro); // só baixa e pinta o que aparece no recorte
  const todas = [...p.corpo, ...p.tira, ...p.pele, ...p.roupa, ...p.rosto, ...p.cabelo, ...p.fim];
  const im = new Map(await Promise.all(todas.map(async l => [l, await camada(l.n, l.cor, l.pele)])));
  const novo = () => { const t = tela(pw, ph), g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.setTransform(pw / r[2], 0, 0, ph / r[3], -r[0] * pw / r[2], -r[1] * ph / r[3]); return g; };
  const por = (g, l) => l.forEach(q => g.drawImage(im.get(q), ...caixa(q)));
  const G = novo(); por(G, p.corpo);
  if (p.tira.length) { G.globalCompositeOperation = 'destination-out'; por(G, p.tira); G.globalCompositeOperation = 'source-over'; }
  por(G, p.pele); por(G, p.roupa); por(G, p.rosto);
  if (p.cabelo.length) {
    if (!p.corte) por(G, p.cabelo);
    else { const h = novo(), k = p.corte, u = k[k.length - 1]; por(h, p.cabelo); h.globalCompositeOperation = 'destination-out'; h.beginPath();
      const cx = caixa(p.cabelo[0]), E = Math.max(8, k[0][0] - cx[0]), D = Math.max(8, cx[0] + cx[2] - u[0]);
      // volume que sobra dos lados do chapéu cai em curva, com borda de cachinhos
      const cai = (t, L) => L * .8 * (1 - Math.sqrt(1 - t * t)) + (L > 25 ? Math.abs(Math.sin(t * L / 7)) * -3.5 : 0) - 5;
      h.moveTo(k[0][0] - E - 9, 0); h.lineTo(k[0][0] - E - 9, k[0][1] + E);
      for (let t = 1; t > 0; t -= .02) h.lineTo(k[0][0] - t * E, k[0][1] + cai(t, E)); k.forEach(([x, y]) => h.lineTo(x, y - 5)); for (let t = .02; t <= 1; t += .02) h.lineTo(u[0] + t * D, u[1] + cai(t, D));
      h.lineTo(u[0] + D + 9, u[1] + D); h.lineTo(u[0] + D + 9, 0); h.fill(); G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.drawImage(h.canvas, 0, 0); G.restore(); }
  }
  por(G, p.fim);
  if (fundo) { G.globalCompositeOperation = 'destination-over'; G.setTransform(1, 0, 0, 1, 0, 0); G.fillStyle = fundo; G.fillRect(0, 0, pw, ph); }
  return G.canvas;
}
