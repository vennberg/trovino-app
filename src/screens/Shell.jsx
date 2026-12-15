import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { useGame } from '../game/store.js';
import { statusOf } from '../game/cellar.js';

/* ponto na Adega quando alguma garrafa está na última chamada ou passou do ponto */
const cellarAlert = s => Object.values(s.cellar || {}).some(b => b.qty > 0 && ['last', 'past'].includes(statusOf(b).k));
import { chestsWaiting } from '../game/missions.js';
import { I } from '../ui/icons.jsx';
import { EASE, buzz, sfx } from '../ui/kit.jsx';
import Home from './Home.jsx';
import Trail from './Trail.jsx';
import Cellar from './Cellar.jsx';
import Profile from './Profile.jsx';

const TABS = [
  { id: 'jornada', label: 'Jornada', icon: I.compass, C: Home },
  { id: 'trilha', label: 'Trilha', icon: I.map, C: Trail },
  { id: 'rotulo', label: 'Rótulo', icon: I.camera, scan: true },
  { id: 'adega', label: 'Adega', icon: I.cellar, C: Cellar },
  { id: 'perfil', label: 'Perfil e configurações', icon: I.tune, C: Profile }
];
/** abas da barra de baixo (o resto abre por cima, com botão de voltar) */
export const TAB_IDS = TABS.filter(t => !t.scan).map(t => t.id);
const VIEW = TABS.filter(t => !t.scan);

const pane = {
  initial: d => ({ opacity: 0, x: d * 10, filter: 'blur(3px)' }),
  animate: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { duration: 0.26, ease: EASE } },
  exit: d => ({ opacity: 0, x: d * -10, filter: 'blur(3px)', transition: { duration: 0.16, ease: EASE } })
};

export default function Shell({ nav, tab }) {
  const s = useGame();
  const T = VIEW.find(t => t.id === tab) || VIEW[0];
  const idx = TABS.indexOf(T);
  const prev = useRef(idx);
  const dir = idx >= prev.current ? 1 : -1;
  prev.current = idx;
  return (
    <>
      <div className="paper pz-bg" />
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div key={T.id} className="screen" custom={dir} variants={pane} initial="initial" animate="animate" exit="exit">
          <T.C nav={nav} />
        </motion.div>
      </AnimatePresence>
      <nav className="pz-dock" role="tablist" aria-label="Seções">
        {TABS.map(t => {
          const on = t.id === T.id;
          return (
            <motion.button key={t.id} role={t.scan ? undefined : 'tab'} aria-selected={t.scan ? undefined : on} aria-label={t.label} className={(on ? 'on' : '') + (t.scan ? ' scan' : '')} whileTap={{ scale: 0.88 }}
              onClick={e => {
                if (t.scan) { sfx('tap'); buzz(10); return nav.push('scan', {}, { kind: 'iris', event: e }); }
                if (!on) { sfx('swish'); buzz(8); nav.setTab(t.id); }
              }}>
              {on && <motion.span layoutId="dockpill" className="pz-dock-pill" transition={{ type: 'spring', stiffness: 460, damping: 32 }} />}
              <t.icon size={24} fill={on || t.scan} />
              {t.id === 'adega' && cellarAlert(s) && <i className="dot" />}
              {t.id === 'progresso' && (s.wrong.length > 0 || chestsWaiting(s) > 0) && <i className="dot" />}
            </motion.button>
          );
        })}
      </nav>
    </>
  );
}
