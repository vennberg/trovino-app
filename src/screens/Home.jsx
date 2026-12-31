import { motion } from 'motion/react';
import { useSyncExternalStore } from 'react';
import { SCHOOL, countryBySlug } from '../game/content.js';
import { daysBetween, goalOf, levelProgress, nextLesson, streakNow, titleName, today, xpToday } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { Mark } from '../ui/brand.jsx';
import { EASE, sfx } from '../ui/kit.jsx';
import { Face } from '../avatar/persona.jsx';
import { GUIAS } from '../data/guias.js';
import { chestsWaiting } from '../game/missions.js';
import { BarricaBtn } from './Barrica.jsx';

/* barra de topo das telas internas: voltar (ou marca), título, nível, baú e avatar */
export function TabBar({ nav, kicker, title, from }) {
  const s = useGame();
  const waiting = chestsWaiting(s);
  return (
    <header className="appbar">
      {nav.sub ? <button className="iconbtn back" onClick={() => nav.pop()} aria-label="Voltar"><I.back /></button> : <span className="appmark"><Mark size={34} /></span>}
      <div className="ttl"><small>{kicker}</small><b>{title}</b></div>
      <BarricaBtn nav={nav} from={from} />
      <button className="iconbtn" onClick={e => { sfx('tap'); nav.push('missoes', {}, { kind: 'iris', event: e }); }} aria-label={waiting ? `${waiting} baús para abrir` : 'Missões e baús'}>
        <I.chest size={22} />
        {waiting > 0 && <i className="ping" />}
      </button>
      <button className="avatar" onClick={() => nav.home('perfil')} aria-label="Abrir perfil"><Face who={s.profile} xp={s.xp} /></button>
    </header>
  );
}

/* saudação das abas principais */
export function Greeting({ nav, line }) {
  const s = useGame();
  const waiting = chestsWaiting(s);
  const lv = levelProgress(s.xp).level;
  return (
    <header className="pz-hello">
      {nav.sub
        ? <button className="pz-round" onClick={() => nav.pop()} aria-label="Voltar"><I.back size={22} /></button>
        : <button className="pz-face" onClick={() => nav.home('perfil')} aria-label="Abrir perfil"><Face who={s.profile} xp={s.xp} /></button>}
      <div className="grow" style={{ minWidth: 0 }}>
        <b className="ell">Olá, {s.profile.name || 'viajante'}</b>
        <span><I.sparkle size={14} fill /> {line || `Nível ${lv} · ${titleName(s.xp, s.profile.g)}`}</span>
      </div>
      <BarricaBtn nav={nav} />
      <button className="pz-round" onClick={e => { sfx('tap'); nav.push('missoes', {}, { kind: 'iris', event: e }); }} aria-label={waiting ? `${waiting} baús para abrir` : 'Missões e baús'}>
        <I.chest size={22} />{waiting > 0 && <i className="pz-dot" />}
      </button>
    </header>
  );
}

/* As ilustrações da Jornada são paradas (public/img/cenas, feitas por scripts/cenas.py) e vêm em 5 jogos:
   a cada entrada no app aparece o jogo seguinte, e ele não muda enquanto a tela está aberta.
   Cada jogo combina as cores dos quatro cartões; bg é a cor do fundo da cena, para o cartão continuar o cenário. */
const SETS = [
  { aprender: '#FFCFA4', adega: '#BCE4D1', rotulo: '#D8CDFF', caderno: '#FEE1A6' },
  { aprender: '#BAE6CB', adega: '#F9D79A', rotulo: '#FBC6C9', caderno: '#C6EAFF' },
  { aprender: '#FBCBD3', adega: '#B4E0FC', rotulo: '#F5DAA4', caderno: '#BDECD1' },
  { aprender: '#DBCCFF', adega: '#FFC8A1', rotulo: '#BEE4CD', caderno: '#FECAD1' },
  { aprender: '#F6D697', adega: '#DAC1FA', rotulo: '#B8DEFD', caderno: '#FFDAB2' }
];
const VISIT = 'trovino.cenas';
let visit = 0;
const watchers = new Set();
function nextVisit() {
  try { visit = ((Number(localStorage.getItem(VISIT)) || 0) + 1) % SETS.length; localStorage.setItem(VISIT, visit); } catch { visit = (visit + 1) % SETS.length; }
  watchers.forEach(f => f());
}
nextVisit(); // abriu o app
// saiu do app: já deixa o próximo jogo pronto, para a volta não mostrar a troca
document.addEventListener('visibilitychange', () => { if (document.hidden) nextVisit(); });
const useVisit = () => useSyncExternalStore(f => { watchers.add(f); return () => watchers.delete(f); }, () => visit);
const scene = (name, k) => `img/cenas/${name}-${k + 1}.webp`;

