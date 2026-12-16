// Peças da adega real e do Barrica na ficha do vinho (v1.2).
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { STATUS_ORDER, STATUS_PT, STYLES, along, askAlerts, cellarKey, statusOf, styleOf, windowOf } from '../game/cellar.js';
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

/** Linha de uma garrafa na aba Garrafas da Adega. */
export function BottleRow({ b, onOpen }) {
  const st = statusOf(b);
  return (
    <button type="button" className={`card white cl-row s-${st.k}`} onClick={onOpen}>
      <span className="cl-mini" style={{ '--bc': COLOR[styleOf(b)] }} aria-hidden="true"><i /><b /></span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b className="ell" style={{ display: 'block' }}>{b.name}{b.vintage ? ` ${b.vintage}` : ''}</b>
        <span className="cl-pill" style={{ '--pc': TINT[st.k] }}>{st.short}</span>
        <WindowBar from={b.from} to={b.to} vintage={b.vintage} />
      </span>
      <span className="cl-qty num">×{b.qty}</span>
    </button>
  );
}
const COLOR = { tinto_leve: '#7a2e3e', tinto_encorpado: '#4a2530', branco: '#E8D27A', rose: '#F7A8B8', espumante: '#EBD99A', fortificado: '#6f2c1a' };

/** Aba Garrafas: resumo e lista agrupada por urgência. */
export function Bottles({ nav }) {
  const s = useGame();
  const list = Object.values(s.cellar || {}).filter(b => b.qty > 0).map(b => ({ b, st: statusOf(b) }))
    .sort((x, y) => STATUS_ORDER[x.st.k] - STATUS_ORDER[y.st.k] || x.b.to - y.b.to);
  // abre a ficha pela leitura mais recente deste vinho (assim a nota vale), com a safra da garrafa
  const openBottle = b => {
    sfx('tap');
    const sc = (s.scans || []).find(x => x.id && x.id === b.id);
    nav.push('scan', { open: sc ? { ...sc, vintage: b.vintage } : { ...b, id: b.id || b.wineKey, scan: null } }, { kind: 'push' });
  };
  const total = list.reduce((n, x) => n + x.b.qty, 0);
  const count = k => list.filter(x => x.st.k === k).length;
  const groups = ['last', 'past', 'ready', 'young'].map(k => ({ k, items: list.filter(x => x.st.k === k) })).filter(g => g.items.length);
  if (!list.length) return (
    <div className="card flat empty">
      <img src={BARRICA.think} alt="" style={{ width: 88 }} />
      <b className="h2">Nenhuma garrafa guardada</b>
      <p className="small muted">Escaneie o rótulo de um vinho que você tem em casa e toque em "Guardar na adega". Eu calculo a melhor época para abrir e aviso você.</p>
      <button className="btn" style={{ marginTop: 6 }} onClick={() => nav.push('scan', {}, { kind: 'push' })}><I.camera /> Ler um rótulo</button>
    </div>
  );
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}>
      <div className="cl-sum">
        <div className="s-ready"><b className="num">{count('ready')}</b><small>no ponto</small></div>
        <div className="s-last"><b className="num">{count('last') + count('past')}</b><small>{count('past') ? 'beba logo' : 'última chamada'}</small></div>
        <div className="s-young"><b className="num">{total}</b><small>{total === 1 ? 'garrafa' : 'garrafas'}</small></div>
      </div>
      {groups.map(g => (
        <section key={g.k}>
          <h3 className="cl-sec">{STATUS_PT[g.k]}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}>
            {g.items.map(({ b }) => <BottleRow key={b.key} b={b} onOpen={() => openBottle(b)} />)}
          </div>
        </section>
      ))}
      <p className="small muted" style={{ textAlign: 'center', marginTop: 6 }}>As janelas são estimativas do Trovino pela uva, região e estilo.</p>
    </div>
  );
}
