import { useEffect, useMemo, useRef, useState } from 'react';
import { conceptBySlug, game, regionBySlug } from '../game/content.js';
import { actions } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { sfx } from '../ui/kit.jsx';
import { LogoV } from '../ui/brand.jsx';
import Quarto from '../components/quarto/Quarto.jsx';

const pageById = Object.fromEntries(game.pages.map(p => [p.id, p]));
const SECTION = { overview: 'Visão geral', terroir: 'Terroir', grapes: 'Uvas', subregions: 'Sub-regiões', wineries: 'Vinícolas', entry: 'Ficha' };
const WIDE = 700;

function PageView({ p, n }) {
  const c = p.concept ? conceptBySlug[p.concept] : null;
  return (
    <>
      <div className="qt-scroll page">
        <span className="chip gold" style={{ justifySelf: 'start' }}><I.clock /> {Math.max(1, Math.round((p.secs || 60) / 60))} min de leitura</span>
        <h1 className="display">{p.title}</h1>
        {p.key && <p className="page-key">{p.key}</p>}
        {(p.body || '').split('\n').filter(Boolean).map((t, k) => <p key={k} className="body page-p">{t}</p>)}
        {c && (
          <div className="page-cards">
            {c.analogy && <div className="card flat notecard"><span className="eyebrow row" style={{ gap: 6 }}><I.bulb size={16} /> Pense assim</span><p>{c.analogy}</p></div>}
            {c.effect && <div className="card flat notecard"><span className="eyebrow row" style={{ gap: 6 }}><I.cellar size={16} /> O que muda no vinho</span><p>{c.effect}</p></div>}
            {c.mistake && <div className="card flat notecard warn"><span className="eyebrow row" style={{ gap: 6 }}><I.shield size={16} /> Erro comum</span><p>{c.mistake}</p></div>}
          </div>
        )}
        {p.remember && (
          <div className="remember">
            <span className="token"><I.stories size={22} /></span>
            <div className="grow"><span className="eyebrow">Caderno do sommelier</span>{p.remember.split('\n').filter(Boolean).map((t, k) => <p key={k}>{t}</p>)}</div>
          </div>
        )}
      </div>
      <span className="qt-folio num">{n}</span>
    </>
  );
}

const End = () => <div className="qt-end" />;

/* Material didático como um livro de capa dura (Quarto, do Scrolltide): toque
   na capa para abrir, arraste para os lados ou use os botões para virar. */
export default function Reader({ nav, ids, title, start = 0 }) {
  const pages = ids.map(id => pageById[id]).filter(Boolean);
  const host = useRef(null);
  const book = useRef(null);
  const [mode, setMode] = useState(() => (window.innerWidth >= WIDE * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fz')) || 1) ? 'spread' : 'single'));
  const s0 = start > 0 ? (mode === 'spread' ? Math.floor(start / 2) + 1 : start + 1) : 0;
  const [step, setStep] = useState(s0);

  useEffect(() => {
    const el = host.current;
    const ro = new ResizeObserver(() => setMode(el.clientWidth >= WIDE ? 'spread' : 'single'));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const first = pages[0];
  const region = first ? regionBySlug[first.region]?.name : null;
  const cover = (
    <div className="qt-cover">
      <LogoV width={86} light />
      <span className="qt-cover-kicker">{first?.concept ? 'Fundamentos' : region || 'Caderno'}</span>
      <h2 className="qt-cover-title">{title}</h2>
      <p className="qt-cover-sub">{pages.length} {pages.length === 1 ? 'página' : 'páginas'} · {Math.max(1, Math.round(pages.reduce((n, p) => n + (p.secs || 60), 0) / 60))} min</p>
      <span className="qt-cover-tap">Toque para abrir</span>
    </div>
  );

  const leaves = useMemo(() => {
    if (mode === 'single') return [[cover, <End />], ...pages.map((p, k) => [<PageView p={p} n={k + 1} />, <End />])];
    const L = [[cover, <End />]];
    for (let k = 0; k < pages.length; k += 2) L.push([<PageView p={pages[k]} n={k + 1} />, pages[k + 1] ? <PageView p={pages[k + 1]} n={k + 2} /> : <End />]);
    L.push([<End />, <End />]);
    return L;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, ids.join()]);

  // which pages are open now
  const open = step === 0 ? [] : mode === 'single' ? [step - 1] : [2 * step - 3, 2 * step - 2].filter(k => k >= 0 && k < pages.length);
  useEffect(() => { open.forEach(k => pages[k] && actions.markRead(pages[k].id)); }, [step, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const lastStep = leaves.length - 1;
  const atEnd = step >= (mode === 'single' ? lastStep : Math.min(lastStep, Math.ceil(pages.length / 2)));
  const go = d => {
    if (d > 0 && atEnd) return nav.pop();
    book.current?.go(d);
  };
  const shown = open.length ? open[open.length - 1] : -1;
  const cur = pages[Math.max(0, shown)];
  if (!first) return null;
  return (
    <div className="screen reader reader-book">
      <div className="paper rose" />
      <header className="appbar">
        <button className="iconbtn" onClick={() => nav.pop()} aria-label="Fechar"><I.close /></button>
        <div className="ttl"><small>{cur.concept ? 'Fundamentos' : regionBySlug[cur.region]?.name || 'Caderno'} · {step ? SECTION[cur.section] : 'Capa'}</small><b>{title}</b></div>
        <span className="chip num">{shown + 1} / {pages.length}</span>
      </header>
      <div className="reader-bars gut">{pages.map((_, n) => <i key={n} className={n < shown ? 'done' : open.includes(n) ? 'on' : ''} />)}</div>
      <div className="reader-stage" ref={host}>
        <Quarto key={mode} ref={book} mode={mode} leaves={leaves} start={step} onStep={s => { setStep(s); sfx('tap'); }} label={`${title}. Use as setas para virar as páginas.`} />
      </div>
      <div className="footbar gut row">
        <button className="btn tonal sm sq" onClick={() => go(-1)} disabled={step === 0} aria-label="Página anterior"><I.back size={22} /></button>
        <button className="btn" onClick={() => go(1)}>{step === 0 ? 'Abrir o livro' : atEnd ? 'Concluir leitura' : 'Virar a página'} <I.arrow size={18} /></button>
      </div>
    </div>
  );
}
