import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { FLAG, aromaBySlug, countryBySlug, game, img, nameOf, regionBySlug } from '../game/content.js';
import { countryUnlocked, titleOf } from '../game/rules.js';
import { PAIR_TINT, pairIcon } from '../game/pairing.js';
import { addComment, blockAuthor, cachedComments, loadComments, removeComment, reportComment } from '../game/comments.js';
import { aiConsent, setAiConsent } from '../game/compliance.js';
import { useLegal } from './Legal.jsx';
import QuoteDeck from '../components/QuoteDeck';
import { learnFor, prepareImage, rateScan, rateWine, scanAvailable, scanLabel } from '../game/scan.js';
import { actions, useGame } from '../game/store.js';
import { premiumActive, scansLeft, storeAvailable, usePremium } from '../game/premium.js';
import { share as nativeShare } from '../game/native.js';
import { wineCard, wineText } from '../game/sharecard.js';
import { amazonSearch, knownProductPhoto, matchesFor, offersFor, productPhoto, thumbOf, uploadScanPhoto, webProductPhoto, winePhoto } from '../game/wine.js';
import { usePersona } from '../avatar/persona.jsx';
import { I } from '../ui/icons.jsx';
import { BarricaFacts, InCellar, KeepSheet } from './CellarKit.jsx';
import { AskBarrica, ConfirmWine, DinnerDoor, ForYou, Taste } from './FichaKit.jsx';
import { currentUser } from '../game/auth.js';
import { BOUNCE, Confetti, EASE, Sheet, buzz, sfx, useToast } from '../ui/kit.jsx';
import { cutoutUrl } from '../game/cutout.js';

const TYPE_COLOR = { tinto: '#5b132b', branco: '#c9a23a', 'rosé': '#d8778d', espumante: '#c9a23a', fortificado: '#6f2c1a', sobremesa: '#b7791f' };
const TYPE_HERO = { tinto: '#F7A8B8', branco: '#FBF6D9', 'rosé': '#FBD3DB', espumante: '#FFE3C7', fortificado: '#FFE3C7', sobremesa: '#FFD36E' };
const TYPE_PASTEL = { tinto: '#F9D9E0', branco: '#FBF3D0', 'rosé': '#FDE2E7', espumante: '#FBF3D0', fortificado: '#FDE7CF', sobremesa: '#FDE7CF' };
const fmtDate = t => {
  const d = new Date(t), y = d.getFullYear() !== new Date().getFullYear();
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', ...(y ? { year: '2-digit' } : {}) }).replace(/\./g, '');
};
const fmtLong = t => {
  const d = new Date(t);
  return `${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
};
const fmtAlt = r => (r.altMin && r.altMax ? `${r.altMin.toLocaleString('pt-BR')}–${r.altMax.toLocaleString('pt-BR')} m` : r.altMin ? `${r.altMin.toLocaleString('pt-BR')} m` : null);
/* sobe na árvore de regiões até achar a que tem mapa e guia */
const lineage = r => { const out = []; for (let x = r; x; x = x.parent ? regionBySlug[x.parent] : null) out.push(x); return out; };
/* chave estável do vinho: o id do catálogo; se a ficha vier sem id (rótulos antigos), produtor + nome */
const wineKey = w => w?.id || w?.wine_id || (w?.name ? 'n:' + `${w.producer || ''} ${w.name}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : null);
const GRAPE_TINT = { red: '#5B2E37', white: '#E9C46A', rose: '#F7A8B8', pink: '#F7A8B8' };