function Door({ name, k, className = '', label, onClick, children }) {
  return (
    <button className={`hm-door ${className}`} style={{ background: SETS[k][name] }} onClick={onClick} aria-label={label}>
      <span className="hm-scene" aria-hidden="true"><img src={scene(name, k)} alt="" draggable={false} /></span>
      {children}
    </button>
  );
}

/* Jornada: três portas ilustradas (aprender, adega, rótulo), sem rolagem. Os números do dia ficam
   em duas pastilhas no topo; o baú só aparece quando há um para abrir. Embaixo, o Caderno
   (tudo que a Escola ensina), com o guia ilustrado do dia a um toque. */
export default function Home({ nav }) {
  const s = useGame();
  const k = useVisit();
  const next = nextLesson(s);
  const streak = streakNow(s), waiting = chestsWaiting(s);
  const goal = goalOf(s), got = xpToday(s), pct = Math.min(1, got / goal.xp);
  const bottles = Object.values(s.cellar || {}).reduce((sum, b) => sum + (b.qty || 0), 0);
  const tip = GUIAS[daysBetween('2026-01-01', today()) % GUIAS.length]; // um guia por dia, em rodízio
  const play = () => { if (!next) return nav.setTab('trilha'); sfx('tap'); nav.push('lesson', { lessonId: next.lesson.id }, { kind: 'pour' }); };
  const open = to => e => { sfx('tap'); nav.push(to, {}, { kind: 'iris', event: e }); };
  const kicker = next ? `${next.unit.country === SCHOOL ? 'Escola do Vinho' : countryBySlug[next.unit.country].name} · lição ${next.index + 1} de ${next.unit.lessons.length}` : 'Você terminou todas as lições';

  return (
    <div className="hm-page">
      <header className="hm-top">
        <button className="pz-face" onClick={() => nav.home('perfil')} aria-label="Abrir perfil"><Face who={s.profile} xp={s.xp} /></button>
        <BarricaBtn nav={nav} />
        <span className="grow" />
        {waiting > 0 && <button className="hm-chip chest" onClick={open('missoes')} aria-label={`${waiting} ${waiting === 1 ? 'baú' : 'baús'} para abrir`}><I.chest size={21} />{waiting}</button>}
        <button className="hm-chip" onClick={open('progresso')} aria-label={`Taça cheia: ${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'}. Ver progresso`}><I.wine size={21} fill={streak > 0} />{streak}</button>
        <button className="hm-chip" onClick={open('progresso')} aria-label={`Meta de hoje: ${got} de ${goal.xp} XP. Ver progresso`}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="8.5" /><circle className="v" cx="11" cy="11" r="8.5" pathLength="1" strokeDasharray={`${pct} 1`} style={pct ? null : { opacity: 0 }} /></svg>
          {pct >= 1 ? 'Feita' : `${got}/${goal.xp}`}
        </button>
      </header>
      <motion.div className="hm-doors" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
        <Door name="aprender" k={k} className="big" onClick={play} label={next ? `${s.stats.total ? 'Continuar' : 'Começar'}: ${next.lesson.title}. ${kicker}` : 'Ver a trilha'}>
          <span className="hm-txt"><small>{kicker}</small><b>{next ? next.lesson.title : 'Rever a trilha'}</b></span>
          <span className="hm-play"><I.play size={24} />{next ? (s.stats.total ? 'Continuar' : 'Começar') : 'Abrir'}</span>
        </Door>
        <Door name="adega" k={k} className="duo" onClick={() => { sfx('tap'); nav.setTab('adega'); }} label="Abrir a Gestão de Adega">
          <span className="hm-txt"><b>Gestão de Adega</b><small>{bottles ? `${bottles} ${bottles === 1 ? 'garrafa' : 'garrafas'}` : 'Guarde seus vinhos'}</small></span>
        </Door>
        <Door name="rotulo" k={k} onClick={open('scan')} label="Ler um rótulo com a câmera">
          <span className="hm-txt"><b>Rótulo</b><small>Descubra um vinho</small></span>
        </Door>
      </motion.div>
      <div className="hm-book" style={{ background: SETS[k].caderno }}>
        <button className="hm-book-go" onClick={open('caderno')} aria-label="Abrir o Caderno da Escola: guias, uvas e regiões">
          <img src={scene('caderno', k)} alt="" draggable={false} />
          <span className="grow"><b>Caderno da Escola</b><small>Hoje: {tip.title}</small></span>
        </button>
        <button className="hm-read" onClick={e => { sfx('tap'); nav.push('guia', { id: tip.id }, { kind: 'iris', event: e }); }} aria-label={`Ler o guia do dia: ${tip.title}`}>Ler</button>
      </div>
      <p className="moderation">Aprecie com moderação</p>
    </div>
  );
}
