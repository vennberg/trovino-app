// Missões: três missões do dia, cada uma com um baú no fim da barra, e a missão do mês.
// QuestRow e MonthCard também aparecem no fim de cada lição (Reward), animando o antes → depois.
import { motion } from 'motion/react';
import { useEffect } from 'react';
import { MONTH_GOAL, chestsWaiting, fmtProg, hoursLeft, leftText, monthInfo, nextChest, questReady, rollQuests } from '../game/missions.js';
import { nextLesson } from '../game/rules.js';
import { CAST, src } from '../mascots/cast.js';
import { actions, useGame } from '../game/store.js';
import Crate from '../ui/Crate.jsx';
import { I } from '../ui/icons.jsx';
import { EASE, sfx } from '../ui/kit.jsx';

/** uma missão: título, barra com "x / meta" e o baú na ponta */
export function QuestRow({ x, from = 0, to = 0, ready, claimed, delay = 0, onOpen }) {
  const pa = Math.min(1, from / x.goal), pb = Math.min(1, to / x.goal);
  const full = to >= x.goal;
  return (
    <div className={'qrow' + (full ? ' full' : '')}>
      <b className="qrow-t">{x.title}</b>
      <div className="qrow-bar">
        <div className="qtrack">
          <motion.i className="qfill" initial={{ width: `${pa * 100}%` }} animate={{ width: `${Math.max(pb, 0) * 100}%` }} transition={{ delay, duration: 0.9, ease: EASE }} style={{ opacity: pb > 0 || pa > 0 ? 1 : 0 }} />
          <span className="qnum num">{fmtProg(x, to)}</span>
        </div>
        <motion.button className={'qcrate' + (ready ? ' ready' : '')} onClick={ready ? onOpen : undefined} disabled={!ready} aria-label={ready ? `Abrir baú ${x.tier}` : `Baú ${x.tier}`}
          animate={ready ? { rotate: [0, -8, 8, -5, 0], scale: [1, 1.12, 1] } : {}} transition={ready ? { delay: delay + 0.9, duration: 0.6, repeat: Infinity, repeatDelay: 2.2 } : {}}>
          <Crate rarity={x.tier} open={claimed} dim={!full && !claimed} size={62} />
        </motion.button>
      </div>
      {!full && <small className="qrow-left">{leftText(x, to)}</small>}
      {full && !claimed && <small className="qrow-left ok">Baú liberado!</small>}
      {claimed && <small className="qrow-left">Baú aberto</small>}
    </div>
  );
}

/** missão do mês com o mascote do mês num medalhão */
export function MonthCard({ from, to, ready, claimed, onOpen, delay = 0 }) {
  const m = monthInfo();
  const host = CAST[m.host];
  return (
    <div className={'qmonth' + (ready ? ' ready' : '')}>
      <div className="grow">
        <small className="qmonth-k"><I.clock size={15} /> {m.left} {m.left === 1 ? 'DIA' : 'DIAS'}</small>
        <b className="qmonth-t">Missão de {m.name}</b>
        <span className="qmonth-n num"><motion.b key={to} initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={{ delay: delay + 0.4, type: 'spring', stiffness: 400, damping: 12 }}>{to}</motion.b> / {MONTH_GOAL}</span>
        <div className="qtrack thin"><motion.i className="qfill" initial={{ width: `${(from / MONTH_GOAL) * 100}%` }} animate={{ width: `${(to / MONTH_GOAL) * 100}%` }} transition={{ delay, duration: 0.9, ease: EASE }} /></div>
        <small className="qmonth-s">{claimed ? 'Baú lendário aberto. Até o mês que vem!' : ready ? 'Baú lendário liberado!' : `Cada missão do dia vale 1 ponto. ${host.name} guarda um baú lendário.`}</small>
      </div>
      <button className="qmonth-medal" onClick={ready ? onOpen : undefined} disabled={!ready} aria-label={`Mascote do mês: ${host.name}`} style={{ '--tint': host.tint }}>
        <img src={src(m.host, ready || claimed ? 'jump' : 'hello')} alt="" />
      </button>
    </div>
  );
}

export default function Missions({ nav }) {
  const s = useGame();
  useEffect(() => { actions.syncQuests(); }, []);
  const { q } = rollQuests(s);
  const waiting = chestsWaiting(s);
  const nx = nextLesson(s);
  const open = (e, src) => { sfx('tap'); nav.push('chest', { src }, { kind: 'iris', event: e }); };

  return (
    <>
      <div className="paper pz-bg" />
      <div className="screen missions">
        <header className="appbar">
          <button className="iconbtn back" onClick={() => nav.pop()} aria-label="Voltar"><I.back /></button>
          <div className="ttl"><small>Baús e recompensas</small><b>Missões</b></div>
          <span className="chip"><I.chest size={18} /> {waiting}</span>
        </header>
        <div className="scroll gut" style={{ paddingBottom: 140 }}>
          <motion.div className="qhead" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>
            <b className="h1">Missões do dia</b>
            <span className="chip line"><I.clock size={15} /> Renova em {hoursLeft()} h</span>
          </motion.div>
          <div className="qcard">
            {q.list.map((x, i) => (
              <QuestRow key={x.id} x={x} from={q.prog[x.id] || 0} to={q.prog[x.id] || 0} ready={questReady(q, x)} claimed={!!q.claimed[x.id]} delay={0.1 + i * 0.08}
                onOpen={e => open(e, { kind: 'quest', id: x.id, tier: x.tier, title: x.title })} />
            ))}
          </div>
          <MonthCard from={q.mpts} to={q.mpts} ready={q.mpts >= MONTH_GOAL && !q.mclaimed} claimed={q.mclaimed} onOpen={e => open(e, { kind: 'month', tier: 'legendary' })} />
          {s.chests > 0 && (
            <button className="qstash" onClick={e => open(e, { kind: 'stash' })}>
              <Crate rarity="rare" size={58} />
              <span className="grow"><b>{s.chests} {s.chests === 1 ? 'baú guardado' : 'baús guardados'}</b><small>Das unidades concluídas e dos dias anteriores</small></span>
              <I.chevron />
            </button>
          )}
        </div>
        <div className="footbar gut">
          {waiting > 0
            ? <button className="btn qbtn" onClick={e => open(e, nextChest(s))}><I.chest size={20} /> Abrir baú</button>
            : <button className="btn" onClick={() => (nx ? nav.push('lesson', { lessonId: nx.lesson.id }, { kind: 'pour' }) : nav.home('trilha'))}>Fazer uma lição <I.arrow size={18} /></button>}
        </div>
      </div>
    </>
  );
}
