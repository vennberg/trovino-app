import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { img } from '../game/content.js';
import { cachedRanking, loadRanking } from '../game/ranking.js';
import { monthStart, titleOf, weekStart, xpSince } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE, Img, sfx } from '../ui/kit.jsx';
import { Greeting, faceOf } from './Home.jsx';

const fmt = n => (n || 0).toLocaleString('pt-BR');
const PERIODS = [['week', 'Semana'], ['month', 'Mês'], ['all', 'Geral']];
const PILL = ['#F7A8B8', '#A9A3F2', '#F4A340'];
const faceFor = r => img.face(r.g === 'f' ? 'f' : 'm', titleOf(r.total || 0).stage);

export default function Ranking({ nav }) {
  const s = useGame();
  const [period, setPeriod] = useState('week');
  const [res, setRes] = useState(() => cachedRanking('week') || null);
  useEffect(() => {
    let live = true;
    setRes(cachedRanking(period) || null);
    loadRanking(period).then(r => live && setRes(r));
    return () => { live = false; };
  }, [period]);

  const mine = period === 'all' ? s.xp : xpSince(s, period === 'week' ? weekStart() : monthStart());
  const me = { name: s.profile.name || 'Você', pts: mine, total: s.xp, g: s.profile.g, is_me: true };
  let rows = res?.live ? res.rows.map(r => ({ ...r, pts: r.pts ?? r.xp })) : [me];
  if (res?.live && !rows.some(r => r.is_me)) rows = [...rows, me];
  rows = rows.map(r => (r.is_me ? { ...r, pts: Math.max(r.pts || 0, mine), name: me.name, g: me.g, total: s.xp } : r)).sort((a, b) => b.pts - a.pts);
  const top = rows.slice(0, 3), rest = rows.slice(3);
  const myPos = rows.findIndex(r => r.is_me) + 1;

  return (
    <div className="scroll pad-dock pz-page">
      <Greeting nav={nav} line={period === 'week' ? 'Liga da semana' : period === 'month' ? 'Liga do mês' : 'Ranking geral'} />

      <div className="pz-seg" role="tablist" aria-label="Período">
        {PERIODS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={period === id} onClick={() => { if (id !== period) { sfx('swish'); setPeriod(id); } }}>
            {period === id && <motion.span layoutId="segpill" className="pz-seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="lbl">{label}</span>
          </button>
        ))}
      </div>

      <motion.div className="pz-me" key={period} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
        <div className="grow"><small>Sua posição</small><b className="num">{myPos}º</b><span>{fmt(mine)} XP {period === 'week' ? 'nesta semana' : period === 'month' ? 'neste mês' : 'no total'}</span></div>
        <Img className="pz-me-char" src={faceOf(s)} alt="" />
      </motion.div>

      <AnimatePresence mode="wait">
        <motion.div key={period + (res?.live ? 'l' : 'o')} className="pz-pills" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {top.map((r, i) => (
            <motion.div key={i} className={'pz-pillrow' + (r.is_me ? ' me' : '')} style={{ background: PILL[i], width: `${100 - i * 9}%` }}
              initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.5, delay: 0.08 * i, ease: EASE }}>
              <span className="pos num">{i + 1}</span>
              <Img className="face" src={r.is_me ? faceOf(s) : faceFor(r)} alt="" />
              <b className="ell">{r.is_me ? 'Você' : r.name}</b>
              <span className="pts num">{fmt(r.pts)}</span>
            </motion.div>
          ))}
          {rest.length > 0 && (
            <div className="pz-card line pz-list">
              {rest.map((r, i) => (
                <div key={i} className={'pz-li' + (r.is_me ? ' me' : '')}>
                  <span className="pos num">{i + 4}</span>
                  <Img className="face" src={r.is_me ? faceOf(s) : faceFor(r)} alt="" />
                  <b className="ell grow">{r.is_me ? 'Você' : r.name}</b>
                  <span className="num">{fmt(r.pts)} XP</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {res && !res.live && (
        <div className="pz-note">
          <I.bulb size={20} />
          <span>{res.reason === 'guest' ? 'Crie uma conta para entrar na liga e disputar com outros jogadores.' : 'A liga com outros jogadores está sendo ativada. Seu XP já está contando.'}</span>
        </div>
      )}
      <p className="pz-foot">A liga zera toda segunda-feira. Cada lição, baú e rótulo lido soma XP.</p>
    </div>
  );
}
