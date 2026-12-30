// O sabor de um vinho em números simples (1 a 5) e o quanto ele combina com quem está usando o app.
// Ordem da fonte: 1) estimativa da leitura do rótulo (wine.taste); 2) a uva do nosso conteúdo, só se a cor
// dela bate com o vinho (um espumante branco de Syrah não tem o tanino de um Syrah); 3) o estilo do vinho.
import { game } from './content.js';
import { styleOf } from './cellar.js';

export const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const AROMAS = new Set(game.aromas.map(a => a.slug));
const ALIAS = { shiraz: 'syrah', carmenere: 'carmenere', garnacha: 'garnacha', grenache: 'garnacha', primitivo: 'zinfandel', albarino: 'alvarinho', prosecco: 'glera', 'pinot gris': 'pinot_grigio', 'pinot nero': 'pinot_noir', 'moscato bianco': 'moscato_canelli', moscato: 'moscato_canelli', moscatel: 'moscatel_de_alejandria', 'aragonez': 'tempranillo', 'tinta roriz': 'tempranillo' };
/** A uva do nosso conteúdo que bate com o nome lido ("Shiraz" → Syrah; "Brunello (Sangiovese Grosso)" → Sangiovese). */
export function grapeOf(name) {
  const n = norm(name);
  if (!n) return null;
  return game.grapes.find(g => norm(g.name) === n || norm(g.slug) === n)
    || game.grapes.find(g => g.slug === ALIAS[n])
    || game.grapes.find(g => n.length > 6 && (` ${n} `.includes(` ${norm(g.slug)} `))) || null;
}

const STYLE = {
  tinto_leve: { corpo: 2, tanino: 2, acidez: 3, temp: '12 a 14 °C', aromas: ['aroma_cherry', 'aroma_red_berries', 'aroma_violet'] },
  tinto_encorpado: { corpo: 4, tanino: 4, acidez: 3, temp: '16 a 18 °C', aromas: ['aroma_blackberry', 'aroma_plum', 'aroma_black_pepper'] },
  branco: { corpo: 2, tanino: 1, acidez: 4, temp: '8 a 10 °C', aromas: ['aroma_citrus', 'aroma_green_apple', 'aroma_white_fruit'] },
  rose: { corpo: 2, tanino: 1, acidez: 4, temp: '8 a 10 °C', aromas: ['aroma_strawberry', 'aroma_raspberry', 'aroma_citrus'] },
  espumante: { corpo: 2, tanino: 1, acidez: 4, temp: '6 a 8 °C', aromas: ['aroma_green_apple', 'aroma_citrus', 'aroma_peach'] },
  fortificado: { corpo: 5, tanino: 3, acidez: 2, temp: '14 a 16 °C', aromas: ['aroma_dried_fig', 'aroma_caramel', 'aroma_chocolate'] }
};
/** família do vinho: tinto | branco | rose | espumante | doce */
export const familyOf = w => { const s = styleOf(w); return s.startsWith('tinto') ? 'tinto' : s === 'fortificado' ? 'doce' : s; };
const COLOR_OK = { tinto: ['red'], branco: ['white', 'pink'], rose: [], espumante: [], doce: [] };
const lvl = v => { const n = Number(v); return v != null && Number.isFinite(n) && n >= 1 && n <= 5 ? n : null; };
const mean = (l, k) => Math.round((l.reduce((a, g) => a + g[k], 0) / l.length) * 10) / 10;

/** { corpo, tanino, acidez, temp, aromas[], from: 'leitura' | 'uva' | 'estilo', grapes[], guess[] } */
export function profileOf(wine) {
  const st = STYLE[styleOf(wine)], fam = familyOf(wine), t = wine?.taste || {};
  const read = [...new Set((wine?.grapes || []).map(grapeOf).filter(Boolean))];
  const fit = read.filter(g => COLOR_OK[fam].includes(g.color));
  const base = fit.length ? { corpo: mean(fit, 'corpo'), tanino: mean(fit, 'tanino'), acidez: mean(fit, 'acidez'), temp: fit[0].temp } : st;
  const got = lvl(t.body) && lvl(t.acidity);
  const own = (t.aromas || []).filter(a => AROMAS.has(a));
  const fromGrape = [...new Set(fit.flatMap(g => g.aromas))].filter(a => a !== 'aroma_floral');
  return {
    corpo: lvl(t.body) ?? base.corpo, acidez: lvl(t.acidity) ?? base.acidez,
    tanino: fam === 'tinto' ? lvl(t.tannin) ?? base.tanino : 1,
    temp: t.serve || base.temp,
    aromas: (own.length ? own : fromGrape.length ? fromGrape : st.aromas).slice(0, 5),
    from: got ? 'leitura' : fit.length ? 'uva' : 'estilo',
    grapes: read, guess: wine?.grapes?.length ? [] : (t.grapes_guess || []).slice(0, 4), fam
  };
}

