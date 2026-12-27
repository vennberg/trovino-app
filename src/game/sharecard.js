/* Cartão do vinho para compartilhar (WhatsApp, Instagram…): PNG 1080×1350 desenhado no canvas,
   no visual pastel do Trovino: garrafa/foto em destaque, nome, safra, origem, uvas e a sua nota. */
const HERO = { tinto: '#F7A8B8', branco: '#FBF6D9', 'rosé': '#FBD3DB', espumante: '#FFE3C7', fortificado: '#FFE3C7', sobremesa: '#FFD36E' };
const INK = '#1E1A1D', MUTE = '#5E5459', WINE = '#5B2E37';
const loadImg = src => new Promise(ok => {
  if (!src) return ok(null);
  const im = new Image();
  if (!/^data:|^blob:/.test(src)) im.crossOrigin = 'anonymous';
  im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src;
});
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
/** Quebra o texto em linhas que cabem em `max` px; devolve as linhas (até `lines`). */
const wrap = (c, text, max, lines = 2) => {
  const out = []; let cur = '';
  for (const w of String(text).split(/\s+/)) {
    const t = cur ? cur + ' ' + w : w;
    if (c.measureText(t).width <= max || !cur) cur = t; else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].replace(/\s*\S*$/, '…'); }
  return out;
};

export async function wineCard({ wine, vintage, rating, photo, product }) {
  try { await Promise.all(['800 64px Outfit', '600 34px Outfit', '500 30px Outfit'].map(f => document.fonts?.load(f))); } catch {}
  const W = 1080, H = 1350, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const F = (w, s) => `${w} ${s}px Outfit, system-ui, -apple-system, sans-serif`;
  // fundo creme e bloco colorido arredondado em cima
  c.fillStyle = '#FBF7F1'; c.fillRect(0, 0, W, H);
  c.fillStyle = HERO[wine.wine_type] || '#F7A8B8'; rr(c, 0, 0, W, 860, [0, 0, 80, 80]); c.fill();
  // marca
  c.fillStyle = INK; c.font = F(800, 44); c.textBaseline = 'top'; c.fillText('Trovino', 64, 60);
  c.font = F(600, 28); c.fillStyle = MUTE; c.textAlign = 'right'; c.fillText(rating ? 'Eu provei e recomendo' : 'Olha o vinho que eu achei', W - 64, 70); c.textAlign = 'left';
  // foto: produto (contida, com sombra) ou foto do rótulo (cartão arredondado)
  const im = await loadImg(photo);
  if (im) {
    const bw = 470, bh = 700, bx = 64, by = 150;
    c.save();
    if (product) {
      const k = Math.min(bw / im.width, bh / im.height), w = im.width * k, h = im.height * k;
      c.shadowColor = 'rgba(30,26,29,.35)'; c.shadowBlur = 50; c.shadowOffsetY = 30;
      c.drawImage(im, bx + (bw - w) / 2, by + bh - h + 60, w, h);
    } else {
      c.shadowColor = 'rgba(30,26,29,.35)'; c.shadowBlur = 50; c.shadowOffsetY = 30;
      rr(c, bx, by, bw, bh, 44); c.fillStyle = '#fff'; c.fill();
      c.shadowColor = 'transparent'; rr(c, bx, by, bw, bh, 44); c.clip();
      const k = Math.max(bw / im.width, bh / im.height), w = im.width * k, h = im.height * k;
      c.drawImage(im, bx + (bw - w) / 2, by + (bh - h) / 2, w, h);
    }
    c.restore();
  }
  // texto ao lado da foto
  const tx = im ? 580 : 64, tw = W - tx - 64;
  let y = im ? 200 : 180;
  if (wine.wine_type) { c.font = F(600, 32); c.fillStyle = MUTE; c.fillText(wine.wine_type[0].toUpperCase() + wine.wine_type.slice(1), tx, y); y += 52; }
  if (wine.producer) { c.font = F(700, 32); c.fillStyle = 'rgba(30,26,29,.75)'; wrap(c, wine.producer, tw, 1).forEach(l => { c.fillText(l, tx, y); y += 44; }); y += 6; }
  c.font = F(800, im ? 66 : 84); c.fillStyle = INK;
  wrap(c, wine.name, tw, 3).forEach(l => { c.fillText(l, tx, y); y += im ? 70 : 90; });
  if (vintage) { c.font = F(500, im ? 60 : 76); c.fillText(String(vintage), tx, y); y += im ? 76 : 92; }
  c.font = F(500, 30); c.fillStyle = MUTE;
  wrap(c, [wine.region, wine.country].filter(Boolean).join(' · '), tw, 2).forEach(l => { c.fillText(l, tx, y); y += 40; });
  // nota do usuário (estrelas)
  if (rating) {
    y += 18;
    for (let i = 0; i < 5; i++) {
      const cx = tx + 24 + i * 56, cy = y + 24;
      c.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? 11 : 25, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
      c.closePath(); c.fillStyle = i < rating ? '#F4A340' : 'rgba(255,255,255,.7)'; c.fill();
    }
    c.font = F(600, 26); c.fillStyle = MUTE; c.fillText('minha nota', tx, y + 62);
  }
  // faixa de baixo: uvas, álcool, harmonização
  y = 920;
  const chips = [...(wine.grapes || []), wine.alcohol != null ? String(wine.alcohol).replace('.', ',') + '%' : null, wine.appellation].filter(Boolean).slice(0, 4);
  let x = 64; c.font = F(700, 32);
  chips.forEach((t, i) => {
    const w = c.measureText(t).width + 56;
    if (x + w > W - 64) return;
    rr(c, x, y, w, 72, 26); c.fillStyle = i === 0 ? WINE : '#fff'; c.fill();
    if (i) { c.strokeStyle = '#E2D8CE'; c.lineWidth = 3; c.stroke(); }
    c.fillStyle = i === 0 ? '#fff' : INK; c.fillText(t, x + 28, y + 18); x += w + 14;
  });
  if (wine.pairings?.length) {
    c.font = F(600, 30); c.fillStyle = MUTE;
    wrap(c, 'Harmoniza com ' + wine.pairings.slice(0, 3).join(', ').toLowerCase(), W - 128, 2).forEach((l, i) => c.fillText(l, 64, 1030 + i * 42));
  }
  // rodapé
  rr(c, 64, 1180, W - 128, 110, 36); c.fillStyle = INK; c.fill();
  c.fillStyle = '#fff'; c.font = F(800, 34); c.fillText('Descubra vinhos com o Trovino', 104, 1208);
  c.font = F(500, 26); c.fillStyle = '#F7A8B8'; c.fillText('trovino.io · aprenda vinho jogando', 104, 1250);
  try { return cv.toDataURL('image/png'); } catch { return null; } // foto sem CORS: sem imagem, só texto
}

/** Texto que acompanha o cartão (ou vai sozinho, se a imagem falhar). */
export const wineText = ({ wine, vintage, rating }) => [
  `🍷 ${[wine.producer, wine.name, vintage].filter(Boolean).join(' ')}`,
  [[wine.region, wine.country].filter(Boolean).join(', '), wine.grapes?.join(', ')].filter(Boolean).join(' · '),
  rating ? `${'★'.repeat(rating)}${'☆'.repeat(5 - rating)} minha nota` : null,
  'Achei no Trovino: https://trovino.io'
].filter(Boolean).join('\n');
