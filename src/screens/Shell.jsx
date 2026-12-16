import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE, buzz, sfx } from '../ui/kit.jsx';
import Home from './Home.jsx';
import Progress from './Progress.jsx';
import Ranking from './Ranking.jsx';
import Trail from './Trail.jsx';
import RubberDock from '../components/RubberDock.jsx';

const TABS = [
  { id: 'jornada', label: 'Jornada', icon: I.compass, C: Home },
  { id: 'progresso', label: 'Progresso', icon: I.layers, C: Progress },
  { id: 'rotulo', label: 'Rótulo', icon: I.camera, scan: true },
  { id: 'ranking', label: 'Ranking', icon: I.medal, C: Ranking },
  { id: 'trilha', label: 'Trilha', icon: I.map, C: Trail }
];
// cartão que abre ao tocar de novo na aba ativa (cores das áreas do Progresso)
const SHORTCUTS = [
  { id: 'caderno', to: 'caderno', label: 'Caderno', icon: I.book, color: '#F7A8B8', note: s => (s.wrong.length ? `${s.wrong.length} para revisar` : 'Suas lições') },
  { id: 'passaporte', to: 'passaporte', label: 'Passaporte', icon: I.passport, color: '#FFD36E', note: () => 'Vistos e carimbos' },
  { id: 'adega', to: 'adega', label: 'Adega', icon: I.cellar, color: '#A9A3F2', note: () => 'Vinhos e selos' },
  { id: 'perfil', to: 'perfil', label: 'Perfil', icon: I.user, color: '#8FD3C1', note: () => 'Conta e países' }
];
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
      <RubberDock tabs={TABS} active={T.id}
        badge={{ progresso: s.wrong.length > 0 || s.chests > 0 }}
        shortcuts={SHORTCUTS.map(x => ({ ...x, note: x.note?.(s) }))}
        onSelect={id => nav.setTab(id)}
        onScan={e => { sfx('tap'); buzz(10); nav.push('scan', {}, { kind: 'iris', event: e }); }}
        onShortcut={(x, e) => { sfx('tap'); nav.push(x.to, {}, { kind: 'iris', event: e }); }} />
    </>
  );
}
