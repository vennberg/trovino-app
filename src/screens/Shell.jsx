import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE, buzz, sfx } from '../ui/kit.jsx';
import Home from './Home.jsx';
import Notebook from './Notebook.jsx';
import Passport from './Passport.jsx';
import Cellar from './Cellar.jsx';
import Profile from './Profile.jsx';

const TABS = [
  { id: 'jornada', label: 'Jornada', icon: I.map, C: Home },
  { id: 'caderno', label: 'Caderno', icon: I.book, C: Notebook },
  { id: 'passaporte', label: 'Passaporte', icon: I.passport, C: Passport },
  { id: 'adega', label: 'Adega', icon: I.cellar, C: Cellar },
  { id: 'perfil', label: 'Perfil', icon: I.user, C: Profile }
];

/* page side-by-side: 8px de deslocamento, blur 3px, 250ms */
const pane = {
  initial: d => ({ opacity: 0, x: d * 8, filter: 'blur(3px)' }),
  animate: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { duration: 0.25, ease: EASE } },
  exit: d => ({ opacity: 0, x: d * -8, filter: 'blur(3px)', transition: { duration: 0.18, ease: EASE } })
};

export default function Shell({ nav, tab }) {
  const s = useGame();
  const idx = Math.max(0, TABS.findIndex(t => t.id === tab));
  const prev = useRef(idx);
  const dir = idx >= prev.current ? 1 : -1;
  prev.current = idx;
  const T = TABS[idx];
  return (
    <>
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div key={T.id} className="screen" custom={dir} variants={pane} initial="initial" animate="animate" exit="exit">
          <T.C nav={nav} />
        </motion.div>
      </AnimatePresence>
      <motion.button className="scanfab" onClick={e => { sfx('tap'); buzz(10); nav.push('scan', {}, { kind: 'iris', event: e }); }} aria-label="Ler um rótulo de vinho" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 16, delay: 0.5 }} whileTap={{ scale: 0.9 }}>
        <span className="scanfab-ring" /><I.camera size={28} fill /><b>Rótulo</b>
      </motion.button>
      <div className="dock-wrap">
        <nav className="dock" role="tablist" aria-label="Seções">
          <span className="dock-pill" style={{ transform: `translateX(${idx * 100}%)` }} />
          {TABS.map(t => (
            <button key={t.id} role="tab" aria-selected={t.id === T.id} onClick={() => { if (t.id !== T.id) { sfx('swish'); buzz(8); nav.setTab(t.id); } }}>
              <t.icon />
              <span>{t.label}</span>
              {t.id === 'caderno' && s.wrong.length > 0 && <i className="dot" />}
              {t.id === 'adega' && s.chests > 0 && <i className="dot" />}
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}
