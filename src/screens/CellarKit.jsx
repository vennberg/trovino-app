// Peças da adega real e do Barrica na ficha do vinho (v1.2).
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { STATUS_ORDER, STATUS_PT, STYLES, alertsOf, along, askAlerts, cellarKey, statusOf, styleOf, windowOf } from '../game/cellar.js';
import { PREVIEW } from '../game/auth.js';
import { cutoutUrl } from '../game/cutout.js';
import { knownProductPhoto, productPhoto } from '../game/wine.js';
import { factsFor } from '../game/barrica.js';
import { actions, useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { BOUNCE, EASE, Sheet, buzz, sfx, useToast } from '../ui/kit.jsx';
import '../styles/cellar.css';

const BARRICA = { think: 'img/mascots/barril-think.webp', hello: 'img/mascots/barril-hello.webp', jump: 'img/mascots/barril-jump.webp' };
const TINT = { young: 'var(--cl-lilac)', ready: 'var(--cl-teal)', last: 'var(--cl-orange)', past: 'var(--cl-rose)' };
const THIS_YEAR = new Date().getFullYear();

/** Régua da janela: do ano da safra (ou do início) até um pouco depois do fim, com a marca de hoje. */
export function WindowBar({ from, to, vintage, big }) {
  const a = Math.min(vintage || from, from, THIS_YEAR), b = Math.max(to + 1, THIS_YEAR);
  const x0 = along(new Date(from, 0, 1).getTime(), a, b), x1 = along(new Date(to, 11, 31).getTime(), a, b);
  const lastX = along(new Date(to, 11, 31).getTime() - 182 * 864e5, a, b);
  const now = along(Date.now(), a, b);
  return (
    <div className={'cl-bar' + (big ? ' big' : '')} aria-hidden="true">
      <span className="rail" />
      <span className="ok" style={{ left: `${x0 * 100}%`, width: `${Math.max(0, lastX - x0) * 100}%` }} />
      <span className="last" style={{ left: `${lastX * 100}%`, width: `${Math.max(0, x1 - lastX) * 100}%` }} />
      <span className="now" style={{ left: `${now * 100}%` }} />
      {big && <span className="ticks"><b>{a}</b><b style={{ left: `${now * 100}%` }}>hoje</b><b>{b}</b></span>}
    </div>
  );
}

const Stepper = ({ value, onChange, min = 1, max = 99, label }) => (
  <div className="cl-step" role="group" aria-label={label}>
    <button type="button" onClick={() => { onChange(Math.max(min, value - 1)); sfx('tap'); }} disabled={value <= min} aria-label="Menos">−</button>
    <b className="num">{value}</b>
    <button type="button" onClick={() => { onChange(Math.min(max, value + 1)); sfx('tap'); }} disabled={value >= max} aria-label="Mais">+</button>
  </div>
);

/** Folha "Guardar na adega": safra, quantidade, janela estimada, cuidados e avisos. */
export function KeepSheet({ open, onClose, wine, wineKey, vintage: read }) {
  const toast = useToast();
  const [vintage, setVintage] = useState(read || THIS_YEAR - 2);
  const [nv, setNv] = useState(!read && /espum/i.test(wine?.wine_type || ''));
  const [qty, setQty] = useState(1);
  const [notify, setNotify] = useState(true);
  const v = nv ? null : vintage;
  const win = windowOf(wine, v);
  const st = statusOf(win);
  const style = STYLES[styleOf(wine)];
  const save = async () => {
    const key = cellarKey(wineKey, v);
    actions.cellarAdd({ key, wineKey, id: wine.id, name: wine.name, producer: wine.producer, wine_type: wine.wine_type, grapes: wine.grapes, country: wine.country, region: wine.region, appellation: wine.appellation, style: styleOf(wine), drink_from: wine.drink_from, drink_to: wine.drink_to, description: wine.description, pairings: wine.pairings, vintage: v, qty, from: win.from, to: win.to, notify });
    sfx('unlock'); buzz([10, 30, 20]);
    toast({ kicker: 'Adega', text: `${qty} ${qty === 1 ? 'garrafa guardada' : 'garrafas guardadas'}. ${st.k === 'young' ? `Eu aviso quando entrar no ponto.` : 'Eu aviso antes de passar do ponto.'}` });
    onClose();
    if (notify) askAlerts();
  };
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="cl-keep t-reveal">
        <h2 className="h1">Guardar na adega</h2>
        <p className="small muted">{[wine?.producer, wine?.name].filter(Boolean).join(' · ')}</p>

        <div className="cl-field">
          <div><b>Safra</b><small>{nv ? 'sem ano no rótulo' : read ? 'lida no rótulo, confira' : 'confira no rótulo'}</small></div>
          {nv ? <button type="button" className="chip line" onClick={() => setNv(false)}>Tem safra</button> : <Stepper value={vintage} onChange={setVintage} min={1950} max={THIS_YEAR} label="Safra" />}
        </div>
        {!nv && <button type="button" className="cl-link" onClick={() => setNv(true)}>Não tem safra (espumante, vinho sem ano)</button>}
        <div className="cl-field">
          <div><b>Garrafas</b></div>
          <Stepper value={qty} onChange={setQty} min={1} max={48} label="Quantidade" />
        </div>

        <div className={`cl-win s-${st.k}`}>
          <div className="row" style={{ justifyContent: 'space-between' }}><b className="cl-st">{STATUS_PT[st.k]}</b><span className="cl-est">estimativa</span></div>
          <b className="cl-range">{win.nv ? `Beba até ${win.to}` : win.from === win.to ? `Melhor em ${win.from}` : `Melhor entre ${win.from} e ${win.to}`}</b>
          <WindowBar from={win.from} to={win.to} vintage={v} big />
          <p className="small">{win.nv ? 'Sem safra, conto a partir de hoje.' : 'Calculado pela uva, região e estilo.'} A maioria dos vinhos é feita para beber jovem.</p>
        </div>

        <div className="cl-care">
          <img src={BARRICA.hello} alt="" />
          <p><b>Cuidados de guarda · {style.name}</b><br />{style.care}</p>
        </div>

        <label className="cl-tog">
          <span><b>Me avisar</b><small>{st.k === 'young' ? 'quando entrar no ponto e na última chamada' : 'na última chamada'}</small></span>
          <input type="checkbox" checked={notify} onChange={e => { setNotify(e.target.checked); sfx('tap'); }} />
          <i aria-hidden="true" />
        </label>
        <button className="btn" onClick={save}><I.cellar /> Guardar {qty} {qty === 1 ? 'garrafa' : 'garrafas'}</button>
      </div>
    </Sheet>
  );
}

