// "Vai com o meu jantar?": do prato para o vinho. Pratos conhecidos são resolvidos aqui no aparelho, na hora e
// sem custo; foto e pratos que a lista não conhece vão para a função `barrica` (IA). Os dois devolvem o mesmo formato:
// { dish, reason, fams[], body, tannin, acidity, tip, source: 'lista' | 'ia' }
import { PREVIEW, currentUser, sb } from './auth.js';
import { game } from './content.js';
import { familyOf, norm, profileOf } from './gosto.js';
import { photoUrl } from './wine.js';

/* [palavras, famílias (a melhor primeiro), corpo, tanino, acidez, peso no prato, motivo] */
const T = [
  [/feijoada|feijao tropeiro|baiao|rabada|mocoto|dobradinha|cassoulet|barreado/, ['tinto', 'espumante'], 3, 3, 4, 4, 'O prato é gorduroso e intenso. A acidez do vinho limpa a boca entre uma garfada e outra.'],
  [/churrasco|picanha|costela|fraldinha|maminha|contra ?file|ancho|bife|steak|carne vermelha|carne assada|file mignon|alcatra|cupim|entrecot/, ['tinto'], 5, 4, 3, 4, 'A gordura e a proteína da carne amaciam o tanino. É o par clássico.'],
  [/carne de sol|carne seca|charque|jaba|escondidinho/, ['tinto'], 4, 3, 4, 4, 'O sal da carne pede fruta madura e frescor, sem tanino demais.'],
  [/hamburguer|burger|cheeseburger/, ['tinto'], 4, 3, 3, 4, 'Carne, queijo e pão pedem um tinto com fruta e corpo médio para cima.'],
  [/carne moida|picadinho|almondega|estrogonofe de carne|strogonoff de carne|ensopad|guisad|carne de panela|carne\b/, ['tinto'], 4, 3, 3, 3, 'O molho e a carne pedem um tinto com corpo, de tanino macio.'],
  [/cordeiro|carneiro|cabrito|bode|javali|cervo/, ['tinto'], 5, 4, 3, 4, 'Carne de sabor forte pede um tinto encorpado, à altura dela.'],
  [/pato|ganso|magret/, ['tinto'], 3, 2, 4, 4, 'A gordura do pato pede acidez, e a carne delicada não quer tanino pesado.'],
  [/porco|pernil|lombo|leitao|costelinha|bacon|torresmo|panceta/, ['tinto', 'branco', 'rose'], 3, 2, 4, 3, 'A gordura do porco pede frescor. Tinto leve ou branco com corpo funcionam.'],
  [/moqueca|bobo|vatapa|caruru|acaraje|leite de coco/, ['branco', 'rose', 'espumante'], 4, 1, 3, 4, 'O dendê e o leite de coco são ricos. Um branco com corpo acompanha sem brigar com o peixe.'],
  [/sushi|sashimi|temaki|ceviche|ostra|marisco|mexilh|vieira/, ['branco', 'espumante'], 2, 1, 5, 4, 'Sabor delicado e salgado do mar pede um branco leve e bem fresco. Tanino aqui deixa gosto metálico.'],
  [/camarao|lagosta|siri|caranguejo|lula|polvo|frutos do mar|paella/, ['branco', 'espumante', 'rose'], 3, 1, 4, 4, 'A doçura dos frutos do mar combina com branco fresco.'],
  [/salmao|atum|bacalhau|tambaqui/, ['branco', 'rose', 'tinto'], 3, 1, 4, 4, 'É um peixe com mais gordura e sabor. Aguenta um branco com corpo e até um tinto bem leve.'],
  [/peixe|tilapia|robalo|linguado|pescad|merluza|truta|sardinha/, ['branco', 'espumante'], 2, 1, 5, 3, 'Peixe leve pede branco leve. A acidez faz o papel do limão.'],
  [/estrogonofe|strogonoff|fricasse|molho branco|bechamel|creme de leite|carbonara|quatro queijos/, ['branco', 'tinto'], 4, 1, 4, 3, 'O creme pede um branco com corpo e acidez para não pesar.'],
  [/frango|galinha|galeto|peru\b|aves?\b|chester/, ['branco', 'tinto', 'rose'], 3, 2, 3, 3, 'Ave é versátil: vai de branco com corpo a tinto leve.'],
  [/lasanha|bolonhesa|macarronada|ragu|molho de tomate|ao sugo|parmegiana|nhoque|espaguete|macarrao|massa/, ['tinto'], 3, 3, 5, 3, 'O tomate é ácido. O vinho precisa ter acidez para não parecer sem graça.'],
  [/pizza|calzone|esfiha/, ['tinto', 'espumante'], 3, 2, 4, 4, 'Tomate e queijo pedem um tinto de acidez viva e tanino leve.'],
  [/risoto|risotto|cogumel|funghi|trufa|shitake|shimeji/, ['tinto', 'branco'], 2, 2, 4, 3, 'O sabor terroso combina com tinto leve ou branco com corpo.'],
  [/curry|picante|pimenta|apimentad|tailand|indian|mexican|taco|burrito|chilli/, ['branco', 'rose', 'espumante'], 2, 1, 3, 4, 'Tanino e álcool aumentam a ardência. Prefira algo gelado, aromático e leve.'],
  [/gorgonzola|roquefort|queijo azul/, ['doce', 'branco'], 5, 2, 3, 4, 'O sal do queijo azul com o doce do vinho é um dos melhores contrastes.'],
  [/parmesao|queijo curado|grana|pecorino|canastra/, ['tinto'], 4, 4, 3, 3, 'Queijo curado tem gordura e sal, que amaciam o tanino.'],
  [/fondue|raclette|brie|camembert|queijo/, ['branco', 'espumante', 'tinto'], 3, 1, 4, 2, 'Queijos cremosos ficam mais leves com a acidez de um branco.'],
  [/presunto|salame|copa\b|frios|embutid|charcut|linguica|calabresa/, ['tinto', 'rose', 'espumante'], 3, 2, 4, 3, 'Sal e gordura pedem fruta e frescor.'],
  [/coxinha|pastel|empada|bolinho|fritura|frit[ao]s?\b|salgadinho|petisco|batata frita/, ['espumante', 'branco', 'rose'], 2, 1, 5, 4, 'A bolha e a acidez cortam a gordura da fritura.'],
  [/quiche|omelete|ovos?\b/, ['espumante', 'branco'], 3, 1, 4, 2, 'O ovo envolve a boca. Espumante e branco fresco limpam.'],
  [/salada|folhas|legume|vegeta|berinjela|abobrinha|quinoa|aspargo|brocol/, ['branco', 'rose', 'espumante'], 2, 1, 4, 2, 'Prato leve e verde pede vinho leve e fresco.'],
  [/chocolate|brownie|brigadeiro|petit gateau/, ['doce'], 5, 3, 2, 5, 'O vinho precisa ser mais doce que a sobremesa. Vinho seco com chocolate fica amargo.'],
  [/sobremesa|bolo|torta doce|pudim|panetone|rabanada|sorvete|doce\b/, ['doce', 'espumante'], 3, 1, 3, 4, 'Escolha um vinho doce ou um espumante moscatel. O vinho não pode ser menos doce que o prato.'],
  [/cuscuz|tapioca|polenta|empanada/, ['tinto', 'branco'], 3, 2, 3, 2, 'O recheio manda no vinho. Um tinto macio é aposta segura.'],
  [/limao|vinagrete|tomate/, [], null, null, 5, 1, ''],
  [/creme|manteiga/, [], 4, null, 4, 1, '']
];
export const FAM_NAME = { tinto: 'tinto', branco: 'branco', rose: 'rosé', espumante: 'espumante', doce: 'vinho doce' };

