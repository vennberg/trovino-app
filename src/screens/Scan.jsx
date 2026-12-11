import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { FLAG, aromaBySlug, countryBySlug, game, img, nameOf, regionBySlug } from '../game/content.js';
import { countryUnlocked } from '../game/rules.js';
import { PAIR_TINT, pairIcon } from '../game/pairing.js';
import { addComment, blockAuthor, cachedComments, loadComments, removeComment, reportComment } from '../game/comments.js';
import { aiConsent, setAiConsent } from '../game/compliance.js';
import { useLegal } from './Legal.jsx';
import QuoteDeck from '../components/QuoteDeck';
import { learnFor, prepareImage, rateScan, scanAvailable, scanLabel } from '../game/scan.js';
import { actions, useGame } from '../game/store.js';
import { premiumActive, scansLeft, storeAvailable, usePremium } from '../game/premium.js';
import { amazonSearch, knownProductPhoto, offersFor, productPhoto, thumbOf, uploadScanPhoto, webProductPhoto, winePhoto } from '../game/wine.js';
import { I } from '../ui/icons.jsx';
import { BarricaFacts, InCellar, KeepSheet } from './CellarKit.jsx';
import { BOUNCE, Confetti, EASE, Sheet, buzz, sfx, useToast } from '../ui/kit.jsx';