/** Na ficha: as garrafas deste vinho que já estão na adega, com o estado e "Abri uma". */
export function InCellar({ wineKey }) {
  const s = useGame();
  const toast = useToast();
  const mine = Object.values(s.cellar || {}).filter(b => b.wineKey === wineKey && b.qty > 0);
  if (!mine.length) return null;
  const openOne = b => {
    const left = actions.cellarOpen(b.key);
    sfx('clink'); buzz(12);
    toast({ kicker: 'Saúde!', text: left?.qty ? `Ficam ${left.qty} na adega. Dê sua nota aqui em cima.` : 'Essa era a última. Dê sua nota aqui em cima.' });
  };
  return (
    <div className="cl-here">
      {mine.map(b => {
        const st = statusOf(b);
        return (
          <div key={b.key} className={`cl-here-row s-${st.k}`}>
            <span className="grow"><small>Na sua adega · {b.vintage || 'sem safra'}</small><b>{b.qty} {b.qty === 1 ? 'garrafa' : 'garrafas'} · {st.short}</b></span>
            <button type="button" className="btn white sm" onClick={() => openOne(b)}>Abri uma</button>
          </div>
        );
      })}
    </div>
  );
}

/** O Barrica embaixo da ficha, com uma curiosidade por vez. */
export function BarricaFacts({ wine, learn }) {
  const facts = useMemo(() => factsFor(wine, learn), [wine, learn]);
  const [i, setI] = useState(0);
  const f = facts[i % facts.length];
  if (!f) return null;
  const next = () => { setI(n => n + 1); sfx('flip'); buzz(6); };
  return (
    <section className="cl-barrica" aria-label="Curiosidades do Barrica">
      <motion.img key={i} className="cl-barrica-pic" src={i % 3 === 2 ? BARRICA.jump : BARRICA.think} alt="Barrica" initial={{ y: 6, rotate: -3 }} animate={{ y: 0, rotate: 0 }} transition={{ duration: 0.4, ease: BOUNCE }} />
      <div className="cl-balloon">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: EASE }}>
            <span className={`cl-tag t-${f.topic}`}>{f.label}</span>
            <p>{i === 0 ? 'Sabia que ' + lower(f.text) : f.text}</p>
          </motion.div>
        </AnimatePresence>
        {facts.length > 1 && (
          <div className="cl-bfoot">
            <span className="cl-dots">{facts.map((_, k) => <i key={k} className={k === i % facts.length ? 'on' : ''} />)}</span>
            <button type="button" className="cl-more" onClick={next}>Mais uma <I.arrow size={16} /></button>
          </div>
        )}
      </div>
    </section>
  );
}
// "Sabia que a Malbec…": só quando a frase começa com artigo ou preposição comum; senão mostra a frase como está
const lower = t => (/^(A|O|As|Os|Em|No|Na|Nos|Nas|Com|De|Do|Da|Ela|Ele|É|Era|Junto|Uma|Um)\b/.test(t) && !/^De onde vem/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1).replace(/\.$/, '?') : t);