/** Resolve pelo que está escrito (nome do prato ou ingredientes). null = a lista não conhece. */
export function dishLocal(text) {
  const t = norm(text);
  let hits = T.filter(r => r[0].test(t));
  const main = hits.filter(h => h[1].length).sort((a, b) => b[5] - a[5])[0];
  if (!main) return null;
  // só entram na conta os pedaços que pesam de verdade; tempero ajusta, mas não troca a família do vinho
  hits = hits.filter(h => h === main || h[5] >= main[5] - 1 || !h[1].length);
  const avg = i => { let s = 0, w = 0; for (const h of hits) if (h[i] != null) { const k = h === main ? h[5] * 2 : h[5]; s += h[i] * k; w += k; } return Math.round((s / w) * 10) / 10; };
  return { dish: String(text).trim(), reason: main[6], fams: main[1], body: avg(2), tannin: avg(3), acidity: avg(4), tip: null, source: 'lista' };
}

/** 0 a 10: o quanto o vinho serve para o prato. */
export function dishScore(wine, d) {
  const p = profileOf(wine), i = d.fams.indexOf(p.fam);
  let s = 10 - Math.abs(p.corpo - d.body) * 1.1 - Math.abs(p.acidez - d.acidity) * 0.8 - (p.fam === 'tinto' ? Math.abs(p.tanino - d.tannin) * 0.9 : 0);
  s -= i < 0 ? 5 : i * 0.7;
  return Math.max(0, Math.min(10, s));
}
/** Veredito para uma garrafa: { level: 'otimo' | 'bom' | 'arrisca', title, text } */
export function verdict(wine, d) {
  const s = dishScore(wine, d), p = profileOf(wine), i = d.fams.indexOf(p.fam);
  if (s >= 7.8 && i === 0) return { level: 'otimo', title: 'Pode abrir!', text: d.reason };
  if (s >= 6 && i >= 0) return { level: 'bom', title: 'Funciona', text: `${i ? `Não é a primeira escolha, que seria ${FAM_NAME[d.fams[0]]}, mas acompanha bem.` : 'É o tipo certo de vinho, só não é o par mais exato.'}` };
  const t = i < 0 ? `Para este prato, eu iria de ${d.fams.slice(0, 2).map(f => FAM_NAME[f]).join(' ou ')}.`
    : p.corpo - d.body >= 1.2 ? 'O vinho é mais pesado que o prato e pode esconder o sabor dele.'
    : d.body - p.corpo >= 1.2 ? 'O prato é mais forte que o vinho, que pode sumir na boca.'
    : 'O encaixe não é dos melhores para este prato.';
  return { level: 'arrisca', title: 'Eu guardaria para outra noite', text: t };
}
const COLOR = { tinto: ['red'], branco: ['white', 'pink'] };
/** Até n uvas do nosso conteúdo para o prato. */
export function grapesFor(d, n = 3) {
  const t = norm(d.dish);
  return game.grapes.flatMap(g => {
    const f = ['tinto', 'branco'].find(k => COLOR[k].includes(g.color));
    const i = d.fams.indexOf(f);
    if (i < 0 || /moscat|niagara|isabel|bordo|cereza/.test(g.slug)) return [];
    const direct = g.pratos.some(p => { const w = norm(p).split(' ')[0]; return w.length > 3 && t.includes(w); });
    return [{ g, s: 10 - Math.abs(g.corpo - d.body) * 1.1 - Math.abs(g.acidez - d.acidity) * 0.8 - (f === 'tinto' ? Math.abs(g.tanino - d.tannin) * 0.9 : 0) - i * 1.2 + (direct ? 1.5 : 0) }];
  }).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.g);
}

