// Regras dos links de afiliado usadas pelo app e pelo painel (admin/admin.js).
export const AMAZON_TAG = 'trovino-20';

export const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const words = s => new Set(norm(s).split(' ').filter(w => w.length > 1));
const sim = (a, b) => {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let hit = 0; A.forEach(w => { if (B.has(w)) hit++; });
  return hit / Math.min(A.size, B.size);
};

/** A oferta é deste vinho? Pelo id do catálogo ou por produtor + nome parecidos. */
export function offerMatches(o, wine) {
  const id = wine.id || wine.wine_id;
  if (o.wine_id && id && String(o.wine_id) === String(id)) return true;
  if (o.producer && wine.producer) return sim(o.producer, wine.producer) >= 0.6 && sim(o.name, wine.name) >= 0.75;
  return sim(`${o.producer || ''} ${o.name}`, `${wine.producer || ''} ${wine.name}`) >= 0.8;
}

/* A linha de wine_offers com nome "*" vale para todos os vinhos: enquanto está ativa, quem não tem link da Amazon
   ganha a busca com a tag. Fica no banco para ligar e desligar sem lançar versão nova do app
   (a Amazon precisa aprovar o app antes de ele mostrar links). O "*" nunca casa com um vinho em offerMatches. */
export const ANY_WINE = '*';
export const isAnyWine = o => o.name === ANY_WINE && o.store === 'amazon';
export const anyWineRow = active => ({ producer: null, name: ANY_WINE, store: 'amazon', url: `https://www.amazon.com.br/s?tag=${AMAZON_TAG}`, price: null, wine_id: null, active });

const terms = wine => {
  const full = `${wine.producer || ''} ${wine.name}`.replace(/\s+/g, ' ').trim();
  return /\bvinho\b/i.test(full) ? full : `vinho ${full}`;
};
/** Busca do vinho na Amazon, a partir de um endereço de busca que já tem a tag. */
export function amazonSearchUrl(wine, base = anyWineRow(true).url) {
  const u = new URL(base);
  u.searchParams.set('k', terms(wine));
  return u.href;
}
export const mercadoLivreSearchUrl = wine => `https://lista.mercadolivre.com.br/${norm(terms(wine)).replace(/ /g, '-')}`;

/** Endereço comum de produto da amazon.com.br vira link curto com a tag. Links prontos (amzn.to, link.amazon) e de outras lojas ficam como estão. */
export function withAmazonTag(url) {
  let u;
  try { u = new URL(String(url).trim()); } catch { return url; }
  if (!/^(www\.|m\.)?amazon\.com\.br$/i.test(u.hostname)) return url;
  const asin = u.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?=\/|$)/i)?.[1];
  if (asin) return `https://www.amazon.com.br/dp/${asin.toUpperCase()}?tag=${AMAZON_TAG}`;
  u.searchParams.set('tag', AMAZON_TAG);
  return u.href;
}
