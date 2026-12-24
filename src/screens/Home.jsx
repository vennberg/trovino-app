import { motion } from 'motion/react';
import { FLAG, countryBySlug, game, img, trackOf, unitsOf } from '../game/content.js';
import { levelProgress, nextLesson, titleName, titleOf, today, totals, unitProgress, xpSince, weekStart } from '../game/rules.js';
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
  const doneUnits = us.filter(u => unitProgress(s, u).complete).length;
  const streakOn = s.streak.last && Date.now() - Date.parse(s.streak.last) < 1728e5;
  const dailyDone = s.daily === today();
  const { q } = rollQuests(s);
  const waiting = chestsWaiting(s);
  const quest = q.list.find(x => (q.prog[x.id] || 0) < x.goal);
  const week = xpSince(s, weekStart());
  // janela de 3 unidades em volta da atual
  const from = Math.max(0, Math.min(ui - 1, us.length - 3)), win = us.slice(from, from + 3);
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

        <motion.div className="pz-grid2" {...rise(1)}>
          <div className="pz-stat peach"><span className="pz-ico orange"><I.book size={18} /></span><small>Lições feitas</small><b className="num">{tot.lessons}</b></div>
          <button type="button" className="pz-stat lilac pz-link" onClick={e => nav.push('progresso', {}, { kind: 'iris', event: e })}><span className="pz-ico violet"><I.sparkle size={18} fill /></span><small>Progresso <I.chevron size={16} /></small><b className="num">{fmt(s.xp)}<em> XP</em></b></button>
        </motion.div>

        <motion.div className="pz-card line" {...rise(2)}>
          <div className="pz-row"><b>Unidades {trackOf(unit.country).de}</b><span className="muted small">{doneUnits} de {us.length}</span></div>
          <div className="pz-units">
            {win.map((u, k) => {
              const p = unitProgress(s, u);
              return (
                <button key={u.code} className="pz-unit" onClick={e => nav.push('unit', { code: u.code }, { kind: 'iris', event: e })}>
                  <span className={'bar' + (p.complete ? ' full' : p.done ? ' part' : '')} style={{ '--p': `${Math.round(p.pct * 100)}%`, borderRadius: k === 0 ? '12px 4px 4px 12px' : k === win.length - 1 ? '4px 12px 12px 4px' : 4 }} />
                  <b className="ell">{u.title}</b>
                  <small>{p.done}/{p.total} lições</small>
                </button>
              );
            })}
          </div>
        </motion.div>

        <motion.div className="pz-grid2" {...rise(3)}>
          <div className={'pz-stat ' + (streakOn ? 'rose' : 'cream')}><span className="pz-ico pink"><I.flame size={18} /></span><small>Sequência</small><b className="num">{streakOn ? s.streak.count : 0}<em> {s.streak.count === 1 ? 'dia' : 'dias'}</em></b></div>
          <button type="button" className="pz-stat mint pz-link" onClick={e => nav.push('ranking', {}, { kind: 'iris', event: e })}><span className="pz-ico teal"><I.medal size={18} /></span><small>Ranking <I.chevron size={16} /></small><b className="num">{fmt(week)}<em> XP</em></b></button>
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
