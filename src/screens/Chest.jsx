import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { RARITY_PT, nameOf, wineBySlug, wineryBySlug } from '../game/content.js';
import { nextChest } from '../game/missions.js';
import { actions, getState, useGame } from '../game/store.js';
import { src as mascotSrc } from '../mascots/cast.js';
import { ESPECIAIS, certo, padraoDe, valida } from '../avatar/catalogo.js';
import { usePersona } from '../avatar/persona.jsx';
import Crate, { CRATE } from '../ui/Crate.jsx';
import { I } from '../ui/icons.jsx';
import { BOUNCE, Confetti, EASE, buzz, sfx } from '../ui/kit.jsx';
import PHOTOS from '../data/wine-photos.json';

export const Bottle = ({ className }) => (
  <svg className={className} viewBox="0 0 60 150" aria-hidden="true">
    <path d="M24 4h12v30c0 8 10 12 10 26v78a8 8 0 01-8 8H22a8 8 0 01-8-8V60c0-14 10-18 10-26z" fill="#2a1118" />
    <rect x="24" y="4" width="12" height="14" fill="var(--rc, #845400)" />
    <rect x="17" y="76" width="26" height="44" rx="2" fill="#fdf9f0" />
    <path d="M22 88h16M22 95h16M25 102h10M27 111h6" stroke="#5b132b" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M19 62c2-8 6-12 6-22" stroke="rgba(255,255,255,.3)" strokeWidth="2" fill="none" strokeLinecap="round" />
  </svg>
);

/* carta de vinho em formato de ficha: usada no baú e na Adega */
// cartas com foto de verdade da garrafa (recortada por scripts/cut-wine-photos.mjs)
const HAS_PHOTO = new Set(PHOTOS);

export function WineCard({ slug, count, onClick, big }) {
  const w = wineBySlug[slug];
  if (!w) return null;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`card white wcard rar-${w.rarity}` + (big ? ' big' : '')} onClick={onClick}>
      <span className={'wcard-pic' + (HAS_PHOTO.has(slug) ? ' photo' : '')}>{HAS_PHOTO.has(slug) ? <img src={`img/wines/${slug}.webp`} alt="" draggable={false} /> : <Bottle />}</span>
      <span className="grow wcard-body">
        <span className="row" style={{ justifyContent: 'space-between' }}><span className="chip rarchip"><I.premium /> {RARITY_PT[w.rarity]}</span>{count > 1 && <span className="label num" style={{ color: 'var(--outline)' }}>×{count}</span>}</span>
        <b className="h2">{w.name}</b>
        <span className="small muted row" style={{ gap: 4 }}><I.pin size={15} /> {wineryBySlug[w.winery]?.name}</span>
        {big && <span className="chips" style={{ marginTop: 6 }}>{w.grapes.slice(0, 2).map(g => <span key={g} className="chip line">{nameOf(g)}</span>)}<span className="chip line">{nameOf(w.region)}</span></span>}
      </span>
    </Tag>
  );
}

const Spark = ({ x, y, s = 1, d = 0 }) => (
  <svg className="spark" viewBox="0 0 20 20" style={{ left: x, top: y, width: 22 * s, animationDelay: `${d}s` }} aria-hidden="true">
    <path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z" fill="#fff" />
  </svg>
);
const SPARKS = [['18%', '30%', 1, 0], ['78%', '26%', 0.7, 0.6], ['84%', '52%', 1.2, 1.1], ['12%', '58%', 0.6, 0.3], ['70%', '68%', 0.9, 1.5], ['30%', '72%', 0.5, 0.9]];
const HOST = { common: 'rolha', rare: 'uva', epic: 'taca', legendary: 'barril' };

/* peça do guarda-roupa que veio no baú, já vestida no avatar da pessoa */
function Ganhou({ peca, profile, onProvar }) {
  const [quem] = useState(() => ({ g: profile.g, avatar: certo({ ...(valida(profile.avatar) || padraoDe(profile.g)), [peca.k]: peca.v }) }));
  const src = usePersona(quem, 1, 'rosto');
  const o = ESPECIAIS.find(x => x.v === peca.v);
  return (
    <motion.div className="av-ganhou" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, duration: 0.45, ease: EASE }}>
      <img className="rosto" src={src} alt="" />
      <span className="grow"><b>Chapéu novo!</b><small>{o.l}, para o seu avatar</small></span>
      <button className="btn" onClick={onProvar}>Vestir</button>
    </motion.div>
  );
}

/* Abrir baú em tela cheia: raridade no topo, toque para abrir, tampa abre e a carta sai.
   params.src: { kind: 'quest'|'month'|'stash', id?, tier?, title? }; sem src, abre o próximo da fila. */