/* ---------- fotos das garrafas (foto de produto sem fundo) ---------- */
const COLOR = { tinto_leve: '#7a2e3e', tinto_encorpado: '#4a2530', branco: '#E8D27A', rose: '#F7A8B8', espumante: '#EBD99A', fortificado: '#6f2c1a' };
const productOf = async b => {
  if (PREVIEW) return window.__trovinoProduct?.[b.id] || null;
  return (await productPhoto(b).catch(() => null)) || (await knownProductPhoto(b.id));
};
/** URL da garrafa recortada (ou null: aí entra o desenho da garrafa na cor do estilo). */
export function useBottlePhoto(b) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let on = true;
    productOf(b).then(cutoutUrl).then(u => on && setUrl(u)).catch(() => {});
    return () => { on = false; };
  }, [b.id, b.name, b.producer]); // eslint-disable-line react-hooks/exhaustive-deps
  return url;
}
/** A garrafa em pé: foto recortada, ou o desenho na cor do estilo enquanto não tem foto. */
export function BottlePic({ b, h = 150, className = '' }) {
  const url = useBottlePhoto(b);
  if (url) return <img className={'cl-pic ' + className} src={url} alt="" style={{ height: h }} draggable={false} />;
  const c = COLOR[styleOf(b)];
  return (
    <svg className={'cl-draw ' + className} viewBox="0 0 40 140" style={{ height: h, width: h * 40 / 140 }} aria-hidden="true">
      <rect x="15" y="0" width="10" height="16" rx="2" fill="#3a1d24" />
      <path d="M16 14h8v22c0 7 13 13 13 27v70a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7V63c0-14 13-20 13-27z" fill={c} />
      <path d="M31 66c2 3 3 6 3 10v54" stroke="#ffffff55" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <rect x="6" y="82" width="28" height="32" rx="3" fill="#FBF6D9" />
      <rect x="11" y="92" width="18" height="3" rx="1.5" fill={c} opacity=".7" />
      <rect x="13" y="99" width="14" height="2.5" rx="1.25" fill="#1E1A1D" opacity=".35" />
    </svg>
  );
}

const TINT_BG = { young: '#E4E1FD', ready: '#DDEFE9', last: '#FFE3C7', past: '#FFE3C7' };
const TINT_INK = { young: '#5148B8', ready: '#2F7A72', last: '#8A4B00', past: '#8A4B00' };
const PLANK = { young: '#C2BCF5', ready: '#A9CFC4', last: '#E9B98A', past: '#E9B98A' };
const SERVE = { tinto_leve: '14–16 °C', tinto_encorpado: '16–18 °C', branco: '8–10 °C', rose: '8–10 °C', espumante: '6–8 °C', fortificado: '14–16 °C' };
const FILTERS = [['all', 'Todas'], ['tinto', 'Tintos'], ['branco', 'Brancos'], ['rose', 'Rosés'], ['espumante', 'Espumantes'], ['fortificado', 'Doces']];
const inFilter = (b, f) => f === 'all' || styleOf(b).startsWith(f);
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesAno = t => { const d = new Date(t); return `${MESES[d.getMonth()]} ${d.getFullYear()}`; };
const place = b => [b.region || b.appellation, b.country].filter(Boolean).join(', ');
const GROUP_PT = { last: 'Abra logo', past: 'Passou do ponto', ready: 'No ponto', young: 'Guardando' };
const chunk = (a, n) => a.reduce((o, x, i) => (i % n ? o[o.length - 1].push(x) : o.push([x]), o), []);