export const MIN_NOTES = 3;
const keyOf = w => w.id || norm(`${w.producer || ''} ${w.name}`);
const dist = (a, b) => (Math.abs(a.corpo - b.corpo) + Math.abs(a.acidez - b.acidez) + (a.fam === 'tinto' && b.fam === 'tinto' ? Math.abs(a.tanino - b.tanino) : 0)) / (a.fam === 'tinto' && b.fam === 'tinto' ? 3 : 2);
/** 0 a 1: o quanto dois vinhos se parecem na boca (família 45%, corpo/tanino/acidez 35%, uva 20%). */
function alike(w, p, x) {
  const q = profileOf(x);
  const fam = p.fam === q.fam ? 1 : [p.fam, q.fam].every(f => ['branco', 'rose', 'espumante'].includes(f)) ? 0.5 : 0;
  const gx = new Set((x.grapes || []).map(norm));
  const uva = (w.grapes || []).some(g => gx.has(norm(g))) ? 1 : 0;
  return { s: fam * 0.45 + Math.max(0, 1 - dist(p, q) / 2.5) * 0.35 + uva * 0.2, q, uva, fam };
}
const short = w => [w.producer && !norm(w.name).includes(norm(w.producer)) ? w.producer : null, w.name].filter(Boolean).join(' ');
const FAM_PT = { tinto: 'tintos', branco: 'brancos', rose: 'rosés', espumante: 'espumantes', doce: 'vinhos doces' };
const why = (a, w, p) => a.uva ? 'tem a mesma uva'
  : a.fam === 1 && Math.abs(a.q.corpo - p.corpo) <= 1 ? `também é ${{ tinto: 'tinto', branco: 'branco', rose: 'rosé', espumante: 'espumante', doce: 'doce' }[p.fam]}, com corpo parecido`
  : a.fam === 1 ? `também é ${{ tinto: 'tinto', branco: 'branco', rose: 'rosé', espumante: 'espumante', doce: 'doce' }[p.fam]}` : 'tem frescor parecido';

/** Combina com você? level: need | love | good | new | meh. Nunca devolve porcentagem: diz o motivo em uma frase. */
export function forYou(wine, scans) {
  const key = keyOf(wine), seen = new Set(), rated = [];
  for (const x of scans || []) { const k = keyOf(x); if (x.rating && k !== key && !seen.has(k)) { seen.add(k); rated.push(x); } }
  if (rated.length < MIN_NOTES) return { level: 'need', n: rated.length, left: MIN_NOTES - rated.length };
  const p = profileOf(wine);
  const near = rated.map(x => ({ x, ...alike(wine, p, x) })).sort((a, b) => b.s - a.s || b.x.rating - a.x.rating);
  const close = near.filter(a => a.s >= 0.55);
  if (!close.length) {
    const count = {}; rated.filter(x => x.rating >= 4).forEach(x => { const f = familyOf(x); count[f] = (count[f] || 0) + 1; });
    const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0];
    return { level: 'new', title: 'Diferente do seu habitual', text: top && top !== p.fam ? `Você costuma gostar de ${FAM_PT[top]}, e este vai por outro caminho. Bom para explorar.` : 'Você ainda não avaliou nada parecido. Bom para explorar.' };
  }
  const sum = close.reduce((a, c) => a + c.s, 0), avg = close.reduce((a, c) => a + c.s * c.x.rating, 0) / sum;
  const stars = r => `${r} ${r === 1 ? 'estrela' : 'estrelas'}`;
  const liked = close.find(c => c.x.rating >= 4), bad = close.find(c => c.x.rating <= 2);
  if (avg >= 4.2 && liked) return { level: 'love', title: 'Tem a sua cara', ref: liked.x, text: `Você deu ${stars(liked.x.rating)} ao ${short(liked.x)}, e este ${why(liked, wine, p)}.` };
  if (avg >= 3.2 && liked) return { level: 'good', title: 'Deve agradar', ref: liked.x, text: `Você deu ${stars(liked.x.rating)} ao ${short(liked.x)}, e este ${why(liked, wine, p)}.` };
  if (avg < 2.8 && bad) return { level: 'meh', title: 'Talvez não seja o seu estilo', ref: bad.x, text: `Você deu ${stars(bad.x.rating)} ao ${short(bad.x)}, e este ${why(bad, wine, p)}.` };
  return { level: 'good', title: 'Pode agradar', text: 'Suas notas para vinhos parecidos ficaram no meio do caminho. Prove e conte como foi.' };
}