export default function Chest({ nav, src: given }) {
  const s = useGame();
  const [src] = useState(() => given || nextChest(getState()));
  const [loot, setLoot] = useState(() => (src ? actions.peekChest(src) : null));
  const [stage, setStage] = useState('closed'); // closed | armed | open | loot
  const [boom, setBoom] = useState(0);
  const [won, setWon] = useState(null);
  if (!src || !loot) return <div className="screen center gut"><p className="body">Nenhum baú para abrir agora.</p><button className="btn ghost" onClick={() => nav.pop()}>Voltar</button></div>;
  // baú de missão tem a cor do nível da missão; o guardado mostra a raridade sorteada
  const r = src.tier || loot.rarity;
  const c = CRATE[r];

  const tap = () => {
    if (stage === 'closed') { setStage('armed'); sfx('stamp'); buzz(20); return; }
    if (stage !== 'armed') return;
    const l = actions.openChest(loot, src);
    if (!l) return nav.pop();
    setWon(l);
    setStage('open');
    sfx('chest');
    buzz([20, 40, 90]);
    setTimeout(() => setBoom(b => b + 1), 200);
    setTimeout(() => setStage('loot'), 1100);
  };
  const more = nextChest(getState());
  const next = () => {
    sfx('tap');
    if (more) return nav.replace('chest', { src: more }, { kind: 'fade' });
    nav.pop();
  };
  const w = won && wineBySlug[won.wine];

  return (
    <div className={'screen chest2 r-' + r} style={{ '--cbg': c.bg }}>
      <Confetti fire={boom} />
      <header className="appbar centered">
        <button className="iconbtn" onClick={() => nav.pop()} aria-label="Fechar"><I.close /></button>
        <div className="ttl"><small>{src.kind === 'quest' ? 'Baú da missão' : src.kind === 'month' ? 'Missão do mês' : 'Baú guardado'}</small><b>{src.title || 'Baú da adega'}</b></div>
        <span style={{ width: 44 }} />
      </header>

      <AnimatePresence mode="wait">
        {stage !== 'loot' ? (
          <motion.button key="crate" className="c2-stage" onClick={tap} exit={{ opacity: 0, y: -30, transition: { duration: 0.25 } }} aria-label="Abrir o baú">
            {SPARKS.map(([x, y, k, d], i) => <Spark key={i} x={x} y={y} s={k} d={d} />)}
            <motion.b className="c2-rar" initial={{ opacity: 0, y: -16, scale: 0.8 }} animate={stage === 'open' ? { opacity: 0, y: -20, scale: 0.9 } : { opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.15 }}>{c.name}</motion.b>
            <motion.div className="c2-crate" initial={{ y: -220, opacity: 0 }} animate={stage === 'armed' ? { y: 0, opacity: 1, rotate: [0, -6, 6, -4, 4, 0], scale: 1.06 } : { y: 0, opacity: 1, scale: stage === 'open' ? 1.1 : 1 }}
              transition={stage === 'armed' ? { duration: 0.5 } : { type: 'spring', stiffness: 220, damping: 13 }}>
              {stage === 'open' && <span className="c2-rays" />}
              <Crate rarity={r} open={stage === 'open'} glow size={260} />
              {stage === 'open' && (
                <motion.span className="c2-pop" initial={{ y: 40, scale: 0.4, opacity: 0 }} animate={{ y: -120, scale: 1, opacity: 1 }} transition={{ delay: 0.15, duration: 0.7, ease: BOUNCE }}>
                  <Bottle />
                </motion.span>
              )}
            </motion.div>
            <motion.span key={stage} className="c2-hint" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
              {stage === 'closed' ? 'Toque pra abrir!' : stage === 'armed' ? 'Toque de novo pra abrir!' : 'Abrindo…'}
            </motion.span>
          </motion.button>
        ) : (
          <motion.div key="loot" className="c2-loot gut" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
            <motion.img className="c2-host" src={mascotSrc(HOST[r], 'jump')} alt="" initial={{ y: 60, opacity: 0, rotate: -8 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }} />
            <motion.b className="c2-xp num" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15, type: 'spring', stiffness: 380, damping: 12 }}>+{won.xp} XP</motion.b>
            <h1 className="h1" style={{ textAlign: 'center' }}>{won.rarity !== r && src.tier ? `Sorte! Carta ${{ common: 'comum', rare: 'rara', epic: 'épica', legendary: 'lendária' }[won.rarity]}` : won.isNew ? 'Carta nova na adega!' : 'Carta repetida: vale em dobro!'}</h1>
            <motion.div initial={{ rotateY: 90, scale: 0.7, y: 40 }} animate={{ rotateY: 0, scale: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.8, ease: BOUNCE }} style={{ perspective: 900, width: '100%' }}>
              <WineCard slug={won.wine} big />
            </motion.div>
            {won.peca && <Ganhou peca={won.peca} profile={s.profile} onProvar={e => { sfx('tap'); nav.replace('avatar', { provar: won.peca }, { kind: 'iris', event: e }); }} />}
            {w?.summary && !won.peca && <motion.p className="body c2-sum" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.4, ease: EASE }}>{w.summary}</motion.p>}
            <small className="c2-count">{Object.keys(s.cards).length} {Object.keys(s.cards).length === 1 ? 'carta' : 'cartas'} na sua adega · {RARITY_PT[won.rarity]}</small>
          </motion.div>
        )}
      </AnimatePresence>

      {stage === 'loot' && (
        <motion.div className="footbar gut" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          <button className="btn" onClick={next}>{more ? <>Abrir o próximo baú <I.chest size={18} /></> : <>Continuar <I.arrow size={18} /></>}</button>
          <button className="btn tonal" style={{ marginTop: 10 }} onClick={() => nav.home('adega')}><I.cellar /> Ver minha adega</button>
        </motion.div>
      )}
    </div>
  );
}
