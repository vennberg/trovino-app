// Trovino — decide se dois rótulos são o mesmo vinho, tolerando acento, erro de leitura ("Pico" x "Bico") e produtor
// escrito de outro jeito ("Esporão" x "Herdade do Esporão"). Na dúvida, prefere NÃO juntar: um vinho a mais no
// catálogo é fácil de unir depois; dois vinhos diferentes na mesma ficha estragam as notas dos dois.
export type Label = { producer?: string | null; name: string; wine_type?: string | null };

export const norm = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export const keyOf = (producer: string | null | undefined, name: string) => `${norm(producer)}|${norm(name)}`;

const set = (s: string) => new Set(s.split(" "));
const STOP = set("de do da dos das del della di la el le les the of e y et and vinho vino wine vin tinto branco blanco bianco red white");
const HOUSE = set("vinicola vinicolas vinhos vinedos vinhedos vineyards wines winery bodega bodegas quinta herdade casa cantina cantine chateau domaine estate vina finca sa ltda s a");
// palavras que separam um vinho do outro na mesma vinícola: precisam estar iguais nos dois lados
const STRICT = set("reserva reservado reserve riserva gran grande grand super premium especial selecao seleccion escolha colheita brut extra nature demi sec seco doce rose rosado crianza roble joven blend natural late harvest edicao edicion limited " +
  "malbec cabernet sauvignon franc merlot carmenere syrah shiraz pinot noir grigio gris chardonnay blanc riesling moscato moscatel moscadel tannat tempranillo sangiovese nebbiolo barbera alvarinho torrontes viognier semillon gewurztraminer touriga nacional bonarda petit verdot verdejo glera prosecco zinfandel primitivo garnacha grenache");
const GENERIC = (t: string) => STRICT.has(t) || /^\d+$/.test(t) || t.length < 3;

const words = (s: string | null | undefined, drop: Set<string>[]) => norm(s).split(" ").filter((t) => t && !drop.some((d) => d.has(t)));

function lev(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
/** 0 a 1 entre duas palavras; palavra curta, número e palavra que distingue o vinho só valem se iguais. */
const near = (a: string, b: string) => {
  if (a === b) return 1;
  if (a.length < 4 || b.length < 4 || GENERIC(a) || GENERIC(b)) return 0;
  const s = 1 - lev(a, b) / Math.max(a.length, b.length);
  return s >= 0.75 ? s : 0;
};
/** Emparelha as palavras e devolve a soma das semelhanças. */
function pair(A: string[], B: string[]) {
  const left = [...B];
  let sum = 0;
  for (const a of A) {
    let bi = -1, bs = 0;
    left.forEach((b, i) => { const s = near(a, b); if (s > bs) { bs = s; bi = i; } });
    if (bi >= 0) { sum += bs; left.splice(bi, 1); }
  }
  return sum;
}
const COLORS = ["tinto", "branco", "rosé"];
/** Cores diferentes nunca são o mesmo vinho (espumante e desconhecido não decidem nada). */
export const typeClash = (a?: string | null, b?: string | null) => !!a && !!b && a !== b && COLORS.includes(a) && COLORS.includes(b);

/** 0 = vinhos diferentes; perto de 1 = o mesmo vinho. */
export function sameWine(a: Label, b: Label): number {
  if (typeClash(a.wine_type, b.wine_type)) return 0;
  const pa = words(a.producer, [STOP, HOUSE]), pb = words(b.producer, [STOP, HOUSE]);
  const strict = (w: string[]) => w.filter(GENERIC).sort().join(" ");
  // só um lado sabe o produtor: a marca pode ter ido para o campo do produtor ("Rio Sol" + "Brut Rosé") ou para o nome ("Rio Sol Brut Rosé")
  if (!pa.length !== !pb.length) {
    const fa = [...new Set([...pa, ...words(a.name, [STOP])])], fb = [...new Set([...pb, ...words(b.name, [STOP])])];
    const s = pair(fa, fb) / Math.max(fa.length, fb.length);
    if (s >= 0.9 && strict(fa) === strict(fb) && fa.filter((t) => !GENERIC(t)).length >= 2) return s * 0.95;
  }
  // o produtor às vezes vem repetido no nome: tira dos dois, sem deixar o nome vazio
  const houses = [...pa, ...pb];
  const strip = (n: string) => { const w = words(n, [STOP]); const x = w.filter((t) => !houses.some((h) => near(t, h) > 0)); return x.length ? x : w; };
  const na = strip(a.name), nb = strip(b.name);
  if (!na.length || !nb.length) return 0;
  if (strict(na) !== strict(nb)) return 0;
  const n = pair(na, nb) / Math.max(na.length, nb.length);
  if (n < 0.75) return 0;
  if (pa.length && pb.length) {
    const p = pair(pa, pb) / Math.min(pa.length, pb.length);
    return p >= 0.75 ? n * 0.7 + p * 0.3 : 0;
  }
  if (!pa.length && !pb.length) return na.some((t) => !GENERIC(t)) ? n : 0;
  // só um lado sabe o produtor: o nome precisa ser próprio (mais de uma palavra que não seja uva nem "reserva")
  return na.filter((t) => !GENERIC(t)).length >= 2 ? n * 0.95 : 0;
}

/** O nome só tem uva, estilo ou "reserva" ("Brut Rosé", "Malbec"): pode ter faltado a marca. */
export const bareName = (l: Label) => words(l.name, [STOP]).every(GENERIC);

/** Começo das palavras próprias, para buscar candidatos no banco sem baixar o catálogo todo. */
export function stems(l: Label) {
  const w = [...words(l.producer, [STOP, HOUSE]), ...words(l.name, [STOP])].filter((t) => !GENERIC(t));
  // o erro de leitura costuma estar numa letra só: usa o começo e o fim da palavra (as curtas, como em "Rio Sol", vão inteiras)
  return [...new Set(w.flatMap((t) => (t.length <= 4 ? [t] : [t.slice(0, 4), t.slice(-4)])))].slice(0, 16);
}