/** Garrafas da adega da pessoa que servem para o prato, da melhor para a pior. */
export const fromCellar = (cellar, d, n = 3) => Object.values(cellar || {}).filter(b => b.qty > 0)
  .map(b => ({ ...b, s: dishScore(b, d) })).filter(b => b.s >= 6).sort((a, b) => b.s - a.s).slice(0, n);

const TYPES = { tinto: ['tinto'], branco: ['branco'], rose: ['rosé'], espumante: ['espumante'], doce: ['sobremesa', 'fortificado'] };
/** Vinhos do catálogo do Trovino que servem para o prato. */
export async function fromCatalog(d, n = 6, skip) {
  let list;
  if (PREVIEW) list = window.__trovinoCatalog || [];
  else {
    const { data, error } = await sb.from('label_wines').select('*').in('wine_type', d.fams.flatMap(f => TYPES[f] || [])).order('scans_count', { ascending: false }).limit(150);
    if (error) return [];
    list = data || [];
  }
  return list.filter(w => !w.merged_into && w.id !== skip)
    .map(w => ({ ...w, s: dishScore(w, d), product: !!w.product_photo_path || w.product, photo: w.photo || photoUrl(w.product_photo_path) || photoUrl(w.photo_path) || null }))
    .filter(w => w.s >= 7).sort((a, b) => b.s - a.s).slice(0, n);
}

/* ---------- função barrica (IA) ---------- */
export const canAsk = () => PREVIEW || !!currentUser();
async function call(body) {
  if (PREVIEW) return window.__trovinoBarrica(body);
  const { data, error } = await sb.functions.invoke('barrica', { body });
  if (error) {
    let msg = 'O Barrica não conseguiu responder agora. Confira a internet e tente de novo.';
    try { const j = await error.context?.json?.(); if (j?.error) msg = j.error; } catch {}
    throw new Error(msg);
  }
  return data;
}
const slim = w => (w ? { producer: w.producer, name: w.name, wine_type: w.wine_type, grapes: w.grapes, country: w.country, region: w.region, vintage: w.vintage, description: w.description } : null);
/** Prato por foto ou texto que a lista não conhece. */
export async function dishAsk({ text, image }) {
  const r = await call({ action: 'dish', text, image });
  if (!r?.found) throw new Error(r?.reason || 'Não reconheci um prato aí. Tente escrever o nome ou os ingredientes.');
  return { ...r, source: 'ia' };
}
/** Pergunta livre sobre um vinho. history = [{ q, a }] desta conversa. */
export const askBarrica = (question, wine, history = []) => call({ action: 'ask', question, wine: slim(wine), history: history.slice(-3) });
