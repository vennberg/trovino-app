import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { FLAG, countryBySlug, game, img, unitsOf } from '../game/content.js';
import { goalOf, lessonDone, levelProgress, nextLesson, streakNow, titleName, titleOf, xpToday } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { Mark } from '../ui/brand.jsx';
import { EASE, Img, buzz, sfx } from '../ui/kit.jsx';
import { chestsWaiting, leftText, rollQuests } from '../game/missions.js';
import Crate from '../ui/Crate.jsx';
import Mascot, { warmMascots } from '../mascots/Mascot.jsx';
import { CAST, IDS, lineFor, pick } from '../mascots/cast.js';

export const faceOf = s => { const t = titleOf(s.xp); return img.face(t.stage === 6 ? s.profile.gala || s.profile.g : s.profile.g, t.stage); };

/* barra de topo das telas internas: voltar (ou marca), título, nível, baú e avatar */
export function TabBar({ nav, kicker, title }) {
  const s = useGame();
  const waiting = chestsWaiting(s);
  return (
    <header className="appbar">
      {nav.sub ? <button className="iconbtn back" onClick={() => nav.pop()} aria-label="Voltar"><I.back /></button> : <span className="appmark"><Mark size={34} /></span>}
      <div className="ttl"><small>{kicker}</small><b>{title}</b></div>
      <button className="iconbtn" onClick={e => { sfx('tap'); nav.push('missoes', {}, { kind: 'iris', event: e }); }} aria-label={waiting ? `${waiting} baús para abrir` : 'Missões e baús'}>
        <I.chest size={22} />
        {waiting > 0 && <i className="ping" />}
      </button>
      <button className="avatar" onClick={() => nav.home('perfil')} aria-label="Abrir perfil"><Img src={faceOf(s)} alt="" /></button>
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
        : <button className="pz-face" onClick={() => nav.home('perfil')} aria-label="Abrir perfil"><Img src={faceOf(s)} alt="" /></button>}
      <div className="grow" style={{ minWidth: 0 }}>
        <b className="ell">Olá, {s.profile.name || 'viajante'}</b>
        <span><I.sparkle size={14} fill /> {line || `Nível ${lv} · ${titleName(s.xp, s.profile.g)}`}</span>
      </div>
      <button className="pz-round" onClick={e => { sfx('tap'); nav.push('missoes', {}, { kind: 'iris', event: e }); }} aria-label={waiting ? `${waiting} baús para abrir` : 'Missões e baús'}>
        <I.chest size={22} />{waiting > 0 && <i className="pz-dot" />}
      </button>
    </header>
  );
}

const rise = i => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, delay: 0.05 + i * 0.06, ease: EASE } });

/* Sugestão do dia: um mascote fala UMA coisa por vez, a mais importante agora.
   Ordem: baú pronto, missão em andamento, erros para revisar, tudo feito. */
const nudgeOf = s => {
  const { q } = rollQuests(s);
  const waiting = chestsWaiting(s);
  const quest = q.list.find(x => (q.prog[x.id] || 0) < x.goal);
  if (waiting) return { to: 'missoes', kicker: 'Baú pronto', title: waiting === 1 ? 'Você tem 1 baú para abrir' : `Você tem ${waiting} baús para abrir`, crate: 'epic', open: true, mood: 'happy' };
  if (quest) { const v = q.prog[quest.id] || 0; return { to: 'missoes', kicker: 'Missão do dia', title: quest.title, sub: `${leftText(quest, v)} pro baú`, pct: Math.min(1, v / quest.goal), crate: quest.tier }; }
  if (s.wrong.length) return { to: 'caderno', kicker: 'Revisão', title: s.wrong.length === 1 ? '1 pergunta para revisar' : `${s.wrong.length} perguntas para revisar`, sub: 'Está no seu caderno' };
  return { to: 'missoes', kicker: 'Missões do dia', title: 'Tudo feito por hoje!', sub: 'Amanhã tem mais', mood: 'happy' };
};

