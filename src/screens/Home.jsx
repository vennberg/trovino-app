import { motion } from 'motion/react';
import { FLAG, countryBySlug, game, img, trackOf, unitsOf } from '../game/content.js';
import { bottleOf, goalOf, lessonDone, lessonUnlocked, levelProgress, nextLesson, streakNow, titleName, titleOf, today, totals, unitProgress, xpToday } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { Mark } from '../ui/brand.jsx';
import { EASE, Img, sfx } from '../ui/kit.jsx';
import { chestsWaiting, fmtProg, leftText, rollQuests } from '../game/missions.js';
import Crate from '../ui/Crate.jsx';

export const faceOf = s => { const t = titleOf(s.xp); return img.face(t.stage === 6 ? s.profile.gala || s.profile.g : s.profile.g, t.stage); };
const fmt = n => n.toLocaleString('pt-BR');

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

export default function Home({ nav }) {
  const s = useGame();
  const next = nextLesson(s);
  const unit = next?.unit || game.units[game.units.length - 1];
  const co = countryBySlug[unit.country], us = unitsOf(unit.country), ui = us.indexOf(unit);
  const tot = totals(s);
  const streak = streakNow(s), bottle = bottleOf(streak);
  const dailyDone = s.daily === today();
  const { q } = rollQuests(s);
  const waiting = chestsWaiting(s);
  const quest = q.list.find(x => (q.prog[x.id] || 0) < x.goal);
  const goal = goalOf(s), got = xpToday(s), goalPct = Math.min(1, got / goal.xp);
  const play = () => { if (!next) return nav.setTab('trilha'); sfx('tap'); nav.push('lesson', { lessonId: next.lesson.id }, { kind: 'pour' }); };

  return (
    <>
      <div className="scroll pad-dock pz-page">
        <Greeting nav={nav} />

        <motion.button className="pz-hero" onClick={play} {...rise(0)}>
          <span className="pz-hero-art" aria-hidden="true"><i /><i /></span>
          <Img className="pz-hero-char" src={img.char(titleOf(s.xp).stage === 6 ? s.profile.gala || s.profile.g : s.profile.g, titleOf(s.xp).stage)} alt="" />
          <span className="pz-hero-txt">
            <small>{FLAG[unit.country]} {co.name}</small>
            <b>{next ? next.lesson.title : 'Tudo concluído!'}</b>
            <span>Unidade {ui + 1} · {unit.title}</span>
          </span>
          <span className="pz-hero-go"><span className="pz-go"><I.arrow size={24} /></span><em>{next ? (s.stats.total ? `Continuar lição ${next.index + 1}` : 'Começar agora') : 'Ver trilha'}</em></span>
        </motion.button>


        <motion.div className="pz-card line tr-strip" {...rise(1)}>
          <div className="pz-row">
            <span className="tr-title"><small>{FLAG[unit.country]} Sua trilha · Unidade {ui + 1} de {us.length}</small><b className="ell">{unit.title}</b></span>
            <button className="tr-map" onClick={() => { sfx('tap'); nav.setTab('trilha'); }}><I.route size={18} /> Ver trilha</button>
          </div>
          <div className="tr-path" role="list">
            {unit.lessons.map((l, k) => {
              const done = lessonDone(s, l.id), open = lessonUnlocked(s, unit, k), now = next && next.lesson.id === l.id;
              const exam = l.kind === 'checkpoint';
              return (
                <span key={l.id} role="listitem" className={'tr-node' + (done ? ' done' : now ? ' now' : open ? ' open' : ' lock') + (exam ? ' exam' : '')} style={{ '--y': `${[0, -10, 4, -6, 8][k % 5]}px` }}>
                  {now && <motion.em className="tr-go" initial={{ y: 4, opacity: 0 }} animate={{ y: [0, -4, 0], opacity: 1 }} transition={{ y: { repeat: Infinity, duration: 1.6 }, opacity: { duration: 0.3 } }}>{s.stats.total ? 'Continuar' : 'Começar'}</motion.em>}
                  <button onClick={() => { if (now || done) { sfx('tap'); nav.push('lesson', { lessonId: l.id }, { kind: 'pour' }); } else nav.push('unit', { code: unit.code }, { kind: 'push' }); }} aria-label={`${l.title}${done ? ', feita' : now ? ', próxima' : open ? '' : ', bloqueada'}`}>
                    {done ? <I.check size={22} /> : exam ? <I.medal size={22} /> : now ? <I.star size={24} fill /> : open ? <I.star size={20} /> : <I.lock size={18} />}
                  </button>
                </span>
              );
            })}
            <span className={'tr-node chest' + (unitProgress(s, unit).complete ? ' done' : '')} role="listitem" style={{ '--y': '-4px' }}><button onClick={() => nav.push('unit', { code: unit.code })} aria-label="Baú da unidade"><I.chest size={22} /></button></span>
          </div>
        </motion.div>
        <motion.div className="pz-grid2" {...rise(2)}>
          <div className="pz-stat peach"><span className="pz-ico orange"><I.book size={18} /></span><small>Lições feitas</small><b className="num">{tot.lessons}</b></div>
          <button type="button" className="pz-stat lilac pz-link" onClick={e => nav.push('progresso', {}, { kind: 'iris', event: e })}><span className="pz-ico violet"><I.sparkle size={18} fill /></span><small>Progresso <I.chevron size={16} /></small><b className="num">{fmt(s.xp)}<em> XP</em></b></button>
        </motion.div>

        <motion.div className="pz-grid2" {...rise(3)}>
          <div className={'pz-stat ' + (streak ? 'rose' : 'cream')}><span className="pz-ico pink"><I.wine size={18} /></span><small>Taça cheia</small><b className="num">{streak}<em> {streak === 1 ? 'dia' : 'dias'}</em></b><span className="pz-sub">{bottle.next ? (streak ? `${bottle.left} p/ ${bottle.next.name}` : 'Jogue hoje e encha') : 'Todas as garrafas!'}</span></div>
          <div className="pz-stat mint"><span className="pz-ico teal"><I.target size={18} /></span><small>Meta do dia</small><b className="num">{Math.min(got, goal.xp)}<em>/{goal.xp} XP</em></b><span className="pz-goalbar"><i style={{ width: `${goalPct * 100}%` }} /></span></div>
        </motion.div>

        <motion.button className="pz-dark pz-quest" onClick={e => { sfx('tap'); nav.push('missoes', {}, { kind: 'iris', event: e }); }} {...rise(4)}>
          <span className="grow">
            <small>{waiting ? `${waiting} ${waiting === 1 ? 'BAÚ PRONTO' : 'BAÚS PRONTOS'} PARA ABRIR` : 'MISSÕES DO DIA'}</small>
            <b>{waiting ? 'Abrir baú' : quest ? quest.title : 'Missões completas! Volte amanhã'}</b>
            {quest && !waiting && <span className="pz-qbar"><i style={{ width: `${Math.min(100, (100 * (q.prog[quest.id] || 0)) / quest.goal)}%` }} /><em className="num">{fmtProg(quest, q.prog[quest.id] || 0)}</em></span>}
            {quest && !waiting && <span className="pz-qleft">{leftText(quest, q.prog[quest.id] || 0)} pro baú</span>}
          </span>
          <Crate rarity={quest?.tier || 'rare'} size={70} open={!quest && !waiting} />
        </motion.button>

        <motion.button className="pz-scan" onClick={e => { sfx('tap'); nav.push('scan', {}, { kind: 'iris', event: e }); }} {...rise(5)}>
          <span className="pz-ico ink"><I.camera size={20} fill /></span>
          <span className="grow"><b>Ler um rótulo</b><small>{(s.scans || []).length ? `${s.scans.length} ${s.scans.length === 1 ? 'vinho na sua lista' : 'vinhos na sua lista'}` : 'Fotografe a garrafa e descubra o vinho'}</small></span>
          <I.chevron />
        </motion.button>
        <p className="moderation">Aprecie com moderação</p>
      </div>
    </>
  );
}
