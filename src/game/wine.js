// Foto real da garrafa e links de compra (ver supabase/wine-photos-offers.sql).
import { PREVIEW, currentUser, sb } from './auth.js';

const BUCKET = 'wine-photos';
export const photoUrl = path => (path ? sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null);

const b64ToBlob = (b64, type = 'image/jpeg') => {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type });
};

/** Envia a foto da leitura ao Storage e liga à leitura e ao vinho. Retorna { url, wineUrl } ou null (convidado / SQL não rodado). */
export async function uploadScanPhoto(scanId, base64) {
  if (PREVIEW || !scanId || !currentUser()) return null;
  try {
    const { data: u } = await sb.auth.getUser();
    const uid = u?.user?.id;
    if (!uid) return null;
    const path = `${uid}/${scanId}.jpg`;
    const up = await sb.storage.from(BUCKET).upload(path, b64ToBlob(base64), { contentType: 'image/jpeg', upsert: false });
    if (up.error && !/exists|duplicate/i.test(up.error.message)) throw up.error;
    const { data: winePath, error } = await sb.rpc('trovino_set_scan_photo', { p_scan: scanId, p_path: path });
    if (error) throw error;
    return { url: photoUrl(path), wineUrl: photoUrl(winePath) };
  } catch (e) {
    console.warn('Trovino: foto não enviada', e.message);
    return null;
  }
}

/** Miniatura pequena (JPEG em data URL) para a lista, quando a foto não foi para o servidor. */
export async function thumbOf(dataUrl, max = 160) {
  const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = dataUrl; });
  const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const cv = document.createElement('canvas');
  cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
  cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.7);
}

/* ---------- catálogo: foto do vinho ---------- */
const wineCache = {};
/** Foto do vinho no catálogo (a primeira que alguém enviou). */
export async function winePhoto(wineId) {
  if (PREVIEW || !wineId || /^n:/.test(wineId)) return null;
  if (wineId in wineCache) return wineCache[wineId];
  try {
    const { data, error } = await sb.from('label_wines').select('photo_path').eq('id', wineId).maybeSingle();
    if (error) throw error;
    return (wineCache[wineId] = photoUrl(data?.photo_path));
  } catch { return null; }
}

/* ---------- foto de produto buscada na internet (função wine-image) ---------- */
const prodCache = {};
const prodPath = wineId => (prodCache['p:' + wineId] ||= sb.from('label_wines').select('product_photo_path').eq('id', wineId).maybeSingle()
  .then(({ data, error }) => (error ? null : photoUrl(data?.product_photo_path))).catch(() => null));
/** Só lê a foto de produto já guardada (não dispara busca). Para listas. */
export const knownProductPhoto = wineId => (PREVIEW || !wineId || /^n:/.test(wineId) ? Promise.resolve(null) : prodPath(wineId));
/** Foto de produto do vinho; se ainda não tem, pede à função buscar na internet (uma vez por vinho). */
export async function webProductPhoto(wineId) {
  if (PREVIEW) return window.__trovinoProduct?.[wineId] || null;
  if (!wineId || /^n:/.test(wineId)) return null;
  const known = await prodPath(wineId);
  if (known) return known;
  return (prodCache['f:' + wineId] ||= sb.functions.invoke('wine-image', { body: { wine_id: wineId } })
    .then(({ data, error }) => { if (error) throw error; if (data?.url) prodCache['p:' + wineId] = Promise.resolve(data.url); return data?.url || null; })
    .catch(e => { console.warn('Trovino: foto de produto indisponível', e.message); return null; }));
}

/* ---------- ofertas (links de afiliado) ---------- */
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const words = s => new Set(norm(s).split(' ').filter(w => w.length > 1));
const sim = (a, b) => {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let hit = 0; A.forEach(w => { if (B.has(w)) hit++; });
  return hit / Math.min(A.size, B.size);
};
let offersP = null;
const allOffers = () => (offersP ||= (async () => {
  if (PREVIEW) return window.__trovinoOffers || [];
  // com foto de produto (offers-image.sql); se a coluna ainda não existe, sem ela
  let r = await sb.from('wine_offers').select('id, producer, name, store, url, price, wine_id, image_url').eq('active', true).limit(2000);
  if (r.error) r = await sb.from('wine_offers').select('id, producer, name, store, url, price, wine_id').eq('active', true).limit(2000);
  if (r.error) { console.warn('Trovino: ofertas indisponíveis', r.error.message); offersP = null; return []; }
  return r.data || [];
})());