/** Linha da lista: foto, nome, estado e a régua. */
export function BottleRow({ b, onOpen }) {
  const st = statusOf(b);
  return (
    <button type="button" className={`card white cl-row s-${st.k}`} onClick={onOpen}>
      <span className="cl-tile" style={{ background: TINT_BG[st.k] }}><BottlePic b={b} h={104} /></span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b className="ell" style={{ display: 'block', fontSize: 15.5 }}>{b.name}{b.vintage ? ` ${b.vintage}` : ''}</b>
        {b.producer && <small className="ell cl-sub">{[b.producer, b.region || b.country].filter(Boolean).join(' · ')}</small>}
        <span className="cl-pill" style={{ '--pc': TINT[st.k] }}>{st.short}</span>
        <WindowBar from={b.from} to={b.to} vintage={b.vintage} />
      </span>
      <span className="cl-qty num">×{b.qty}</span>
    </button>
  );
}

/** Uma prateleira: as garrafas em pé sobre a tábua, com nome e prazo embaixo. */
function Shelf({ k, items, onOpen }) {
  const n = items.reduce((t, x) => t + x.b.qty, 0);
  return (
    <section className="cl-shelf" style={{ background: TINT_BG[k] }}>
      <div className="cl-shelf-h"><b>{GROUP_PT[k]}</b><small style={{ color: TINT_INK[k] }}>{n} {n === 1 ? 'garrafa' : 'garrafas'}</small></div>
      {chunk(items, 4).map((row, r) => (
        <div key={r}>
          <div className="cl-shelf-row">
            {row.map(({ b, st }) => (
              <button key={b.key} type="button" className="cl-stand" onClick={() => onOpen(b)} aria-label={`${b.name}${b.vintage ? ' ' + b.vintage : ''}, ${st.short}`}>
                <BottlePic b={b} h={150} />
                {b.qty > 1 && <span className="cl-badge num">×{b.qty}</span>}
              </button>
            ))}
            {Array.from({ length: 4 - row.length }, (_, i) => <span key={'e' + i} className="cl-stand" />)}
          </div>
          <div className="cl-plank" style={{ background: PLANK[k] }} />
          <div className="cl-names">
            {row.map(({ b, st }) => <span key={b.key}><span className="cl-nm">{b.name}{b.vintage ? ` ${b.vintage}` : ''}</span><b style={{ color: TINT_INK[k] }}>{st.k === 'young' ? `abre em ${b.from}` : st.k === 'past' ? 'beba logo' : `até ${b.to}`}</b></span>)}
            {Array.from({ length: 4 - row.length }, (_, i) => <span key={'e' + i} />)}
          </div>
        </div>
      ))}
    </section>
  );
}