function Nudge({ nav }) {
  const s = useGame();
  const n = nudgeOf(s);
  const [id] = useState(() => pick(IDS));
  const [act, setAct] = useState(null); // toque no mascote: { mood, line }
  const [beat, setBeat] = useState(0);
  const timer = useRef(0);
  useEffect(() => { warmMascots(); return () => clearTimeout(timer.current); }, []);
  const poke = () => {
    sfx('pop'); buzz(8);
    setAct({ mood: 'happy', line: lineFor('poke', id) }); setBeat(b => b + 1);
    clearTimeout(timer.current); timer.current = setTimeout(() => setAct(null), 3400);
  };
  return (
    <motion.div className="hm-nudge" {...rise(2)}>
      <Mascot id={id} mood={act?.mood || n.mood || 'idle'} beat={beat} size={76} onClick={poke} />
      <button className="hm-say" onClick={e => { sfx('tap'); nav.push(n.to, {}, { kind: 'iris', event: e }); }}>
        {act ? <span className="grow"><small>{CAST[id].name}</small><span className="hm-line">{act.line}</span></span> : (
          <span className="grow">
            <small>{n.kicker}</small>
            <b>{n.title}</b>
            {n.pct != null && <span className="hm-bar"><i style={{ width: `${n.pct * 100}%` }} /></span>}
            {n.sub && <span className="hm-sub">{n.sub}</span>}
          </span>
        )}
        {n.crate && !act ? <Crate rarity={n.crate} size={50} open={n.open} /> : <I.chevron size={22} />}
      </button>
    </motion.div>
  );
}

/* Jornada: uma tela sem rolagem com uma ação principal (a próxima lição), o dia de hoje em uma
   linha e uma sugestão. Números detalhados ficam no Progresso; o scanner, na câmera da barra. */
export default function Home({ nav }) {
  const s = useGame();
  const next = nextLesson(s);
  const unit = next?.unit || game.units[game.units.length - 1];
  const co = countryBySlug[unit.country], us = unitsOf(unit.country), ui = us.indexOf(unit);
  const streak = streakNow(s);
  const goal = goalOf(s), got = xpToday(s), goalPct = Math.min(1, got / goal.xp);
  const title = titleOf(s.xp);
  const play = () => { if (!next) return nav.setTab('trilha'); sfx('tap'); nav.push('lesson', { lessonId: next.lesson.id }, { kind: 'pour' }); };

  return (
    <div className="scroll pad-dock pz-page hm-page">
      <header className="pz-hello">
        <button className="pz-face" onClick={() => nav.home('perfil')} aria-label="Abrir perfil"><Img src={faceOf(s)} alt="" /></button>
        <div className="grow" style={{ minWidth: 0 }}>
          <b className="ell">Olá, {s.profile.name || 'viajante'}</b>
          <span>Nível {levelProgress(s.xp).level} · {titleName(s.xp, s.profile.g)}</span>
        </div>
      </header>

      <motion.button className="hm-today" onClick={e => { sfx('tap'); nav.push('progresso', {}, { kind: 'iris', event: e }); }} {...rise(0)}
        aria-label={`Taça cheia: ${streak} ${streak === 1 ? 'dia' : 'dias'}. Meta de hoje: ${got} de ${goal.xp} XP. Ver progresso`}>
        <span className="hm-streak"><I.wine size={22} fill={streak > 0} /><b className="num">{streak}</b><small>{streak === 1 ? 'dia' : 'dias'}</small></span>
        <span className="hm-goal">
          <span><small>{goalPct >= 1 ? 'Meta de hoje batida!' : 'Meta de hoje'}</small><b className="num">{got}/{goal.xp} XP</b></span>
          <span className="hm-bar"><i style={{ width: `${goalPct * 100}%` }} /></span>
        </span>
        <I.chevron size={20} />
      </motion.button>

      <motion.section className="hm-hero" {...rise(1)}>
        <div className="hm-stage">
          <span className="pz-hero-art" aria-hidden="true"><i /><i /></span>
          <Img className="hm-char" src={img.char(title.stage === 6 ? s.profile.gala || s.profile.g : s.profile.g, title.stage)} alt="" />
          <div className="hm-txt">
            <small>{FLAG[unit.country]} {co.name}</small>
            <h1>{next ? next.lesson.title : 'Tudo concluído!'}</h1>
            <p>Unidade {ui + 1} · {unit.title}</p>
          </div>
        </div>
        <div className="hm-foot">
          {next && (
            <div className="hm-steps">
              <span className="hm-dots" aria-hidden="true">{unit.lessons.map(l => <i key={l.id} className={lessonDone(s, l.id) ? 'done' : l.id === next.lesson.id ? 'now' : ''} />)}</span>
              <small>Lição {next.index + 1} de {unit.lessons.length}</small>
            </div>
          )}
          <div className="hm-cta">
            <button className="hm-play" onClick={play}>{next ? <><I.play size={24} /> {s.stats.total ? 'Continuar' : 'Começar'}</> : 'Rever a trilha'}</button>
            {next && <button className="hm-trail" onClick={() => { sfx('tap'); nav.setTab('trilha'); }} aria-label="Ver trilha"><I.route size={20} /> Trilha</button>}
          </div>
        </div>
      </motion.section>

      <Nudge nav={nav} />
      <p className="moderation">Aprecie com moderação</p>
    </div>
  );
}