/** Ofertas para um vinho: pelo id do catálogo ou por produtor + nome parecidos. Uma por loja, a mais barata. */
export async function offersFor(wine) {
  if (!wine?.name) return [];
  const list = await allOffers();
  const id = wine.id || wine.wine_id;
  const full = `${wine.producer || ''} ${wine.name}`;
  const hits = list.filter(o => {
    if (o.wine_id && id && String(o.wine_id) === String(id)) return true;
    if (o.producer && wine.producer) return sim(o.producer, wine.producer) >= 0.6 && sim(o.name, wine.name) >= 0.75;
    return sim(`${o.producer || ''} ${o.name}`, full) >= 0.8;
  });
  const best = {};
  for (const o of hits) if (!best[o.store] || (o.price ?? 1e9) < (best[o.store].price ?? 1e9)) best[o.store] = o;
  const out = ['amazon', 'mercadolivre'].map(k => best[k]).filter(Boolean);
  out.image = hits.find(o => o.image_url)?.image_url || null; // foto de produto, se alguma oferta tiver
  return out;
}
/** Foto de produto cadastrada para o vinho (fundo branco/transparente), ou null. */
export const productPhoto = async wine => (await offersFor(wine)).image || null;

/** Busca com a tag de afiliado da Amazon, quando o vinho não tem oferta cadastrada (só se VITE_AMAZON_TAG estiver definida). */
const TAG = import.meta.env.VITE_AMAZON_TAG;
export const amazonSearch = wine => (TAG && wine?.name
  ? `https://www.amazon.com.br/s?k=${encodeURIComponent(`vinho ${wine.producer || ''} ${wine.name}`.replace(/\s+/g, ' ').trim())}&i=grocery&tag=${encodeURIComponent(TAG)}`
  : null);

/* ---------- administração das ofertas (só para quem está em app_admins) ---------- */
export const resetOffers = () => { offersP = null; };
export async function isAdmin() {
  if (PREVIEW) return !!window.__trovinoAdmin;
  if (!currentUser()) return false;
  const { data, error } = await sb.rpc('trovino_is_admin');
  return !error && !!data;
}
export async function listOffers() {
  if (PREVIEW) return window.__trovinoOffers || [];
  const { data, error } = await sb.from('wine_offers').select('*').order('created_at', { ascending: false }).limit(2000);
  if (error) throw new Error('Não consegui carregar os links.');
  return data || [];
}
export async function saveOffer(o) {
  const row = { producer: o.producer?.trim() || null, name: o.name.trim(), store: o.store, url: o.url.trim(), price: o.price ?? null, wine_id: o.wine_id || null, active: o.active ?? true };
  if (o.image_url !== undefined) row.image_url = o.image_url?.trim() || null;
  if (PREVIEW) { const l = window.__trovinoOffers ||= []; if (o.id) Object.assign(l.find(x => x.id === o.id), row); else l.unshift({ ...row, id: Date.now() }); resetOffers(); return; }
  const q = o.id ? sb.from('wine_offers').update(row).eq('id', o.id) : sb.from('wine_offers').insert(row);
  const { error } = await q;
  resetOffers();
  if (error) throw new Error(/row-level|permission/i.test(error.message) ? 'Sua conta não tem permissão de administrador.' : /image_url/.test(error.message) ? 'Falta rodar o product-photos.sql para salvar a foto de produto.' : 'Não consegui salvar o link. Confira se ele começa com https://');
}
export async function deleteOffer(id) {
  if (PREVIEW) { window.__trovinoOffers = (window.__trovinoOffers || []).filter(x => x.id !== id); resetOffers(); return; }
  const { error } = await sb.from('wine_offers').delete().eq('id', id);
  resetOffers();
  if (error) throw new Error('Não consegui apagar.');
}
/** Busca vinhos do catálogo (os que já foram escaneados) por nome ou produtor. */
export async function searchCatalog(q) {
  const t = q.trim().replace(/[%,()]/g, ' ');
  if (t.length < 2) return [];
  if (PREVIEW) return (window.__trovinoCatalog || []).filter(w => norm(`${w.producer} ${w.name}`).includes(norm(t)));
  const { data } = await sb.from('label_wines').select('id, producer, name, wine_type, country, photo_path, scans_count')
    .or(`name.ilike.%${t}%,producer.ilike.%${t}%`).order('scans_count', { ascending: false }).limit(8);
  return (data || []).map(w => ({ ...w, photo: photoUrl(w.photo_path) }));
}

