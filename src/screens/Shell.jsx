import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { useGame } from '../game/store.js';
import { chestsWaiting } from '../game/missions.js';
import { statusOf } from '../game/cellar.js';

/* ponto na Adega quando alguma garrafa está na última chamada ou passou do ponto */
const cellarAlert = s => Object.values(s.cellar || {}).some(b => b.qty > 0 && ['last', 'past'].includes(statusOf(b).k));
import { I } from '../ui/icons.jsx';
import { EASE, buzz, sfx } from '../ui/kit.jsx';
import Home from './Home.jsx';
import Trail from './Trail.jsx';
import Cellar from './Cellar.jsx';
import Profile from './Profile.jsx';
import RubberDock from '../components/RubberDock.jsx';

const TABS = [
  { id: 'jornada', label: 'Jornada', icon: I.home, C: Home },
  { id: 'trilha', label: 'Trilha', icon: I.map, C: Trail },
  { id: 'rotulo', label: 'Rótulo', icon: I.camera, scan: true },
  { id: 'adega', label: 'Gestão de Adega', icon: I.cellar, C: Cellar },
  { id: 'perfil', label: 'Perfil e configurações', icon: I.tune, C: Profile }
];
/** abas da barra de baixo (o resto abre por cima, com botão de voltar) */
export const TAB_IDS = TABS.filter(t => !t.scan).map(t => t.id);
// cartão que abre ao tocar de novo na aba ativa (Adega e Perfil já são abas; aqui ficam as outras áreas)
const SHORTCUTS = [
  { id: 'caderno', to: 'caderno', label: 'Caderno', icon: I.book, color: '#F7A8B8', note: s => (s.wrong.length ? `${s.wrong.length} para revisar` : 'Suas lições') },
  { id: 'passaporte', to: 'passaporte', label: 'Passaporte', icon: I.passport, color: '#FFD36E', note: () => 'Vistos e carimbos' },
  { id: 'missoes', to: 'missoes', label: 'Missões', icon: I.chest, color: '#A9A3F2', note: s => (chestsWaiting(s) > 0 ? `${chestsWaiting(s)} baú(s) esperando` : 'Baús e desafios') },
  { id: 'ranking', to: 'ranking', label: 'Ranking', icon: I.medal, color: '#8FD3C1', note: () => 'Sua liga' }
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
        badge={{ adega: cellarAlert(s), jornada: s.wrong.length > 0 || chestsWaiting(s) > 0 }}
        shortcuts={SHORTCUTS.map(x => ({ ...x, note: x.note?.(s) }))}
        onSelect={id => nav.setTab(id)}
        onScan={e => { sfx('tap'); buzz(10); nav.push('scan', {}, { kind: 'iris', event: e }); }}
        onShortcut={(x, e) => { sfx('tap'); nav.push(x.to, {}, { kind: 'iris', event: e }); }} />
    </>
  );
}