/** A garrafa aberta: foto grande, janela, abrir/somar, cuidados e histórico. */
export function BottleSheet({ b, onClose, onFicha }) {
  const s = useGame();
  const toast = useToast();
  const live = b && s.cellar?.[b.key];
  const cur = live || b;
  if (!cur) return <Sheet open={false} onClose={onClose} />;
  const st = statusOf(cur);
  const style = STYLES[styleOf(cur)];
  const next = cur.notify !== false ? alertsOf(cur)[0] : null;
  const grapes = (cur.grapes || []).slice(0, 2).join(', ');
  const openOne = () => {
    const left = actions.cellarOpen(cur.key);
    sfx('clink'); buzz(12);
    toast({ kicker: 'Saúde!', text: left?.qty ? `Ficam ${left.qty} na adega. Dê sua nota na ficha.` : 'Essa era a última. Dê sua nota na ficha.' });
    if (!left?.qty) onClose();
  };
  const addOne = () => { actions.cellarSetQty(cur.key, cur.qty + 1); sfx('tap'); buzz(6); };
  return (
    <Sheet open={!!b} onClose={onClose}>
      <div className="cl-detail">
        <div className="cl-hero" style={{ background: TINT_BG[st.k] }}>
          <span className="cl-halo" />
          <span className="cl-floor" />
          <motion.div initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease: BOUNCE }}><BottlePic b={cur} h={260} /></motion.div>
          <span className="cl-count"><b className="num">×{cur.qty}</b><small>na adega</small></span>
        </div>
        {place(cur) || cur.producer ? <p className="small muted">{[cur.producer, place(cur)].filter(Boolean).join(' · ')}</p> : null}
        <h2 className="cl-title">{cur.name}</h2>
        <div className="cl-tags">
          <span>{cur.vintage ? `Safra ${cur.vintage}` : 'Sem safra'}</span>
          {grapes && <span>{grapes}</span>}
          <span>{style.name}</span>
        </div>
        <div className={`cl-win s-${st.k}`}>
          <div className="row" style={{ justifyContent: 'space-between' }}><b className="cl-st">{STATUS_PT[st.k]}</b><span className="cl-est">estimativa</span></div>
          <b className="cl-range">{cur.from === cur.to ? `Melhor em ${cur.from}` : `Melhor entre ${cur.from} e ${cur.to}`}</b>
          <WindowBar from={cur.from} to={cur.to} vintage={cur.vintage} big />
        </div>
        <div className="cl-acts2">
          <button type="button" className="btn" onClick={openOne} disabled={cur.qty <= 0}>Abri uma</button>
          <button type="button" className="btn white" onClick={addOne}><I.add size={18} /> 1 garrafa</button>
        </div>
        <div className="cl-facts">
          <div><small>Guardada em</small><b>{mesAno(cur.addedAt || Date.now())}</b></div>
          <div><small>Servir a</small><b>{SERVE[styleOf(cur)]}</b></div>
          <div><small>Aviso</small><b>{cur.notify === false ? 'desligado' : next ? mesAno(next.at) : st.k === 'young' ? '—' : 'abra já'}</b></div>
        </div>
        <div className="cl-care">
          <img src={BARRICA.hello} alt="" />
          <p><b>Cuidados de guarda</b><br />{style.care}</p>
        </div>
        {!!cur.opened?.length && (
          <div className="cl-hist">
            <b>Histórico</b>
            {cur.opened.slice(-4).reverse().map(t => <div key={t}><span>Abriu uma</span><small>{mesAno(t)}</small></div>)}
            <div><span>Guardou na adega</span><small>{mesAno(cur.addedAt || Date.now())}</small></div>
          </div>
        )}
        <button type="button" className="btn white" onClick={() => onFicha(cur)}>Ver a ficha do vinho <I.arrow size={18} /></button>
      </div>
    </Sheet>
  );
}

const VIEW_KEY = 'trovino-cellar-view';