/** Envia uma foto de produto (PNG com transparência ou JPEG/WebP) e devolve o link público. */
export async function uploadProductPhoto(file) {
  if (PREVIEW) return URL.createObjectURL(file);
  const { data: u } = await sb.auth.getUser();
  const uid = u?.user?.id;
  if (!uid) throw new Error('Entre com a sua conta para enviar fotos.');
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${uid}/products/${Date.now()}.${ext}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'image/jpeg', upsert: false });
  if (error) throw new Error(/mime|type|size|large/i.test(error.message) ? 'Use PNG, JPEG ou WebP de até 2 MB (e rode o offers-image.sql).' : 'Não consegui enviar a foto.');
  return photoUrl(path);
}

/* ---------- vinhos que dão match com o escaneado ---------- */
const W_COLS = 'id, producer, name, wine_type, grapes, country, region, appellation, alcohol, description, pairings, status, rating_sum, rating_count, photo_path, product_photo_path';
const grapeSet = w => new Set((w.grapes || []).map(norm).filter(Boolean));
/** Pontos do match: mesma uva 40, mesma região 25 (ou mesmo país 12), mesmo estilo 20, preço parecido 15. */
export function matchScore(a, b) {
  let s = 0; const why = [];
  const ga = grapeSet(a), gb = grapeSet(b);
  if (ga.size && [...gb].some(g => ga.has(g))) { s += 40; why.push('Mesma uva'); }
  if (a.region && norm(a.region) === norm(b.region)) { s += 25; why.push('Mesma região'); }
  else if (a.country && norm(a.country) === norm(b.country)) { s += 12; why.push('Mesmo país'); }
  if (a.wine_type && a.wine_type === b.wine_type) { s += 20; if (!why.length) why.push('Mesmo estilo'); }
  if (a.price && b.price) {
    const d = Math.abs(a.price - b.price) / a.price;
    if (d < 0.25) { s += 15; if (!why.length) why.push('Preço parecido'); } else if (d < 0.5) s += 7;
  }
  return { score: Math.min(99, s), why: why[0] || 'Mesmo estilo' };
}
const cheapest = async w => { const o = await offersFor(w); const p = o.map(x => x.price).filter(x => x != null); return p.length ? Math.min(...p) : null; };
/** Menor preço entre as ofertas cadastradas do vinho, ou null. */
export const lowestPrice = cheapest;
/** Até `max` vinhos do catálogo parecidos com `wine`, do maior match para o menor (com preço e foto quando houver). */
export async function matchesFor(wine, max = 8) {
  if (!wine?.name) return [];
  const key = String(wine.id || wine.wine_id || '');
  let list;
  if (PREVIEW) list = window.__trovinoCatalog || [];
  else {
    const q = v => `"${String(v).replace(/["\\,()]/g, ' ')}"`;
    const ors = [wine.country && `country.eq.${q(wine.country)}`, wine.wine_type && `wine_type.eq.${q(wine.wine_type)}`].filter(Boolean);
    if (!ors.length) return [];
    const ask = cols => sb.from('label_wines').select(cols).or(ors.join(',')).order('scans_count', { ascending: false }).limit(150);
    // taste e merged_into vêm do ficha-v16.sql; se ainda não foi rodado, segue sem eles
    let { data, error } = await ask(W_COLS + ', style, taste, merged_into');
    if (error) ({ data, error } = await ask(W_COLS));
    if (error) { console.warn('Trovino: match indisponível', error.message); return []; }
    list = data || [];
  }
  list = list.filter(w => !w.merged_into && String(w.id) !== key && norm(`${w.producer} ${w.name}`) !== norm(`${wine.producer} ${wine.name}`));
  const base = { ...wine, price: wine.price ?? await cheapest(wine) };
  const withPrice = await Promise.all(list.map(async w => ({
    ...w,
    rating_avg: Number(w.rating_count) > 0 ? Math.round((Number(w.rating_sum) / Number(w.rating_count)) * 10) / 10 : null,
    price: await cheapest(w),
    photo: photoUrl(w.product_photo_path) || photoUrl(w.photo_path) || null,
    product: !!w.product_photo_path
  })));
  return withPrice
    .map(w => ({ ...w, ...matchScore(base, w) }))
    .filter(w => w.score >= 30)
    // a mesma pontuação: primeiro quem tem link de compra
    .sort((a, b) => b.score - a.score || (b.price != null) - (a.price != null))
    .slice(0, max);
}
