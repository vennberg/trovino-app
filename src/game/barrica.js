// Curiosidades do Barrica na ficha do vinho. Regra: ele só diz o que o Trovino consegue garantir.
// Fonte: o conteúdo curado do jogo (origem e resumo de uvas, regiões, países e vinícolas) e as
// curiosidades extras revisadas em src/data/facts.json. Nada de IA aqui; a curiosidade da vinícola
// escrita pela IA fica gravada no catálogo e só aparece numa fatia futura, depois de revisada.
import F from '../data/facts.json';
import { countryBySlug, game } from './content.js';
import { STYLES, styleOf } from './cellar.js';

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const STOP = new Set(['bodega', 'bodegas', 'vina', 'vinedos', 'vinicola', 'vinhos', 'wines', 'winery', 'familia', 'family', 'vineyards', 'cave', 'casa', 'de', 'del', 'do', 'da', 'la', 'los', 'y', 'e']);
const words = s => norm(s).split(' ').filter(w => w.length > 2 && !STOP.has(w));

/** Frases curtas de um texto curado (corta em ponto final; ignora pedaços pequenos demais). */
function sentences(text) {
  if (!text) return [];
  return String(text)
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ"“(])/)
    .map(t => t.trim())
    .filter(t => t.length >= 30 && t.length <= 260);
}

/** Vinícola do conteúdo do jogo que bate com o produtor lido no rótulo (todas as palavras-chave do produtor). */
export function wineryFor(producer) {
  const p = words(producer);
  if (!p.length) return null;
  return game.wineries.find(w => { const n = new Set(words(w.name)); return p.every(x => n.has(x)); }) || null;
}

/**
 * Lista de curiosidades para a ficha: { topic, label, text }.
 * Ordem: uma de cada assunto primeiro (uva, região, país, vinícola), depois o resto; máximo 8.
 */
export function factsFor(wine, learn) {
  const groups = [];
  const g = learn?.grape;
  if (g) {
    const extra = F.grapes?.[g.slug] || [];
    const origin = g.origin ? [`De onde vem a ${g.name}: ${g.origin.replace(/\.$/, '')}.`] : [];
    groups.push({ topic: 'grape', label: `Uva · ${g.name}`, items: [...extra, ...origin, ...sentences(g.summary)] });
  }
  const r = learn?.region;
  if (r) groups.push({ topic: 'region', label: `Região · ${r.name}`, items: sentences(r.summary) });
  const c = countryBySlug[learn?.country || r?.country];
  if (c && c.slug !== 'escola') groups.push({ topic: 'country', label: `País · ${c.name}`, items: sentences(c.summary) });
  const w = wineryFor(wine?.producer);
  if (w) groups.push({ topic: 'winery', label: 'Vinícola', items: sentences(w.summary) });

  const out = [];
  const seen = new Set();
  const add = (grp, text) => { const k = norm(text); if (!seen.has(k)) { seen.add(k); out.push({ topic: grp.topic, label: grp.label, text }); } };
  for (const grp of groups) if (grp.items[0]) add(grp, grp.items[0]);
  for (const grp of groups) for (const t of grp.items.slice(1)) add(grp, t);

  // sem nada do jogo: uma curiosidade geral do estilo, para o balão nunca ficar vazio
  if (!out.length) { const st = STYLES[styleOf(wine)]; out.push({ topic: 'style', label: st.name, text: st.fact }); }
  return out.slice(0, 8);
}
