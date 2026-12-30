// Scanner de rótulos: prepara a foto, fala com a função do Supabase e liga o vinho ao conteúdo do jogo.
import { PREVIEW, sb } from './auth.js';
import { game, units } from './content.js';
import { grapeOf } from './gosto.js';
import { lessonDone, lessonUnlocked } from './rules.js';

export const scanAvailable = !PREVIEW;

/** Reduz a foto (no máx. 1280 px, ou `max`) e devolve JPEG em base64 (sem o prefixo data:). */
export async function prepareImage(file, max = 1280, quality = 0.82) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Não consegui abrir a foto.')); i.src = url; });
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const cv = document.createElement('canvas');
    cv.width = Math.round(im.naturalWidth * k);
    cv.height = Math.round(im.naturalHeight * k);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    const data = cv.toDataURL('image/jpeg', quality);
    return { base64: data.split(',')[1], preview: data };
  } finally { URL.revokeObjectURL(url); }
}

const call = async body => {
  if (PREVIEW && window.__trovinoScan) return window.__trovinoScan(body);
  const { data, error } = await sb.functions.invoke('scan-label', { body });
  if (error) {
    let msg = 'Não consegui ler o rótulo agora. Confira a internet e tente de novo.';
    try { const j = await error.context?.json?.(); if (j?.error) msg = j.error; } catch {}
    throw new Error(msg);
  }
  return data;
};
export const scanLabel = base64 => call({ action: 'scan', image: base64, mime: 'image/jpeg' });
/** Lote: várias garrafas numa foto. Devolve { found, quality: boa|regular|ruim, tip, unidentified, items: [{ count, vintage, confidence, wine }] }. */
export const scanBatch = base64 => call({ action: 'batch', image: base64, mime: 'image/jpeg' });
export const rateScan = (scan_id, rating, note) => call({ action: 'rate', scan_id, rating, note });

/** Nota para um vinho aberto sem leitura (match, adega): o servidor cria o registro da nota. Convidado: fica só no aparelho. */
export const rateWine = (wine_id, rating) => call({ action: 'rate_wine', wine_id, rating });
/** "Não é este vinho": aponta a leitura para o vinho certo (acha ou cria no catálogo). */
export const fixScan = (scan_id, producer, name) => call({ action: 'fix', scan_id, producer, name });

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const COUNTRY = { argentina: 'ar', brasil: 'br', brazil: 'br', chile: 'cl' };

/** O que o jogo tem a ensinar sobre este vinho: uva, região e a melhor lição para praticar. */
export function learnFor(state, wine) {
  const grape = (wine.grapes || []).map(grapeOf).find(Boolean) || null;
  const rn = [norm(wine.region), norm(wine.appellation)].filter(Boolean);
  const region = game.regions.find(r => rn.some(n => n && (n === norm(r.name) || n.includes(norm(r.name))))) || null;
  const country = COUNTRY[norm(wine.country)] || region?.country || null;
  const slugs = [grape?.slug, region?.slug].filter(Boolean);
  // lições que tratam da uva ou da região, na ordem da jornada
  const hits = [];
  for (const u of units) u.lessons.forEach((l, i) => {
    const n = l.exercises.filter(e => e.refs.some(r => slugs.includes(r))).length;
    if (n) hits.push({ unit: u, lesson: l, index: i, n, open: lessonUnlocked(state, u, i), done: lessonDone(state, l.id) });
  });
  const open = hits.filter(h => h.open);
  const pick = open.find(h => !h.done) || open.sort((a, b) => b.n - a.n)[0] || null;
  const locked = !pick ? hits[0] || null : null;
  return { grape, region, country, lesson: pick, locked, inGame: !!(grape || region || country) };
}
