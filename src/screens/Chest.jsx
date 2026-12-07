import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { RARITY_PT, img, nameOf, wineBySlug, wineryBySlug } from '../game/content.js';
import { actions, useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { BOUNCE, Confetti, EASE, Img, buzz, sfx } from '../ui/kit.jsx';
import Bonbon from '../components/bonbon/Bonbon.jsx';
import { EDITION, wineCard } from '../ui/packs.jsx';
import { Mark } from '../ui/brand.jsx';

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
export function WineCard({ slug, count, onClick, big }) {
  const w = wineBySlug[slug];
  if (!w) return null;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`card white wcard rar-${w.rarity}` + (big ? ' big' : '')} onClick={onClick}>
      <span className="wcard-pic"><Bottle /></span>
      <span className="grow wcard-body">
        <span className="row" style={{ justifyContent: 'space-between' }}><span className="chip rarchip"><I.premium /> {RARITY_PT[w.rarity]}</span>{count > 1 && <span className="label num" style={{ color: 'var(--outline)' }}>×{count}</span>}</span>
        <b className="h2">{w.name}</b>
        <span className="small muted row" style={{ gap: 4 }}><I.pin size={15} /> {wineryBySlug[w.winery]?.name}</span>
        {big && <span className="chips" style={{ marginTop: 6 }}>{w.grapes.slice(0, 2).map(g => <span key={g} className="chip line">{nameOf(g)}</span>)}<span className="chip line">{nameOf(w.region)}</span></span>}
      </span>
    </Tag>
  );
}

export default function Chest({ nav }) {
  const s = useGame();
  const [taps, setTaps] = useState(0);
  const [loot, setLoot] = useState(null);
  const [boom, setBoom] = useState(0);
  const [seen, setSeen] = useState(false);
  const [pack, setPack] = useState(0);
  // the pack is torn: the chest opens now and its wine goes on the card before the burst
  const tear = () => {
    if (loot) return;
    const l = actions.openChest();
    if (!l) return nav.pop();
    sfx('chest');
    buzz([20, 40, 80]);
    setLoot(l);
  };

  const tap = () => {
    if (loot) return;
    const n = taps + 1;
    setTaps(n);
    buzz(15 * n);
    if (n < 3) return sfx('stamp');
    const l = actions.openChest();
    if (!l) return nav.pop();
    sfx('chest');
    setLoot(l);
    setTimeout(() => setBoom(b => b + 1), 250);
  };
  const w = loot && wineBySlug[loot.wine];

  return (
    <div className="screen chest">
      <div className="paper rose" />
      <Confetti fire={boom} />
      <header className="appbar centered">
        <button className="iconbtn" onClick={() => nav.pop()} aria-label="Fechar"><I.close /></button>
        <div className="ttl"><small>Jornada Trovino</small><b>Baú da adega</b></div>
        <span className="chip"><I.chest /> {s.chests}</span>
      </header>

      <div className="scroll gut">
        <AnimatePresence mode="wait">
          {!seen ? (
            <motion.div key={'pack' + pack} className="chest-pack" exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.3 }}>
              <Bonbon items={[wineCard(loot?.wine, Bottle)]} edition={EDITION.chest} kind="Baú da adega" count="1 vinho" logo={<Mark size={96} light />}
                again="Ver detalhes" onTear={tear} onDone={() => { setSeen(true); setBoom(b => b + 1); }} />
            </motion.div>
          ) : !loot ? (
            <motion.div key="closed" className="chest-closed" exit={{ opacity: 0, scale: 1.3, filter: 'blur(10px)' }} transition={{ duration: 0.3 }}>
              <div className="t-reveal" style={{ textAlign: 'center', display: 'grid', gap: 8, justifyItems: 'center' }}>
                <span className="chip wine"><I.premium /> Recompensa de expedição</span>
                <h1 className="display">Toque para <em>abrir</em></h1>
                <p className="body">Dentro há uma carta de vinho para a sua coleção.</p>
              </div>
              <motion.button className="chest-btn" onClick={tap} key={taps} initial={taps ? { rotate: -7, scale: 1 + taps * 0.06 } : { y: -160, opacity: 0 }} animate={taps ? { rotate: [-7, 7, -5, 4, 0], scale: 1 + taps * 0.05 } : { y: 0, opacity: 1 }} transition={taps ? { duration: 0.4 } : { type: 'spring', stiffness: 200, damping: 12 }} aria-label="Abrir o baú">
                <span className="chest-rays" style={{ opacity: 0.2 + taps * 0.3 }} />
                <Img src={img.chest(taps >= 2 ? 'epic' : 'rare')} alt="" />
              </motion.button>
              <div className="chest-pips">{[0, 1, 2].map(n => <i key={n} className={n < taps ? 'on' : ''} />)}</div>
            </motion.div>
          ) : (
            <motion.div key="open" className="chest-open" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
              <div className="card flat chest-head t-reveal">
                <span className="chip wine"><I.premium /> Recompensa de expedição</span>
                <h1 className="h1">Baú aberto!</h1>
                <p className="small muted">{loot.isNew ? 'Uma carta nova foi para a sua adega.' : 'Carta repetida: ela conta em dobro na sua adega.'}</p>
              </div>
              <motion.div initial={{ rotateY: 90, scale: 0.7, y: 40 }} animate={{ rotateY: 0, scale: 1, y: 0 }} transition={{ duration: 0.8, ease: BOUNCE }} style={{ perspective: 900 }}>
                <WineCard slug={loot.wine} big />
              </motion.div>
              {w.summary && <motion.p className="body" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.4, ease: EASE }}>{w.summary}</motion.p>}
              <motion.div className="card flat spoils" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.4, ease: EASE }}>
                <b className="h2">Espólios da conquista</b>
                <div className="card white spoil"><span className="token"><I.bolt size={22} /></span><span className="grow"><b className="label" style={{ color: 'var(--ink)' }}>Bônus do baú</b><span className="small muted" style={{ display: 'block' }}>Prestígio de explorador</span></span><span className="chip gold">+{loot.xp} XP</span></div>
                <div className="card white spoil"><span className="token plain"><I.cards size={22} /></span><span className="grow"><b className="label" style={{ color: 'var(--ink)' }}>Carta {RARITY_PT[loot.rarity].toLowerCase()}</b><span className="small muted" style={{ display: 'block' }}>{Object.keys(s.cards).length} cartas na adega</span></span><I.checkc size={22} style={{ color: 'var(--olive)' }} /></div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        <div style={{ height: 20 }} />
      </div>

      {loot && seen && (
        <motion.div className="footbar gut" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}>
          {s.chests > 0
            ? <button className="btn" onClick={() => { setLoot(null); setTaps(0); setSeen(false); setPack(p => p + 1); sfx('tap'); }}>Abrir o próximo <I.arrow size={18} /></button>
            : <button className="btn" onClick={() => nav.home()}>Guardar na adega e continuar <I.arrow size={18} /></button>}
          <button className="btn tonal" style={{ marginTop: 10 }} onClick={() => nav.home('adega')}><I.cellar /> Ver minha adega</button>
        </motion.div>
      )}
    </div>
  );
}