export function Stars({ value = 0, onChange, size = 34 }) {
  return (
    <div className="stars" role="radiogroup" aria-label="Sua nota">
      {[1, 2, 3, 4, 5].map(n => (
        <motion.button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`} className={n <= value ? 'on' : ''} disabled={!onChange}
          onClick={() => onChange?.(n)} whileTap={{ scale: 0.8 }} animate={n <= value ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.3, delay: n <= value ? n * 0.04 : 0 }}>
          <I.star size={size} fill={n <= value} />
        </motion.button>
      ))}
    </div>
  );
}

/* Ficha do vinho: usada no resultado da leitura e ao reabrir um rótulo do histórico. */
function WineSheet({ nav, wine, vintage, scanId: readId, isNew, xp, initialRating, photo, at, doubt, read, onFixed }) {
  const s = useGame();
  // vinho aberto pelo match, pelo jantar ou pela lista de desejos: reaproveita a leitura (e a nota) que a pessoa já tem
  const mine = (s.scans || []).find(x => (readId ? x.scan === readId : x.id && x.id === (wine.wine_id || wine.id)));
  const scanId = readId || mine?.scan || null;
  const toast = useToast();
  const [rating, setRating] = useState(initialRating || mine?.rating || 0);
  const [saving, setSaving] = useState(false);
  const learn = learnFor(s, wine);
  const key = wineKey(wine);
  const [catalogPhoto, setCatalogPhoto] = useState(null);
  const [offers, setOffers] = useState([]);
  useEffect(() => { let on = true; if (!photo) winePhoto(wine.id).then(u => on && setCatalogPhoto(u)); return () => { on = false; }; }, [wine.id, photo]);
  useEffect(() => { let on = true; offersFor(wine).then(o => on && setOffers(o)); return () => { on = false; }; }, [wine.id, wine.name, wine.producer]); // eslint-disable-line react-hooks/exhaustive-deps
  // foto de produto (cadastrada com o link de compra) tem prioridade; senão a foto do scan
  const [webPhoto, setWebPhoto] = useState(null);
  useEffect(() => { let on = true; setWebPhoto(null); webProductPhoto(wine.id).then(u => on && setWebPhoto(u)); return () => { on = false; }; }, [wine.id]);
  const rawProduct = offers.image || webPhoto;
  // foto de produto sem o fundo (mesmo recorte da Adega); enquanto recorta, ou se não der, a original
  const [cut, setCut] = useState(null);
  useEffect(() => { let on = true; setCut(null); cutoutUrl(rawProduct).then(u => on && setCut(u)); return () => { on = false; }; }, [rawProduct]);
  const product = cut || rawProduct;
  const prices = offers.map(o => o.price).filter(v => v != null);
  const price = prices.length ? Math.min(...prices) : null;
  const shown = product || photo || catalogPhoto;
  const [zoom, setZoom] = useState(false);
  const [keep, setKeep] = useState(false);
  const fav = !!s.favs?.[key];
  const toggleFav = () => {
    const on = actions.toggleFav({ id: key, scan: scanId, name: wine.name, producer: wine.producer, wine_type: wine.wine_type, grapes: wine.grapes, country: wine.country, region: wine.region, appellation: wine.appellation, alcohol: wine.alcohol, description: wine.description, pairings: wine.pairings, status: wine.status, style: wine.style, taste: wine.taste, drink_from: wine.drink_from, drink_to: wine.drink_to, vintage, rating, at, photo: s.scans?.find(x => x.scan === scanId)?.photo || null });
    sfx(on ? 'unlock' : 'tap'); buzz(on ? [10, 30, 20] : 8);
    toast({ kicker: 'Lista de desejos', text: on ? 'Guardado para comprar depois. Está em Rótulos > Lista de desejos.' : 'Removido da sua lista de desejos.' });
  };
  const [sharing, setSharing] = useState(false);
  const doShare = async () => {
    if (sharing) return;
    setSharing(true); sfx('tap'); buzz(8);
    try {
      const pic = shown || null;
      const args = { wine, vintage, rating, photo: pic, product: !!product };
      const image = (await wineCard(args)) || (pic ? await wineCard({ ...args, photo: null }) : null);
      const r = await nativeShare({ text: wineText(args), image });
      if (r === 'copied') toast({ kicker: 'Compartilhar', text: 'Texto copiado. Cole no WhatsApp.' });
    } catch (e) { toast({ kicker: 'Compartilhar', text: e.message || 'Não deu para compartilhar agora.' }); }
    setSharing(false);
  };
  const color = TYPE_COLOR[wine.wine_type] || '#5b132b';
  const rate = async n => {
    if (saving) return;
    const prev = rating;
    setRating(n); sfx('star', n - 1); buzz(10);
    setSaving(true);
    try {
      if (scanId) { await rateScan(scanId, n); actions.rateScan(scanId, n); }
      else {
        // sem leitura: a nota cria um registro próprio (com conta, também no servidor)
        const id = wine.wine_id || wine.id;
        const r = /^[0-9a-f-]{36}$/i.test(id || '') && currentUser() ? await rateWine(id, n) : null;
        actions.rateWine({ id: id || key, scan: r?.scan_id || null, name: wine.name, producer: wine.producer, wine_type: wine.wine_type, grapes: wine.grapes, country: wine.country, region: wine.region, appellation: wine.appellation, alcohol: wine.alcohol, description: wine.description, pairings: wine.pairings, status: wine.status, style: wine.style, taste: wine.taste, drink_from: wine.drink_from, drink_to: wine.drink_to, vintage: vintage || null, photo: null }, n);
      }
    }
    catch (e) { setRating(prev); toast({ kicker: 'Nota não salva', text: e.message }); }
    setSaving(false);
  };
  return (
    <motion.div className="wsheet" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="wsh-hero" style={{ '--wc': color, '--hbg': TYPE_HERO[wine.wine_type] || '#F7A8B8' }}>
        {key && (
          <motion.button className={'wfav' + (fav ? ' on' : '')} onClick={toggleFav} whileTap={{ scale: 0.8 }} animate={fav ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.35 }} aria-pressed={fav} aria-label={fav ? 'Tirar da lista de desejos' : 'Pôr na lista de desejos'}>
            <I.heart size={24} fill={fav} />
          </motion.button>
        )}
        <div className="wsh-grid">
          {shown
            ? <motion.button type="button" className={'wsh-photo' + (product ? ' product' : '')} onClick={() => { sfx('tap'); setZoom(true); }} aria-label="Ver a foto grande"
                initial={{ y: 40, scale: 0.9, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease: BOUNCE }}>
                <img src={shown} alt={`Garrafa de ${wine.name}`} /><i className="wzoom-hint"><I.search size={14} /></i>
              </motion.button>
            : <span className="wsh-photo ph"><I.wine size={54} /></span>}
          <div className="wsh-info">
            {wine.wine_type && <span className="wsh-type">{wine.wine_type}</span>}
            {wine.producer && <small className="wsh-prod">{wine.producer}</small>}
            <h1 className="wsh-name">{wine.name}{vintage ? <em> {vintage}</em> : null}</h1>
            <p className="wsh-orig">{[wine.region, wine.country].filter(Boolean).join(' · ') || 'Origem não identificada no rótulo'}</p>
            {wine.rating_count > 0 && (
              <div className="wsh-avg">
                <span className="wsh-stars" aria-hidden="true">{[1, 2, 3, 4, 5].map(n => <I.star key={n} size={20} fill={n <= Math.round(wine.rating_avg)} />)}</span>
                <small>{String(wine.rating_avg).replace('.', ',')} no Trovino · {wine.rating_count} {wine.rating_count === 1 ? 'nota' : 'notas'}</small>
              </div>
            )}
            {price != null && <span className="wsh-price"><small>a partir de</small><b className="num">{brl(price)}</b></span>}
          </div>
        </div>
      </div>

      <div className="wsh-chips">
        {isNew && <span className="chip amber t-pop"><I.sparkle /> Novo no catálogo</span>}
        {xp > 0 && <span className="chip gold t-pop">+{xp} XP</span>}
        {wine.grapes?.map(g => <span key={g} className="wsh-chip fill">{g}</span>)}
        {wine.alcohol != null && <span className="wsh-chip">{String(wine.alcohol).replace('.', ',')}%</span>}
        {wine.appellation && <span className="wsh-chip">{wine.appellation}</span>}
      </div>
      {at && <p className="wdate"><I.calendar size={15} /> Escaneado em {fmtLong(at)}</p>}

      {readId && onFixed && <ConfirmWine key={wine.id} wine={wine} scanId={readId} doubt={doubt} read={read} onFixed={onFixed} />}

      {key && (
        <div className="cl-acts">
          <motion.button type="button" className="btn" onClick={() => { sfx('tap'); setKeep(true); }} whileTap={{ scale: 0.96 }}><I.add /> Guardar na adega</motion.button>
        </div>
      )}
      {key && <InCellar wineKey={key} />}
      {key && <KeepSheet key={String(vintage)} open={keep} onClose={() => setKeep(false)} wine={wine} wineKey={key} vintage={vintage} />}

      <div className="wsh-rate">
        <span><b>{rating ? 'Sua nota' : 'O que você achou?'}</b>{!wine.rating_count && <small>Seja a primeira nota deste vinho no Trovino.</small>}</span>
        <Stars value={rating} onChange={rate} size={28} />
      </div>

      <ForYou wine={wine} scans={s.scans} />
      <Taste wine={wine} />

      {wine.description && <section className="wsh-sec"><h2 className="wsh-h">Sobre o vinho</h2><p className="body wsh-desc">{wine.description}</p></section>}
      {wine.pairings?.length > 0 && (
        <section className="wsh-sec">
          <h2 className="wsh-h">Harmoniza com</h2>
          <div className="wsh-pairs">
            {wine.pairings.map((p, k) => (
              <motion.span key={p} className="wsh-pair" style={{ '--pt': PAIR_TINT[k % PAIR_TINT.length] }} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + k * 0.05, duration: 0.35, ease: EASE }}>
                <i aria-hidden="true">{pairIcon(p)}</i>{p}
              </motion.span>
            ))}
          </div>
        </section>
      )}

      <DinnerDoor onClick={() => nav.push('jantar', { wine: { ...wine, vintage } }, { kind: 'push' })} />

      <BarricaFacts wine={wine} learn={learn} />
      <AskBarrica wine={wine} vintage={vintage} />

      {(offers.length > 0 || amazonSearch(wine)) && (
        <motion.button className="wsh-cta" whileTap={{ scale: 0.97 }} onClick={() => { sfx('tap'); buzz(8); document.getElementById('wbuy')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
          <span className="wsh-cart"><I.cart size={28} /></span>
          <span className="wsh-buy"><b>Onde comprar</b><small>{offers.length ? offers.map(o => STORES[o.store]?.name).filter(Boolean).join(' e ') : 'Procurar na Amazon'}</small></span>
        </motion.button>
      )}

      <div className="wsh-acts">
        {key && (
          <motion.button className={'wsh-act' + (fav ? ' on' : '')} onClick={toggleFav} whileTap={{ scale: 0.95 }} aria-pressed={fav}>
            <I.heart size={22} fill={fav} /><span><b>{fav ? 'Na lista de desejos' : 'Lista de desejos'}</b><small>{fav ? 'Toque para tirar' : 'Guardar para comprar depois'}</small></span>
          </motion.button>
        )}
        <motion.button className="wsh-act share" onClick={doShare} whileTap={{ scale: 0.95 }} disabled={sharing}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg><span><b>{sharing ? 'Preparando…' : 'Compartilhar'}</b><small>WhatsApp, Instagram…</small></span>
        </motion.button>
      </div>

      <Matches nav={nav} wine={wine} price={price} />

      <AnimatePresence>
        {zoom && (
          <motion.div className={'wzoom' + (product ? ' product' : '')} onClick={() => setZoom(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} role="dialog" aria-label="Foto do vinho">
            <motion.img src={shown} alt={`Garrafa de ${wine.name}`} initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} />
            <span className="wzoom-cap">{[wine.producer, wine.name].filter(Boolean).join(' · ')}<small>Toque para fechar</small></span>
          </motion.div>
        )}
      </AnimatePresence>
      <Buy wine={wine} offers={offers} />
      <Comments wine={wine} rating={rating} me={s.profile} />
      <Learn nav={nav} s={s} learn={learn} />
      {wine.status === 'pending' && <p className="small muted" style={{ textAlign: 'center' }}>Ficha gerada pela leitura do rótulo, ainda sem revisão. Pode conter erros.</p>}
    </motion.div>
  );
}

/* Vinhos do catálogo que dão match com este (uva, região, estilo e preço). Toque abre a ficha do vinho. */
const MTABS = [['all', 'Todos'], ['uva', 'Mesma uva'], ['reg', 'Mesma região'], ['cheap', 'Mais em conta']];
function Matches({ nav, wine, price, title = 'Dão match com este' }) {
  const [list, setList] = useState(null);
  const [tab, setTab] = useState('all');
  useEffect(() => { let on = true; setList(null); matchesFor({ ...wine, price }).then(l => on && setList(l)).catch(() => on && setList([])); return () => { on = false; }; }, [wine.id, wine.name, price]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!list?.length) return null;
  const shown = list.filter(w => tab === 'all' || (tab === 'uva' && w.why === 'Mesma uva') || (tab === 'reg' && /região/.test(w.why) || (tab === 'reg' && wine.region && w.region === wine.region))
    || (tab === 'cheap' && w.price != null && (price == null || w.price <= price)));
  const tabs = MTABS.filter(([k]) => k === 'all' || list.some(w => (k === 'uva' ? w.why === 'Mesma uva' : k === 'reg' ? wine.region && w.region === wine.region : w.price != null && (price == null || w.price <= price))));
  const top = list[0];
  const open = w => { sfx('tap'); buzz(8); nav.push('scan', { open: { ...w, wine_id: w.id } }, { kind: 'push' }); };
  const card = (w, k) => (
    <motion.button key={w.id} className="wm-card" onClick={() => open(w)} whileTap={{ scale: 0.96 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.05, duration: 0.4, ease: EASE }}>
      <span className="wm-ph" style={{ '--cbg': TYPE_PASTEL[w.wine_type] || '#F9D9E0', '--wc': TYPE_COLOR[w.wine_type] || '#5b132b' }}>
        {w.photo ? <img className={w.product ? 'product' : ''} src={w.photo} alt="" loading="lazy" /> : <I.wine size={44} />}
      </span>
      <span className="wm-pct num">{w.score}% match</span>
      {w.price != null && <b className="wm-price num">{brl(w.price)}</b>}
      <b className="wm-name">{[w.producer, w.name].filter(Boolean).join(' ')}</b>
      <span className="wm-why">{w.why}</span>
    </motion.button>
  );
  const a = shown.filter((_, i) => i % 2 === 0), b = shown.filter((_, i) => i % 2);
  return (
    <section className="wmatch">
      <div className="wm-head"><h2 className="wsh-h">{title}</h2><small>{list.length} {list.length === 1 ? 'vinho' : 'vinhos'}</small></div>
      <div className="wm-tip"><span>B</span><p><b>Barrica:</b> gostou deste? O {top.name} é o mais parecido: {top.why.toLowerCase()}, {top.score}% de match.</p></div>
      {tabs.length > 1 && (
        <div className="wm-tabs" role="tablist">
          {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); sfx('tap'); }}>{l}</button>)}
        </div>
      )}
      {shown.length
        ? <div className="wm-grid"><div>{a.map((w, i) => card(w, i * 2))}</div><div>{b.map((w, i) => card(w, i * 2 + 1))}</div></div>
        : <p className="small muted" style={{ textAlign: 'center', padding: '14px 0' }}>Nenhum vinho neste filtro.</p>}
    </section>
  );
}

/* Miniatura da lista: foto de produto, se cadastrada; senão a do scan; senão a bolinha da cor do vinho. */
function RowPhoto({ w }) {
  const [prod, setProd] = useState(null);
  useEffect(() => { let on = true; productPhoto(w).then(u => u || knownProductPhoto(w.id)).then(u => on && setProd(u)); return () => { on = false; }; }, [w.id, w.name, w.producer]); // eslint-disable-line react-hooks/exhaustive-deps
  const [cutProd, setCutProd] = useState(null);
  useEffect(() => { let on = true; setCutProd(null); cutoutUrl(prod).then(u => on && setCutProd(u)); return () => { on = false; }; }, [prod]);
  const src = cutProd || prod || w.photo;
  return src
    ? <span className={'scanrow-dot photo' + (prod ? ' product' : '')}><img src={src} alt="" loading="lazy" /></span>
    : <span className="scanrow-dot" style={{ background: TYPE_COLOR[w.wine_type] || '#5b132b' }}><I.wine size={18} /></span>;
}

/* Onde comprar: links de afiliado cadastrados em wine_offers (Amazon e Mercado Livre). */
const STORES = { amazon: { name: 'Amazon', bg: '#FFE6B8', ink: '#7a4a00' }, mercadolivre: { name: 'Mercado Livre', bg: '#FFF5A8', ink: '#2D3277' } };
const brl = v => (v != null ? Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : null);
function Buy({ wine, offers }) {
  const search = !offers.length ? amazonSearch(wine) : null;
  if (!offers.length && !search) return null;
  return (
    <section className="wbuy" id="wbuy">
      <div className="wlearn-head"><I.cart size={20} /><h2 className="h2">Onde comprar</h2></div>
      <div className="wbuy-list">
        {offers.map((o, k) => {
          const st = STORES[o.store];
          return (
            <motion.a key={o.id} className="wbuy-btn" href={o.url} target="_blank" rel="noopener noreferrer sponsored" style={{ '--sb': st.bg, '--si': st.ink }}
              onClick={() => { sfx('tap'); buzz(8); }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + k * 0.06, duration: 0.35, ease: EASE }} whileTap={{ scale: 0.97 }}>
              <span className="grow"><small>Comprar na</small><b>{st.name}</b></span>
              {o.price != null && <span className="wbuy-price num">{brl(o.price)}</span>}
              <I.open size={20} />
            </motion.a>
          );
        })}
        {search && (
          <a className="wbuy-btn" href={search} target="_blank" rel="noopener noreferrer sponsored" style={{ '--sb': STORES.amazon.bg, '--si': STORES.amazon.ink }} onClick={() => sfx('tap')}>
            <span className="grow"><small>Procurar na</small><b>Amazon</b></span><I.search size={20} />
          </a>
        )}
      </div>
      <p className="small muted wbuy-note">Links de parceiros: o Trovino pode receber uma comissão pelas compras, sem custo extra para você. Preços podem mudar na loja.</p>
    </section>
  );
}

/* Comentários de quem provou este vinho, num baralho de citações (Quote Deck, do Scrolltide). */
const ago = t => {
  const d = (Date.now() - Date.parse(t)) / 864e5;
  return d < 1 ? 'hoje' : d < 2 ? 'ontem' : d < 30 ? `há ${Math.floor(d)} dias` : new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '');
};
function Comments({ wine, rating, me }) {
  const toast = useToast();
  const key = wineKey(wine);
  const [st, setSt] = useState(() => cachedComments(key) || { rows: [], live: null });
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [flag, setFlag] = useState(null);
  const s = useGame();
  const meuRosto = usePersona(s.profile, titleOf(s.xp).stage, 'rosto');
  const reload = () => loadComments(key).then(setSt);
  useEffect(() => { reload(); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const send = async () => {
    const body = text.trim();
    if (body.length < 2 || busy) return;
    setBusy(true);
    try { await addComment(key, body, rating); setText(''); sfx('unlock'); buzz([10, 30]); await reload(); toast({ kicker: 'Comentário', text: 'Publicado. Obrigado por contar!' }); }
    catch (e) { toast({ kicker: 'Comentário não publicado', text: e.message }); sfx('no'); }
    setBusy(false);
  };
  const del = async id => {
    try { await removeComment(id); sfx('tap'); await reload(); } catch (e) { toast({ kicker: 'Comentário', text: e.message }); }
  };
  const items = st.rows.map(c => ({
    company: ago(c.created_at),
    rating: c.rating || 0,
    name: c.is_me ? `${c.name} (você)` : c.name,
    role: c.is_me ? null : 'Explorador Trovino',
    avatar: c.is_me ? meuRosto : img.face(c.g === 'f' ? 'f' : 'm', 1),
    quote: c.body,
    action: c.is_me
      ? <button type="button" className="wc-del" onClick={() => del(c.id)} aria-label="Apagar meu comentário"><I.close size={16} /></button>
      : <button type="button" className="wc-flag" onClick={() => { sfx('tap'); setFlag(c); }} aria-label="Denunciar ou bloquear"><I.flag size={16} /></button>
  }));
  const report = async reason => {
    const c = flag; setFlag(null);
    try { await reportComment(c.id, reason); toast({ kicker: 'Denúncia enviada', text: 'Obrigado. O comentário saiu da sua tela e vamos analisar em até 24 horas.' }); await reload(); }
    catch (e) { toast({ kicker: 'Denúncia', text: e.message }); }
  };
  const block = async () => {
    const c = flag; setFlag(null);
    try { await blockAuthor(c.id); toast({ kicker: 'Bloqueado', text: `Você não verá mais comentários de ${c.name}.` }); await reload(); }
    catch (e) { toast({ kicker: 'Bloquear', text: e.message }); }
  };
  if (!key) return null;
  return (
    <section className="wcomments">
      <div className="wlearn-head"><I.mood size={20} /><h2 className="h2">O que dizem deste vinho</h2>{st.rows.length > 0 && <span className="chip line num" style={{ marginLeft: 'auto' }}>{st.rows.length}</span>}</div>
      {items.length > 0
        ? <QuoteDeck items={items} preset="trovino" cardWidth={0.8} cardRatio={0.78} autoplay={6} wheel={false} label="Comentários sobre o vinho" />
        : <p className="small muted wc-empty">{st.live === false && st.reason === 'guest' ? 'Entre com uma conta para ler e escrever comentários.' : st.live === false ? 'Os comentários aparecem aqui assim que forem ativados.' : 'Ninguém comentou ainda. Seja o primeiro a contar como foi.'}</p>}
      {st.reason !== 'guest' && (
        <div className="wc-write">
          <textarea value={text} onChange={e => setText(e.target.value.slice(0, 500))} rows={3} placeholder={`Como foi provar este vinho${me?.name ? `, ${me.name}` : ''}? Aromas, ocasião, com o que combinou…`} />
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <small className="muted">{rating ? `Vai junto com a sua nota: ${'★'.repeat(rating)}` : 'Dê uma nota acima para ela aparecer junto.'}</small>
            <button className="btn sm" style={{ width: 'auto', padding: '0 18px' }} disabled={text.trim().length < 2 || busy} onClick={send}>{busy ? 'Publicando…' : 'Publicar'}</button>
          </div>
        </div>
      )}
      <p className="small muted" style={{ marginTop: 8 }}>Comentários de outras pessoas. Toque na bandeira para denunciar ou bloquear quem escreveu.</p>
      <Sheet open={!!flag} onClose={() => setFlag(null)}>
        <div className="t-reveal">
          <h2 className="h1">Comentário de {flag?.name}</h2>
          <p className="body" style={{ marginTop: 6 }}>Por que você quer denunciar?</p>
          <div className="report-reasons">
            {[['ofensivo', 'Ofensivo, ódio ou assédio'], ['sexual', 'Conteúdo sexual ou impróprio'], ['spam', 'Spam ou propaganda'], ['menor', 'Incentiva menores a beber ou o consumo excessivo'], ['outro', 'Outro motivo']].map(([k, l]) => (
              <button key={k} className="btn tonal" onClick={() => report(k)}><I.flag size={18} /> {l}</button>
            ))}
          </div>
          <button className="btn tonal danger" style={{ marginTop: 16 }} onClick={block}><I.close /> Bloquear {flag?.name}</button>
          <button className="btn" style={{ marginTop: 10 }} onClick={() => setFlag(null)}>Cancelar</button>
        </div>
      </Sheet>
    </section>
  );
}

/* "Aprenda com esta garrafa": a região (com mapa e guia), a uva e a lição do jogo. */
function Learn({ nav, s, learn }) {
  const chain = learn.region ? lineage(learn.region) : [];
  const top = chain.find(r => r.map) || null;
  const country = countryBySlug[learn.country || learn.region?.country];
  const mapName = top?.map || country?.map;
  const guide = top && game.pages.some(p => p.region === top.slug) ? top : null;
  const guideOpen = guide && countryUnlocked(s, guide.country);
  const alt = learn.region && fmtAlt(learn.region);
  const g = learn.grape;
  const rise = k => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.2 + k * 0.08, duration: 0.45, ease: EASE } });
  return (
    <section className="wlearn">
      <div className="wlearn-head"><I.school size={20} /><h2 className="h2">Aprenda com esta garrafa</h2></div>

      {(learn.region || country) && (
        <motion.div className="wl-region" {...rise(0)}>
          <div className="wl-map">
            {mapName && <img src={img.map(mapName, true)} alt="" />}
            <span className="wl-flag">{FLAG[country?.slug] || '🌍'} {country?.name || ''}</span>
          </div>
          <div className="wl-body">
            <small className="eyebrow">A região</small>
            <b className="h1">{learn.region?.name || country.name}</b>
            {learn.region && chain.length > 1 && <span className="small muted">{chain.slice(1).map(r => r.name).join(' · ')}</span>}
            <div className="chips">
              {alt && <span className="chip line"><I.terrain size={16} /> {alt}</span>}
              {learn.region?.grapes?.slice(0, 3).map(x => <span key={x} className="chip line"><I.grape size={16} /> {nameOf(x)}</span>)}
            </div>
            <p className="body">{learn.region?.summary || country?.summary}</p>
            {guide && (guideOpen
              ? <button className="btn tonal" onClick={e => nav.push('reader', { title: guide.name, ids: game.pages.filter(p => p.region === guide.slug).map(p => p.id) }, { kind: 'iris', event: e })}><I.stories /> Ler o guia de {guide.name}</button>
              : <p className="note"><I.lock size={18} /><span>O guia de {guide.name} abre quando você chegar a {country?.name} na jornada.</span></p>)}
          </div>
        </motion.div>
      )}

      {g && (
        <motion.div className="wl-grape" style={{ '--gt': GRAPE_TINT[g.color] || '#5B2E37' }} {...rise(1)}>
          <span className="wl-grape-dot"><I.grape size={26} /></span>
          <div className="grow" style={{ minWidth: 0 }}>
            <small className="eyebrow">A uva</small>
            <b className="h1">{g.name}</b>
            {g.origin && <p className="small muted">{g.origin}</p>}
            {g.summary && <p className="body" style={{ marginTop: 8 }}>{g.summary}</p>}
            {g.aromas?.length > 0 && <div className="chips" style={{ marginTop: 10 }}>{g.aromas.slice(0, 5).map(a => <span key={a} className="chip wl-aroma" style={{ '--ac': aromaBySlug[a]?.color || '#A9A3F2' }}><i />{aromaBySlug[a]?.name || nameOf(a)}</span>)}</div>}
          </div>
        </motion.div>
      )}

      {!learn.inGame && <motion.p className="note" {...rise(1)}><I.sparkle size={18} /><span>Este vinho vem de uma uva ou região que a jornada ainda não cobre. Ele já está no catálogo e entra na fila de novos conteúdos.</span></motion.p>}

      <motion.div className="wl-play" {...rise(2)}>
        {learn.lesson ? (
          <>
            <div className="grow"><small>Lição no jogo</small><b>{learn.lesson.lesson.title}</b></div>
            <button className="btn white sm" onClick={() => nav.push('lesson', { lessonId: learn.lesson.lesson.id }, { kind: 'pour' })}><I.playc /> {learn.lesson.done ? 'Rever' : 'Jogar'}</button>
          </>
        ) : learn.locked ? (
          <div className="grow"><small><I.lock size={14} /> Mais adiante na jornada {learn.country ? FLAG[learn.country] || '' : ''}</small><b>{learn.locked.lesson.title}</b></div>
        ) : (
          <>
            <div className="grow"><small>Continue aprendendo</small><b>Sua jornada</b></div>
            <button className="btn white sm" onClick={() => nav.home('jornada')}><I.compass /> Abrir</button>
          </>
        )}
      </motion.div>
    </section>
  );
}

/* Câmera em tela cheia: vídeo ao vivo quando o aparelho deixa; senão, o mesmo visual abrindo a câmera do sistema. */
function Cam({ phase, photo, msg, found, count, onShot, onGallery, onHistory, onClose, onOpen, onRetry, onDish }) {
  const video = useRef(null);
  const [live, setLive] = useState(false);
  const [torch, setTorch] = useState(null); // null = sem lanterna
  const stream = useRef(null);
  useEffect(() => {
    let off = false;
    if (!navigator.mediaDevices?.getUserMedia) return undefined;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then(st => {
        if (off) { st.getTracks().forEach(t => t.stop()); return; }
        stream.current = st;
        if (video.current) { video.current.srcObject = st; video.current.play().catch(() => {}); }
        setLive(true);
        const caps = st.getVideoTracks()[0]?.getCapabilities?.();
        if (caps?.torch) setTorch(false);
      })
      .catch(() => setLive(false));
    return () => { off = true; stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };
  }, []);
  const toggleTorch = () => {
    const t = stream.current?.getVideoTracks()[0]; if (!t) return;
    const on = !torch; t.applyConstraints({ advanced: [{ torch: on }] }).then(() => setTorch(on)).catch(() => setTorch(null)); sfx('tap');
  };
  /* foto do quadro atual do vídeo, como arquivo (mesmo caminho da galeria) */
  const grab = () => new Promise(ok => {
    const v = video.current; if (!live || !v?.videoWidth) return ok(null);
    const cv = document.createElement('canvas'); cv.width = v.videoWidth; cv.height = v.videoHeight;
    cv.getContext('2d').drawImage(v, 0, 0); cv.toBlob(b => ok(b ? new File([b], 'rotulo.jpg', { type: 'image/jpeg' }) : null), 'image/jpeg', 0.9);
  });
  const busy = phase === 'reading';
  const status = phase === 'reading' ? ['Lendo o rótulo…', 'Produtor, uva, região e safra']
    : phase === 'found' ? ['Achei!', 'Toque no cartão para ver a ficha']
    : phase === 'miss' ? ['Não consegui ler', msg || 'Chegue perto, com o rótulo inteiro e sem reflexo']
    : phase === 'error' ? ['Algo deu errado', msg]
    : ['Aponte para o rótulo', live ? 'Deixe o rótulo inteiro dentro do quadro' : 'Toque no botão para fotografar'];
  return (
    <div className={'cam' + (live ? ' live' : '') + ' is-' + phase}>
      <video ref={video} className="cam-video" playsInline muted autoPlay aria-hidden="true" />
      {!live && <div className="cam-table" />}
      {photo && phase !== 'idle' && <img className="cam-still" src={photo} alt="" />}
      <div className="cam-top">
        <button className="cam-sq" onClick={onClose} aria-label="Fechar"><I.close /></button>
        <span className="cam-top-r">
          <button className="cam-sq wide" onClick={onHistory} aria-label="Seus rótulos"><I.wine size={18} /> <b className="num">{count}</b></button>
          {torch !== null && <button className={'cam-sq' + (torch ? ' on' : '')} onClick={toggleTorch} aria-pressed={torch} aria-label="Lanterna"><I.bolt /></button>}
        </span>
      </div>
      <div className="cam-status" aria-live="polite"><b>{status[0]}</b><small>{status[1]}</small></div>
      <div className="cam-frame"><i /><i /><i /><i />{(busy || phase === 'idle') && <span className={'cam-sweep' + (busy ? ' fast' : '')} />}</div>
      <AnimatePresence>
        {phase === 'found' && found && (
          <motion.button className="cam-found" onClick={onOpen} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.45, ease: BOUNCE }} whileTap={{ scale: 0.97 }}>
            <span className="cam-th" style={{ '--cbg': TYPE_PASTEL[found.wine.wine_type] || '#F9D9E0' }}>{photo ? <img src={photo} alt="" /> : <I.wine size={30} />}</span>
            <span className="grow" style={{ minWidth: 0 }}>
              {found.wine.producer && <small className="ell">{found.wine.producer}</small>}
              <b className="ell">{found.wine.name}{found.vintage ? <em> {found.vintage}</em> : null}</b>
              {(found.xp > 0 || found.is_new) && <span className="cam-xp">{[found.xp > 0 && `+${found.xp} XP`, found.is_new && 'novo no catálogo'].filter(Boolean).join(' · ')}</span>}
            </span>
            <span className="cam-go"><I.chevron /></span>
          </motion.button>
        )}
      </AnimatePresence>
      {phase === 'idle' && <button className="cam-dish" onClick={onDish}><I.restaurant size={20} /> Escolher vinho pelo prato</button>}
      {(phase === 'miss' || phase === 'error') && <button className="cam-retry" onClick={onRetry}><I.refresh size={18} /> Tentar de novo</button>}
      <div className="cam-ctrl">
        <span><button className="cam-side" onClick={onGallery} disabled={busy} aria-label="Escolher da galeria"><I.image /></button><small>Galeria</small></span>
        <motion.button className="cam-shutter" whileTap={{ scale: 0.9 }} disabled={busy} onClick={async () => onShot(await grab())} aria-label="Fotografar o rótulo"><i /></motion.button>
        <span><button className="cam-side" onClick={onHistory} aria-label="Seus rótulos"><I.history /></button><small>Histórico</small></span>
      </div>
    </div>
  );
}

export default function Scan({ nav, open }) {
  const s = useGame();
  const input = useRef(null);
  const gallery = useRef(null);
  const [phase, setPhase] = useState(open ? 'result' : 'idle'); // idle | reading | result | miss | error
  const [photo, setPhoto] = useState(open?.photo || null);
  const [res, setRes] = useState(open ? { wine: open, vintage: open.vintage, scan_id: open.scan, rating: open.rating, at: open.at, doubt: open.doubt, read: open.read } : null);
  const [tab, setTab] = useState('all');
  const [msg, setMsg] = useState('');
  const [boom, setBoom] = useState(0);
  const scans = s.scans || [];
  // favoritos na ordem em que foram guardados, com a nota e a data mais recentes do histórico
  const favList = Object.values(s.favs || {}).sort((a, b) => b.favAt - a.favAt).map(f => ({ ...f, ...(scans.find(x => wineKey(x) === f.id) || {}) }));

  const onFile = e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) run(file); };
  const run = async file => {
    setPhase('reading'); setMsg(''); sfx('iris');
    try {
      const im = await prepareImage(file);
      setPhoto(im.preview);
      const r = await scanLabel(im.base64);
      if (!r?.found) { setMsg(r?.reason || 'Não achei um rótulo de vinho nessa foto.'); setPhase('miss'); sfx('no'); return; }
      const w = r.wine;
      const thumb = await thumbOf(im.preview).catch(() => null);
      const got = actions.addScan({ id: w.id, scan: r.scan_id, name: w.name, producer: w.producer, wine_type: w.wine_type, grapes: w.grapes, country: w.country, region: w.region, appellation: w.appellation, alcohol: w.alcohol, description: w.description, pairings: w.pairings, status: w.status, style: w.style, taste: w.taste, drink_from: w.drink_from, drink_to: w.drink_to, vintage: r.vintage, rating: null, photo: thumb });
      // foto real: vai para o Storage em segundo plano; a lista passa a usar o link do servidor
      uploadScanPhoto(r.scan_id, im.base64).then(p => { if (p?.url) actions.setScanPhoto(r.scan_id, p.url); });
      setRes({ ...r, xp: got.xp, at: Date.now() });
      setPhase('found'); sfx('unlock'); buzz([15, 30, 40]);
      if (r.is_new || got.xp) setTimeout(() => { setBoom(b => b + 1); sfx('win'); }, 350);
    } catch (err) { setMsg(err.message || 'Algo deu errado.'); setPhase('error'); sfx('no'); }
  };
  const [ask, setAsk] = useState(null); // pedido de consentimento: null | { cam }
  const legal = useLegal();
  usePremium();
  const toast2 = useToast();
  const left = scansLeft(s);
  // file: foto tirada da câmera ao vivo; sem ela, abre a câmera do sistema (cam) ou a galeria
  const go = (cam, file) => (file ? run(file) : (cam ? input : gallery).current?.click());
  const pick = (cam, file) => {
    sfx('tap');
    if (left <= 0) { // limite do plano grátis (só no app do iPhone) ou teto de uso justo do Premium
      if (premiumActive()) { toast2({ kicker: 'Leitor de rótulos', text: 'Você chegou ao limite de leituras deste mês. Ele renova no dia 1º.' }); return; }
      nav.push('premium', { reason: 'scan' }); return;
    }
    if (!aiConsent()) { setAsk({ cam, file }); return; }
    go(cam, file);
  };
  const agree = () => { setAiConsent(true); const a = ask; setAsk(null); sfx('ok'); go(a?.cam, a?.file); };
  const reset = () => { setPhase('idle'); setRes(null); setPhoto(null); setMsg(''); };
  const camPhase = ['idle', 'reading', 'found', 'miss', 'error'].includes(phase);

  return (
    <div className="screen scan">
      <div className="paper" />
      <Confetti fire={boom} />
      {camPhase && (
        <Cam phase={phase} photo={photo} msg={msg} found={res} count={scans.length} onShot={f => pick(true, f)} onGallery={() => pick(false)}
          onHistory={() => { sfx('tap'); reset(); setPhase('list'); }} onClose={() => nav.pop()} onOpen={() => { sfx('tap'); setPhase('result'); }} onRetry={reset} onDish={() => nav.push('jantar', {}, { kind: 'push' })} />
      )}
      <header className="appbar centered">
        <button className="iconbtn" onClick={() => (open ? nav.pop() : reset())} aria-label={open ? 'Fechar' : 'Voltar para a câmera'}>{open ? <I.close /> : <I.back />}</button>
        <div className="ttl"><small>Trovino</small><b>{phase === 'result' ? 'Ficha do vinho' : 'Seus rótulos'}</b></div>
        <span className="statchip"><I.wine size={16} style={{ color: 'var(--wine)' }} /><b className="num">{scans.length}</b></span>
      </header>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={onFile} />

      <div className="scroll gut" style={{ paddingBottom: 30 }}>
        <AnimatePresence mode="wait">
          {phase === 'list' && (
            <motion.div key="list" className="scan-idle" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease: EASE }}>
              {!scanAvailable && <p className="note"><I.lock size={20} /><span>O scanner precisa falar com o servidor do Trovino, e esta prévia não tem acesso à internet. Ele funciona no app do iPhone e no site publicado.</span></p>}
              {scans.length === 0 && <p className="body muted" style={{ textAlign: 'center', padding: '30px 0' }}>Você ainda não leu nenhum rótulo. Volte para a câmera e aponte para uma garrafa.</p>}
              {storeAvailable() && !premiumActive() && <button type="button" className="chip gold-premium" style={{ justifySelf: 'center' }} onClick={() => nav.push('premium', { reason: left ? undefined : 'scan' })}><I.premium size={15} /> {left ? `${left} ${left === 1 ? 'leitura grátis restante' : 'leituras grátis restantes'}` : 'Leituras grátis usadas'}</button>}
              <button className="btn" onClick={reset}><I.camera /> Ler um rótulo</button>
              {(scans.length > 0 || favList.length > 0) && (
                <section style={{ marginTop: 10 }}>
                  <div className="sechead"><span className="row" style={{ gap: 8 }}><I.history size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Seus rótulos</h2></span><span className="label" style={{ color: 'var(--outline)' }}>{scans.length}</span></div>
                  <div className="pz-seg wtabs" role="tablist">
                    {[['all', 'Todos', scans.length], ['fav', 'Lista de desejos', favList.length]].map(([k, l, n]) => (
                      <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); sfx('tap'); }}>
                        {tab === k && <motion.i layoutId="wtab" className="pz-seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                        <span className="lbl">{k === 'fav' && <I.heart size={15} fill />} {l} <em className="num">{n}</em></span>
                      </button>
                    ))}
                  </div>
                  {tab === 'fav' && favList.length === 0 && <p className="small muted" style={{ textAlign: 'center', padding: '14px 0' }}>Gostou de um vinho na casa de alguém? Escaneie e toque em “Lista de desejos” na ficha para comprar depois.</p>}
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}>
                    {(tab === 'fav' ? favList : scans).slice(0, 60).map(w => (
                      <button key={w.scan || w.id} className="card white scanrow" onClick={() => { sfx('tap'); nav.push('scan', { open: w }, { kind: 'push' }); }}>
                        <RowPhoto w={w} />
                        <span className="grow" style={{ minWidth: 0 }}><b className="ell" style={{ display: 'block' }}>{w.name}{w.vintage ? ` ${w.vintage}` : ''}</b><span className="small muted ell" style={{ display: 'block' }}>{[w.producer, w.country].filter(Boolean).join(' · ')}</span></span>
                        <span className="scanrow-meta">{w.rating ? <b className="num"><I.star size={14} fill /> {w.rating}</b> : <small>sem nota</small>}<small>{s.favs?.[wineKey(w)] && <I.heart size={12} fill style={{ color: '#E06A85', verticalAlign: -1 }} />} {fmtDate(w.at)}</small></span>
                      </button>
                    ))}
                  </div>
                  {tab === 'fav' && favList[0] && <div style={{ marginTop: 14 }}><Matches nav={nav} wine={favList[0]} title="Dão match com a sua lista" /></div>}
                </section>
              )}
            </motion.div>
          )}

          {phase === 'result' && res && (
            <div key="result">
              <WineSheet nav={nav} wine={res.wine} vintage={res.vintage} scanId={res.scan_id} isNew={res.is_new} xp={res.xp} initialRating={res.rating} photo={photo} at={res.at} doubt={res.doubt} read={res.read}
                onFixed={open && !open.doubt ? null : w => { actions.fixScan(res.scan_id, w); setRes(x => ({ ...x, wine: w, doubt: false, read: null, is_new: false })); }} />
              {!open && <button className="btn tonal" style={{ marginTop: 14 }} onClick={reset}><I.camera /> Ler outro rótulo</button>}
            </div>
          )}
        </AnimatePresence>
      </div>

      <Sheet open={!!ask} onClose={() => setAsk(null)}>
        <div className="t-reveal">
          <span className="chip amber"><I.sparkle /> Leitura por inteligência artificial</span>
          <h2 className="h1" style={{ marginTop: 10 }}>Antes de ler o rótulo</h2>
          <ul className="consent-list">
            <li><I.camera size={20} /><span>A foto do rótulo vai para o servidor do Trovino e é enviada à <b>Anthropic</b> (modelo Claude), que lê o texto e devolve produtor, uva, região e safra.</span></li>
            <li><I.shield size={20} /><span>Só a foto é enviada: sem nome, senha ou localização. A Anthropic não usa o conteúdo para treinar modelos.</span></li>
            <li><I.image size={20} /><span>A foto fica guardada no seu histórico e pode virar a foto do vinho no catálogo do Trovino, visível para outras pessoas.</span></li>
            <li><I.tune size={20} /><span>Você pode desligar isto quando quiser em Perfil &gt; Preferências.</span></li>
          </ul>
          <button className="btn" style={{ marginTop: 16 }} onClick={agree}><I.check /> Concordo, ler o rótulo</button>
          <button className="btn tonal" style={{ marginTop: 10 }} onClick={() => setAsk(null)}>Agora não</button>
          <p className="legal-links" style={{ marginTop: 10 }}><button type="button" onClick={() => legal('privacidade')}>Ler a política de privacidade</button></p>
        </div>
      </Sheet>
    </div>
  );
}
