import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { conceptBySlug, game, regionBySlug } from '../game/content.js';
import { actions } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE, sfx } from '../ui/kit.jsx';

const pageById = Object.fromEntries(game.pages.map(p => [p.id, p]));
const SECTION = { overview: 'Visão geral', terroir: 'Terroir', grapes: 'Uvas', subregions: 'Sub-regiões', wineries: 'Vinícolas', entry: 'Ficha' };

const v = {
  initial: d => ({ opacity: 0, x: d * 40, rotate: d * 1.5, filter: 'blur(4px)' }),
  animate: { opacity: 1, x: 0, rotate: 0, filter: 'blur(0px)', transition: { duration: 0.35, ease: EASE } },
  exit: d => ({ opacity: 0, x: d * -40, rotate: d * -1.5, filter: 'blur(4px)', transition: { duration: 0.22, ease: EASE } })
};

/* Leitura em páginas de ~1 minuto. Arraste para os lados ou use os botões. */
export default function Reader({ nav, ids, title, start = 0 }) {
  const pages = ids.map(id => pageById[id]).filter(Boolean);
  const [i, setI] = useState(Math.min(start, pages.length - 1));
  const [dir, setDir] = useState(1);
  const p = pages[i];
  const body = useRef(null);
  useEffect(() => { if (p) actions.markRead(p.id); body.current?.scrollTo(0, 0); }, [i]);
  const go = d => {
    const n = i + d;
    if (n < 0) return;
    if (n >= pages.length) return nav.pop();
    setDir(d);
    setI(n);
    sfx('tap');
  };
  if (!p) return null;
  const c = p.concept ? conceptBySlug[p.concept] : null;
  return (
    <div className="screen reader">
      <div className="paper rose" />
      <header className="appbar">
        <button className="iconbtn" onClick={() => nav.pop()} aria-label="Fechar"><I.close /></button>
        <div className="ttl"><small>{c ? 'Fundamentos' : regionBySlug[p.region]?.name || 'Caderno'} · {SECTION[p.section]}</small><b>{title}</b></div>
        <span className="chip num">{i + 1} / {pages.length}</span>
      </header>
      <div className="reader-bars gut">{pages.map((_, n) => <i key={n} className={n < i ? 'done' : n === i ? 'on' : ''} />)}</div>
      <div className="scroll gut" ref={body}>
        <AnimatePresence mode="wait" custom={dir}>
          <motion.article key={p.id} className="page" custom={dir} variants={v} initial="initial" animate="animate" exit="exit"
            drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25} onDragEnd={(_, info) => { if (info.offset.x < -70) go(1); else if (info.offset.x > 70) go(-1); }}>
            <span className="chip gold" style={{ justifySelf: 'start' }}><I.clock /> {Math.max(1, Math.round((p.secs || 60) / 60))} min de leitura</span>
            <h1 className="display">{p.title}</h1>
            {p.key && <p className="page-key">{p.key}</p>}
            {(p.body || '').split('\n').filter(Boolean).map((t, n) => <p key={n} className="body page-p">{t}</p>)}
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
                <div className="grow"><span className="eyebrow">Caderno do sommelier</span>{p.remember.split('\n').filter(Boolean).map((t, n) => <p key={n}>{t}</p>)}</div>
              </div>
            )}
          </motion.article>
        </AnimatePresence>
        <div style={{ height: 24 }} />
      </div>
      <div className="footbar gut row">
        <button className="btn tonal sm sq" onClick={() => go(-1)} disabled={i === 0} aria-label="Página anterior"><I.back size={22} /></button>
        <button className="btn" onClick={() => go(1)}>{i === pages.length - 1 ? 'Concluir leitura' : 'Próxima página'} <I.arrow size={18} /></button>
      </div>
    </div>
  );
}