const TYPE_COLOR = { tinto: '#5b132b', branco: '#c9a23a', 'rosé': '#d8778d', espumante: '#c9a23a', fortificado: '#6f2c1a', sobremesa: '#b7791f' };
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
function WineSheet({ nav, wine, vintage, scanId, isNew, xp, initialRating, photo, at }) {
  const s = useGame();
  const toast = useToast();
  const [rating, setRating] = useState(initialRating || 0);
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
  const product = offers.image || webPhoto;
  const shown = product || photo || catalogPhoto;
  const [zoom, setZoom] = useState(false);
  const [keep, setKeep] = useState(false);
  const fav = !!s.favs?.[key];
  const toggleFav = () => {
    const on = actions.toggleFav({ id: key, scan: scanId, name: wine.name, producer: wine.producer, wine_type: wine.wine_type, grapes: wine.grapes, country: wine.country, region: wine.region, appellation: wine.appellation, alcohol: wine.alcohol, description: wine.description, pairings: wine.pairings, status: wine.status, style: wine.style, drink_from: wine.drink_from, drink_to: wine.drink_to, vintage, rating, at, photo: s.scans?.find(x => x.scan === scanId)?.photo || null });
    sfx(on ? 'unlock' : 'tap'); buzz(on ? [10, 30, 20] : 8);
    toast({ kicker: 'Quero provar', text: on ? 'Anotado na sua lista de vinhos para provar.' : 'Tirado da sua lista para provar.' });
  };
  const color = TYPE_COLOR[wine.wine_type] || '#5b132b';
  const rate = async n => {
    if (saving) return;
    const prev = rating;
    setRating(n); sfx('star', n - 1); buzz(10);
    if (!scanId) return;
    setSaving(true);
    try { await rateScan(scanId, n); actions.rateScan(scanId, n); }
    catch (e) { setRating(prev); toast({ kicker: 'Nota não salva', text: e.message }); }
    setSaving(false);
  };
  return (
    <motion.div className="wsheet" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="card white wsheet-top" style={{ '--wc': color, '--wbg': TYPE_PASTEL[wine.wine_type] || '#F9D9E0' }}>
        {shown
          ? <button type="button" className={'wsheet-photo' + (product ? ' product' : '')} onClick={() => { sfx('tap'); setZoom(true); }} aria-label="Ver a foto grande"><img src={shown} alt={`Garrafa de ${wine.name}`} /><i className="wzoom-hint"><I.search size={14} /></i></button>
          : <span className="wsheet-photo ph"><I.wine size={40} /></span>}
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="chips">
            {wine.wine_type && <span className="chip wsheet-type">{wine.wine_type}</span>}
            {isNew && <span className="chip amber t-pop"><I.sparkle /> Novo no catálogo</span>}
            {xp > 0 && <span className="chip gold t-pop">+{xp} XP</span>}
          </div>
          {wine.producer && <small className="eyebrow" style={{ display: 'block', marginTop: 8 }}>{wine.producer}</small>}
          <h1 className="h1">{wine.name}{vintage ? <em> {vintage}</em> : null}</h1>
          <p className="small muted" style={{ marginTop: 4 }}>{[wine.region, wine.country].filter(Boolean).join(' · ') || 'Origem não identificada no rótulo'}</p>
          {at && <p className="wdate"><I.calendar size={15} /> Escaneado em {fmtLong(at)}</p>}
        </div>
      </div>

      {key && (
        <div className="cl-acts">
          <motion.button type="button" className="btn" onClick={() => { sfx('tap'); setKeep(true); }} whileTap={{ scale: 0.96 }}><I.add /> Guardar na adega</motion.button>
          <motion.button type="button" className={'btn tonal cl-want' + (fav ? ' on' : '')} onClick={toggleFav} whileTap={{ scale: 0.92 }} aria-pressed={fav}>
            <motion.span animate={fav ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.35 }} style={{ display: 'inline-flex' }}><I.heart size={20} fill={fav} /></motion.span> Quero provar
          </motion.button>
        </div>
      )}
      {key && <InCellar wineKey={key} />}
      {key && <KeepSheet key={String(vintage)} open={keep} onClose={() => setKeep(false)} wine={wine} wineKey={key} vintage={vintage} />}

      <div className="card flat wsheet-rate">
        <span className="eyebrow">{rating ? 'Sua nota' : 'O que você achou?'}</span>
        <Stars value={rating} onChange={rate} />
        <span className="small muted">{wine.rating_count > 0 ? `Média no Trovino: ${String(wine.rating_avg).replace('.', ',')} em ${wine.rating_count} ${wine.rating_count === 1 ? 'nota' : 'notas'}` : 'Seja a primeira nota deste vinho no Trovino.'}</span>
      </div>

      <div className="wsheet-facts">
        {wine.grapes?.length > 0 && <div className="card flat"><span className="token"><I.grape size={20} /></span><div><small className="label">Uvas</small><b>{wine.grapes.join(', ')}</b></div></div>}
        {wine.appellation && <div className="card flat"><span className="token"><I.pin size={20} /></span><div><small className="label">Denominação</small><b>{wine.appellation}</b></div></div>}
        {wine.alcohol != null && <div className="card flat"><span className="token"><I.drop size={20} /></span><div><small className="label">Álcool</small><b>{String(wine.alcohol).replace('.', ',')}%</b></div></div>}
      </div>
      {wine.description && <p className="body wsheet-desc">{wine.description}</p>}
      {wine.pairings?.length > 0 && (
        <section className="wpair">
          <span className="eyebrow"><I.restaurant size={16} style={{ verticalAlign: -3 }} /> Harmoniza com</span>
          <div className="wpair-grid">
            {wine.pairings.map((p, k) => (
              <motion.div key={p} className="wpair-tile" style={{ '--pt': PAIR_TINT[k % PAIR_TINT.length] }} initial={{ opacity: 0, y: 12, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.15 + k * 0.06, duration: 0.4, ease: BOUNCE }}>
                <span className="wpair-ic" aria-hidden="true">{pairIcon(p)}</span>
                <b>{p}</b>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      <BarricaFacts wine={wine} learn={learn} />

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

/* Miniatura da lista: foto de produto, se cadastrada; senão a do scan; senão a bolinha da cor do vinho. */
function RowPhoto({ w }) {
  const [prod, setProd] = useState(null);
  useEffect(() => { let on = true; productPhoto(w).then(u => u || knownProductPhoto(w.id)).then(u => on && setProd(u)); return () => { on = false; }; }, [w.id, w.name, w.producer]); // eslint-disable-line react-hooks/exhaustive-deps
  const src = prod || w.photo;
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
    <section className="wbuy">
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
    avatar: img.face(c.g === 'f' ? 'f' : 'm', 1),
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

export default function Scan({ nav, open }) {
  const s = useGame();
  const input = useRef(null);
  const gallery = useRef(null);
  const [phase, setPhase] = useState(open ? 'result' : 'idle'); // idle | reading | result | miss | error
  const [photo, setPhoto] = useState(open?.photo || null);
  const [res, setRes] = useState(open ? { wine: open, vintage: open.vintage, scan_id: open.scan, rating: open.rating, at: open.at } : null);
  const [tab, setTab] = useState('all');
  const [msg, setMsg] = useState('');
  const [boom, setBoom] = useState(0);
  const scans = s.scans || [];
  // favoritos na ordem em que foram guardados, com a nota e a data mais recentes do histórico
  const favList = Object.values(s.favs || {}).sort((a, b) => b.favAt - a.favAt).map(f => ({ ...f, ...(scans.find(x => wineKey(x) === f.id) || {}) }));

  const onFile = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhase('reading'); setMsg(''); sfx('iris');
    try {
      const im = await prepareImage(file);
      setPhoto(im.preview);
      const r = await scanLabel(im.base64);
      if (!r?.found) { setMsg(r?.reason || 'Não achei um rótulo de vinho nessa foto.'); setPhase('miss'); sfx('no'); return; }
      const w = r.wine;
      const thumb = await thumbOf(im.preview).catch(() => null);
      const got = actions.addScan({ id: w.id, scan: r.scan_id, name: w.name, producer: w.producer, wine_type: w.wine_type, grapes: w.grapes, country: w.country, region: w.region, appellation: w.appellation, alcohol: w.alcohol, description: w.description, pairings: w.pairings, status: w.status, style: w.style, drink_from: w.drink_from, drink_to: w.drink_to, vintage: r.vintage, rating: null, photo: thumb });
      // foto real: vai para o Storage em segundo plano; a lista passa a usar o link do servidor
      uploadScanPhoto(r.scan_id, im.base64).then(p => { if (p?.url) actions.setScanPhoto(r.scan_id, p.url); });
      setRes({ ...r, xp: got.xp, at: Date.now() });
      setPhase('result'); sfx('unlock'); buzz([15, 30, 40]);
      if (r.is_new || got.xp) setTimeout(() => { setBoom(b => b + 1); sfx('win'); }, 350);
    } catch (err) { setMsg(err.message || 'Algo deu errado.'); setPhase('error'); sfx('no'); }
  };
  const [ask, setAsk] = useState(null); // pedido de consentimento: null | { cam }
  const legal = useLegal();
  usePremium();
  const toast2 = useToast();
  const left = scansLeft(s);
  const pick = cam => {
    sfx('tap');
    if (left <= 0) { // limite do plano grátis (só no app do iPhone) ou teto de uso justo do Premium
      if (premiumActive()) { toast2({ kicker: 'Leitor de rótulos', text: 'Você chegou ao limite de leituras deste mês. Ele renova no dia 1º.' }); return; }
      nav.push('premium', { reason: 'scan' }); return;
    }
    if (!aiConsent()) { setAsk({ cam }); return; }
    (cam ? input : gallery).current?.click();
  };
  const agree = () => { setAiConsent(true); const cam = ask?.cam; setAsk(null); sfx('ok'); (cam ? input : gallery).current?.click(); };
  const reset = () => { setPhase('idle'); setRes(null); setPhoto(null); setMsg(''); };

  return (
    <div className="screen scan">
      <div className="paper" />
      <Confetti fire={boom} />
      <header className="appbar centered">
        <button className="iconbtn" onClick={() => (phase === 'result' && !open ? reset() : nav.pop())} aria-label={phase === 'result' && !open ? 'Nova leitura' : 'Fechar'}>{phase === 'result' && !open ? <I.back /> : <I.close />}</button>
        <div className="ttl"><small>Trovino</small><b>{phase === 'result' ? 'Ficha do vinho' : 'Ler um rótulo'}</b></div>
        <span className="statchip"><I.wine size={16} style={{ color: 'var(--wine)' }} /><b className="num">{scans.length}</b></span>
      </header>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={onFile} />

      <div className="scroll gut" style={{ paddingBottom: 30 }}>
        <AnimatePresence mode="wait">
          {phase === 'idle' && (
            <motion.div key="idle" className="scan-idle" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease: EASE }}>
              <div className="t-reveal" style={{ textAlign: 'center', display: 'grid', gap: 6, justifyItems: 'center' }}>
                <span className="chip amber"><I.scan /> Scanner de rótulos</span>
                <h1 className="display">Que vinho é <em>esse</em>?</h1>
                <p className="body">Fotografe o rótulo. O Trovino identifica o vinho, guarda a sua nota e mostra o que aprender com ele.</p>
                {storeAvailable() && !premiumActive() && <button type="button" className="chip gold-premium" onClick={() => nav.push('premium', { reason: left ? undefined : 'scan' })}><I.premium size={15} /> {left ? `${left} ${left === 1 ? 'leitura grátis restante' : 'leituras grátis restantes'}` : 'Leituras grátis usadas'}</button>}
              </div>
              <motion.button className="scan-target" onClick={() => pick(true)} disabled={!scanAvailable} whileTap={{ scale: 0.95 }} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease: BOUNCE, delay: 0.1 }} aria-label="Abrir a câmera">
                <span className="scan-corners" /><span className="scan-pulse" />
                <I.camera size={46} fill />
                <b>Abrir a câmera</b>
              </motion.button>
              {scanAvailable
                ? <button className="btn tonal" onClick={() => pick(false)}><I.image /> Escolher uma foto</button>
                : <p className="note"><I.lock size={20} /><span>O scanner precisa falar com o servidor do Trovino, e esta prévia não tem acesso à internet. Ele funciona no app do iPhone e no site publicado.</span></p>}
              {scans.length > 0 && (
                <section style={{ marginTop: 10 }}>
                  <div className="sechead"><span className="row" style={{ gap: 8 }}><I.history size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Seus rótulos</h2></span><span className="label" style={{ color: 'var(--outline)' }}>{scans.length}</span></div>
                  <div className="pz-seg wtabs" role="tablist">
                    {[['all', 'Todos', scans.length], ['fav', 'Quero provar', favList.length]].map(([k, l, n]) => (
                      <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); sfx('tap'); }}>
                        {tab === k && <motion.i layoutId="wtab" className="pz-seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                        <span className="lbl">{k === 'fav' && <I.heart size={15} fill />} {l} <em className="num">{n}</em></span>
                      </button>
                    ))}
                  </div>
                  {tab === 'fav' && favList.length === 0 && <p className="small muted" style={{ textAlign: 'center', padding: '14px 0' }}>Toque em "Quero provar" na ficha de um vinho para anotá-lo aqui.</p>}
                  <div style={{ display: 'grid', gap: 8 }}>
                    {(tab === 'fav' ? favList : scans).slice(0, 60).map(w => (
                      <button key={w.scan || w.id} className="card white scanrow" onClick={() => { sfx('tap'); nav.push('scan', { open: w }, { kind: 'push' }); }}>
                        <RowPhoto w={w} />
                        <span className="grow" style={{ minWidth: 0 }}><b className="ell" style={{ display: 'block' }}>{w.name}{w.vintage ? ` ${w.vintage}` : ''}</b><span className="small muted ell" style={{ display: 'block' }}>{[w.producer, w.country].filter(Boolean).join(' · ')}</span></span>
                        <span className="scanrow-meta">{w.rating ? <b className="num"><I.star size={14} fill /> {w.rating}</b> : <small>sem nota</small>}<small>{s.favs?.[wineKey(w)] && <I.heart size={12} fill style={{ color: '#E06A85', verticalAlign: -1 }} />} {fmtDate(w.at)}</small></span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </motion.div>
          )}

          {phase === 'reading' && (
            <motion.div key="reading" className="scan-reading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="scan-frame">{photo && <img src={photo} alt="" />}<span className="scan-line" /><span className="scan-corners" /></div>
              <h2 className="h1" style={{ textAlign: 'center' }}>Lendo o rótulo…</h2>
              <p className="body muted" style={{ textAlign: 'center' }}>Produtor, uva, região e safra.</p>
            </motion.div>
          )}

          {(phase === 'miss' || phase === 'error') && (
            <motion.div key="miss" className="scan-reading" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {photo && <div className="scan-frame dim"><img src={photo} alt="" /></div>}
              <h2 className="h1" style={{ textAlign: 'center' }}>{phase === 'miss' ? 'Não consegui ler' : 'Algo deu errado'}</h2>
              <p className="body" style={{ textAlign: 'center' }}>{msg}</p>
              <p className="small muted" style={{ textAlign: 'center' }}>Dica: chegue perto, com o rótulo da frente inteiro e sem reflexo.</p>
              <button className="btn" onClick={() => pick(true)}><I.camera /> Tentar de novo</button>
              <button className="btn tonal" onClick={reset}>Voltar</button>
            </motion.div>
          )}

          {phase === 'result' && res && (
            <div key="result">
              <WineSheet nav={nav} wine={res.wine} vintage={res.vintage} scanId={res.scan_id} isNew={res.is_new} xp={res.xp} initialRating={res.rating} photo={photo} at={res.at} />
              {!open && <button className="btn tonal" style={{ marginTop: 14 }} onClick={() => pick(true)}><I.camera /> Ler outro rótulo</button>}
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
