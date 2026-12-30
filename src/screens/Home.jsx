import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { SCHOOL, countryBySlug, img } from '../game/content.js';
import { daysBetween, goalOf, levelProgress, nextLesson, streakNow, titleName, today, xpToday } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { Mark } from '../ui/brand.jsx';
import { EASE, Img, sfx } from '../ui/kit.jsx';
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

/* As três portas da Jornada. Cada uma alterna cenas animadas (public/img/cenas, WebP em laço, feitas por scripts/cenas.py);
   o primeiro quadro (-0) serve de espera e de versão sem movimento.
   bg: cor da borda da cena, para o cartão continuar o cenário. x: foco horizontal do corte. */
const SCENES = {
  aprender: [
    { id: 'provar', bg: '#FBD5B7' }, { id: 'cor', bg: '#C4E4CD' }, { id: 'churrasco', bg: '#F5D1B3' },
    { id: 'fermentacao', bg: '#F3C9D0' }, { id: 'estrutura', bg: '#EFC9CF' }
  ],
  adega: [{ id: 'gestor-estoque', bg: '#FAE7C4', x: 50 }, { id: 'gestor-contas', bg: '#F4CDB0', x: 50 }, { id: 'gestor-entrega', bg: '#A8B1E6', x: 50 }, { id: 'gestor-reuniao', bg: '#BDE3D1', x: 50 }],
  rotulo: [{ id: 'rotulo', bg: '#FADAA5', x: 50 }, { id: 'uvas', bg: '#C6E6D7', x: 42 }, { id: 'defeitos', bg: '#D4C9E9', x: 50 }, { id: 'abrir', bg: '#FDEBCA', x: 48 }]
};
const ORDER = Object.keys(SCENES);
const STILL = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const TURN = 5000; // uma porta troca de cena por vez; cada cena fica 3 voltas (15 s)
let turn = Math.floor(Math.random() * 20) * ORDER.length; // segue de onde parou ao voltar para a aba

function useTurn() {
  const [n, setN] = useState(turn);
  useEffect(() => {
    if (STILL) return;
    const t = setInterval(() => { if (!document.hidden) setN(turn += 1); }, TURN);
    return () => clearInterval(t);
  }, []);
  return n;
}

const still = id => `img/cenas/${id}-0.webp`;
const clip = id => (STILL ? still(id) : `img/cenas/${id}.webp`);

function Door({ name, n, className = '', label, onClick, children }) {
  const list = SCENES[name], k = ORDER.indexOf(name);
  const at = Math.floor((n + ORDER.length - 1 - k) / ORDER.length);
  const sc = list[at % list.length], after = list[(at + 1) % list.length];
  // a próxima cena baixa antes da troca
  useEffect(() => { const i = new Image(); i.src = clip(after.id); }, [after.id]);
  return (
    <button className={`hm-door ${className}`} style={{ background: sc.bg }} onClick={onClick} aria-label={label}>
      <AnimatePresence initial={false}>
        <motion.span key={sc.id} className="hm-scene" aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
          <span style={{ '--x': `-${sc.x ?? 41}%`, backgroundImage: `url(${still(sc.id)})` }}><img src={clip(sc.id)} alt="" draggable={false} /></span>
        </motion.span>
      </AnimatePresence>
      {children}
    </button>
  );
}

/* Jornada: três portas ilustradas (aprender, adega, rótulo), sem rolagem. Os números do dia ficam
   em duas pastilhas no topo; o baú só aparece quando há um para abrir. Embaixo, o Caderno
   (tudo que a Escola ensina), com o guia ilustrado do dia a um toque. */
export default function Home({ nav }) {
  const s = useGame();
  const n = useTurn();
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
        <Door name="aprender" n={n} className="big" onClick={play} label={next ? `${s.stats.total ? 'Continuar' : 'Começar'}: ${next.lesson.title}. ${kicker}` : 'Ver a trilha'}>
          <span className="hm-txt"><small>{kicker}</small><b>{next ? next.lesson.title : 'Rever a trilha'}</b></span>
          <span className="hm-play"><I.play size={24} />{next ? (s.stats.total ? 'Continuar' : 'Começar') : 'Abrir'}</span>
        </Door>
        <Door name="adega" n={n} onClick={() => { sfx('tap'); nav.setTab('adega'); }} label="Abrir a Gestão de Adega">
          <span className="hm-txt"><b>Gestão de Adega</b><small>{bottles ? `${bottles} ${bottles === 1 ? 'garrafa' : 'garrafas'}` : 'Guarde seus vinhos'}</small></span>
        </Door>
        <Door name="rotulo" n={n} onClick={open('scan')} label="Ler um rótulo com a câmera">
          <span className="hm-txt"><b>Rótulo</b><small>Descubra um vinho</small></span>
        </Door>
      </motion.div>
      <div className="hm-book" style={{ background: tip.cor }}>
        <button className="hm-book-go" onClick={open('caderno')} aria-label="Abrir o Caderno da Escola: guias, uvas e regiões">
          <Img src={img.guia(tip.id, true)} alt="" />
          <span className="grow"><b>Caderno da Escola</b><small>Hoje: {tip.title}</small></span>
        </button>
        <button className="hm-read" onClick={e => { sfx('tap'); nav.push('guia', { id: tip.id }, { kind: 'iris', event: e }); }} aria-label={`Ler o guia do dia: ${tip.title}`}>Ler</button>
      </div>
      <p className="moderation">Aprecie com moderação</p>
    </div>
  );
}
