import G from '../data/game.json';

// Países novos ficam num arquivo cada (src/data/paises/<slug>.json, gerado por scripts/paises/<slug>.py)
// e entram aqui no jogo. Assim cada país é produzido e revisado à parte, sem mexer no game.json.
const PACKS = import.meta.glob('../data/paises/*.json', { eager: true, import: 'default' });
for (const pack of Object.values(PACKS)) {
  for (const k of ['countries', 'units', 'regions', 'grapes', 'concepts', 'pages', 'marks', 'badges', 'wineries', 'wines'])
    if (pack[k]) G[k].push(...pack[k]);
  Object.assign(G.names, pack.names || {});
  for (const c of pack.countries || []) {
    if (c.world && !G.world.spots.some(s => s.slug === c.slug)) G.world.spots.push({ slug: c.slug, ...c.world });
    G.soon = G.soon.filter(s => s.slug !== c.slug);
  }
}

export const game = G;
export const countries = G.countries;
export const units = G.units;
export const unitByCode = Object.fromEntries(units.map(u => [u.code, u]));
export const school = G.school;
export const SCHOOL = school.slug; // 'escola': trilha básica, sem país, que vem antes dos países
/** países + a Escola do Vinho (a escola não entra em `countries`, que lista só países reais) */
export const countryBySlug = Object.fromEntries([...countries, school].map(c => [c.slug, c]));
export const unitsOf = country => units.filter(u => u.country === country);
export const regionBySlug = Object.fromEntries(G.regions.map(r => [r.slug, r]));
export const conceptBySlug = Object.fromEntries(G.concepts.map(c => [c.slug, c]));
export const aromaBySlug = Object.fromEntries(G.aromas.map(a => [a.slug, a]));
export const grapeBySlug = Object.fromEntries(G.grapes.map(g => [g.slug, g]));
export const wineBySlug = Object.fromEntries(G.wines.map(w => [w.slug, w]));
export const wineryBySlug = Object.fromEntries(G.wineries.map(w => [w.slug, w]));
export const nameOf = slug => G.names[slug] || slug;

export const lessonIndex = {};
export const exerciseIndex = {};
for (const u of units)
  u.lessons.forEach((l, i) => {
    lessonIndex[l.id] = { lesson: l, unit: u, index: i };
    for (const e of l.exercises) exerciseIndex[e.id] = { ex: e, lesson: l, unit: u };
  });

export const img = {
  map: (name, sm) => `img/maps/${name}${sm ? '-sm' : ''}.webp`,
  char: (g, lvl, alt) => `img/chars/${g}${lvl}${alt ? 'b' : ''}.webp`,
  face: (g, lvl) => `img/chars/${g}${lvl}-face.webp`,
  chest: r => `img/chests/${r}.webp`,
  seal: (cat, rarity) => `img/seals/r${SEAL_ROW[cat] || 2}-${rarity}.webp`
};
const SEAL_ROW = { country: 1, region: 2, designation: 2, winery: 3, grape: 4, style: 5, tasting: 5, terroir: 6, concept: 6, pairing: 7, skill: 1 };

export const FLAG = { escola: '🍇', ar: '🇦🇷', br: '🇧🇷', cl: '🇨🇱', ...Object.fromEntries(countries.filter(c => c.flag).map(c => [c.slug, c.flag])) };
/** nome curto da trilha com o artigo certo: "da Escola do Vinho", "do Brasil", "da Argentina" */
export const trackOf = slug => { const c = countryBySlug[slug]; return { name: c?.name || '', de: (c?.article ? c.article + ' ' : slug === 'br' ? 'do ' : 'da ') + (c?.name || '') }; };
export const SOON_NAMES = { uy: 'Uruguai', us: 'Estados Unidos', fr: 'França', es: 'Espanha', pt: 'Portugal', it: 'Itália', za: 'África do Sul', au: 'Austrália' };
export const RARITY_PT = { common: 'Comum', rare: 'Raro', epic: 'Épico', legendary: 'Lendário' };
export const CAT_PT = { country: 'Países', region: 'Regiões', designation: 'Denominações', winery: 'Vinícolas', grape: 'Uvas', style: 'Estilos', terroir: 'Terroir', pairing: 'Harmonização', skill: 'Habilidade', concept: 'Fundamentos', tasting: 'Degustação' };
export const TYPE_PT = {
  multiple_choice: 'Escolha', true_false: 'Verdadeiro ou falso', match_pairs: 'Ligue os pares', ordering: 'Coloque em ordem', map_tap: 'No mapa',
  label_identify: 'Leia o rótulo', aroma_wheel: 'Roda de aromas', pairing_choice: 'Harmonização', fill_blank: 'Complete a frase'
};