/** Aba Garrafas: destaque do dia, resumo, filtros e estante (ou lista) por urgência. */
export function Bottles({ nav, onOpen, onBatch }) {
  const s = useGame();
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState(() => { try { return localStorage.getItem(VIEW_KEY) || 'shelf'; } catch { return 'shelf'; } });
  const all = Object.values(s.cellar || {}).filter(b => b.qty > 0).map(b => ({ b, st: statusOf(b) }))
    .sort((x, y) => STATUS_ORDER[x.st.k] - STATUS_ORDER[y.st.k] || x.b.to - y.b.to);
  const list = all.filter(x => inFilter(x.b, filter));
  const pickView = v => { setView(v); sfx('tap'); try { localStorage.setItem(VIEW_KEY, v); } catch {} };
  const openBottle = b => { sfx('tap'); buzz(6); onOpen(b); };
  const count = k => all.filter(x => x.st.k === k).reduce((n, x) => n + x.b.qty, 0);
  const total = all.reduce((n, x) => n + x.b.qty, 0);
  const groups = ['last', 'past', 'ready', 'young'].map(k => ({ k, items: list.filter(x => x.st.k === k) })).filter(g => g.items.length);
  const today = all.find(x => x.st.k === 'last' || x.st.k === 'past') || all.find(x => x.st.k === 'ready');
  if (!all.length) return (
    <div className="card flat empty">
      <img src={BARRICA.think} alt="" style={{ width: 88 }} />
      <b className="h2">Nenhuma garrafa guardada</b>
      <p className="small muted">Escaneie o rótulo de um vinho que você tem em casa e toque em "Guardar na adega". Eu calculo a melhor época para abrir e aviso você.</p>
      <button className="btn" style={{ marginTop: 6 }} onClick={() => nav.push('scan', {}, { kind: 'push' })}><I.camera /> Ler um rótulo</button>
      <button className="btn tonal" onClick={() => { sfx('tap'); onBatch?.(); }}><I.inventory /> Adicionar lote</button>
      <small className="muted">Lote: várias garrafas numa foto só.</small>
    </div>
  );
  const openToday = () => {
    const left = actions.cellarOpen(today.b.key);
    sfx('clink'); buzz(12);
    toast({ kicker: 'Saúde!', text: left?.qty ? `Ficam ${left.qty} na adega.` : 'Essa era a última da adega.' });
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12 }}>
      {today && (
        <motion.div className="cl-today" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>
          <div className="cl-today-txt">
            <span className="cl-today-tag">{today.st.k === 'ready' ? 'Boa pedida hoje' : 'Abra hoje'}</span>
            <b className="cl-today-name">{today.b.name}{today.b.vintage ? ` ${today.b.vintage}` : ''}</b>
            <small>{[style0(today.b), place(today.b)].filter(Boolean).join(' · ')}</small>
            <p>{today.st.k === 'ready' ? `Está no ponto, e o melhor dele vai até ${today.b.to}.` : today.st.k === 'past' ? 'Já passou da janela estimada: melhor abrir logo.' : `Última chamada: o melhor dele é até o fim de ${today.b.to}.`}</p>
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn white sm" onClick={openToday}>Abri uma</button>
              <button type="button" className="cl-ghost" onClick={() => openBottle(today.b)}>Detalhes</button>
            </div>
          </div>
          <button type="button" className="cl-today-pic" onClick={() => openBottle(today.b)} aria-label="Ver a garrafa"><span /><BottlePic b={today.b} h={200} /></button>
        </motion.div>
      )}
      <button type="button" className="cl-batch" onClick={() => { sfx('tap'); onBatch?.(); }}>
        <span className="ico"><I.inventory size={22} /></span>
        <span className="grow"><b>Adicionar lote</b><small>Várias garrafas numa foto só</small></span>
        <I.chevron size={20} />
      </button>
      <div className="cl-sum four">
        <div className="s-all"><b className="num">{total}</b><small>{total === 1 ? 'garrafa' : 'garrafas'}</small></div>
        <div className="s-ready"><b className="num">{count('ready')}</b><small>no ponto</small></div>
        <div className="s-last"><b className="num">{count('last') + count('past')}</b><small>abra logo</small></div>
        <div className="s-young"><b className="num">{count('young')}</b><small>guardando</small></div>
      </div>
      <div className="cl-tools">
        <div className="cl-filters" role="group" aria-label="Filtrar por estilo">
          {FILTERS.filter(([k]) => k === 'all' || all.some(x => inFilter(x.b, k))).map(([k, t]) => (
            <button key={k} type="button" className={'cl-f' + (filter === k ? ' on' : '')} aria-pressed={filter === k} onClick={() => { setFilter(k); sfx('tap'); }}>{t}</button>
          ))}
        </div>
        <div className="cl-views" role="group" aria-label="Modo de ver">
          <button type="button" aria-label="Estante" aria-pressed={view === 'shelf'} className={view === 'shelf' ? 'on' : ''} onClick={() => pickView('shelf')}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 10h16M4 20h16M7 10V4M11 10V5M16 20v-6M12 20v-5" /></svg></button>
          <button type="button" aria-label="Lista" aria-pressed={view === 'list'} className={view === 'list' ? 'on' : ''} onClick={() => pickView('list')}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg></button>
        </div>
      </div>
      {!groups.length && <p className="small muted" style={{ textAlign: 'center' }}>Nenhuma garrafa desse estilo na adega.</p>}
      {view === 'shelf'
        ? groups.map(g => <Shelf key={g.k} k={g.k} items={g.items} onOpen={openBottle} />)
        : groups.map(g => (
          <section key={g.k}>
            <h3 className="cl-sec">{GROUP_PT[g.k]}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}>
              {g.items.map(({ b }) => <BottleRow key={b.key} b={b} onOpen={() => openBottle(b)} />)}
            </div>
          </section>
        ))}
      <div className="cl-tip">
        <img src={BARRICA.think} alt="" />
        <p>Toque numa garrafa para ver a janela de consumo e marcar quando abrir. As datas são estimativas pela uva, região e estilo.</p>
      </div>
    </div>
  );
}
/** Abre a ficha pela leitura mais recente deste vinho (assim a nota vale), com a safra da garrafa. */
export function openFicha(nav, s, b) {
  const sc = (s.scans || []).find(x => x.id && x.id === b.id);
  nav.push('scan', { open: sc ? { ...sc, vintage: b.vintage } : { ...b, id: b.id || b.wineKey, scan: null } }, { kind: 'push' });
}
const style0 = b => STYLES[styleOf(b)].name;
