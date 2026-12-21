import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { img } from '../game/content.js';
import { cachedLeague, cachedRanking, loadLeague, loadRanking, syncLeague } from '../game/ranking.js';
import { LEAGUES, leagueZones, monthStart, titleOf, weekStart, xpSince } from '../game/rules.js';
import { actions, useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE, Img, sfx } from '../ui/kit.jsx';
import { Greeting, faceOf } from './Home.jsx';

const fmt = n => (n || 0).toLocaleString('pt-BR');
const PERIODS = [['week', 'Liga'], ['month', 'Mês'], ['all', 'Geral']];
const PILL = ['#F7A8B8', '#A9A3F2', '#F4A340'];
const faceFor = r => img.face(r.g === 'f' ? 'f' : 'm', titleOf(r.total || 0).stage);

export default function Ranking({ nav }) {
  const s = useGame();
  const [period, setPeriod] = useState('week');
  const [res, setRes] = useState(() => cachedLeague('week') || null);
  // semana = liga da sua divisão; sem o SQL da liga no Supabase, cai no ranking semanal de todo mundo
  const load = p => (p === 'week' ? syncLeague().then(() => loadLeague('week')).then(r => (r.live || r.reason === 'guest' ? r : loadRanking('week'))) : loadRanking(p));
  useEffect(() => {
    let live = true;
    setRes((period === 'week' ? cachedLeague('week') : null) || cachedRanking(period) || null);
    load(period).then(r => live && setRes(r));
    return () => { live = false; };
  }, [period]);
  const div = s.league?.div || 0, lg = LEAGUES[div], last = s.league?.last;
  const isLeague = period === 'week';
  // resultado da semana passada aparece uma vez
  const [news] = useState(() => (last && !last.seen ? last : null));
  useEffect(() => { if (news) actions.setLeague({ ...s.league, last: { ...last, seen: true } }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = period === 'all' ? s.xp : xpSince(s, period === 'week' ? weekStart() : monthStart());
  const me = { name: s.profile.name || 'Você', pts: mine, total: s.xp, g: s.profile.g, is_me: true };
  let rows = res?.live ? res.rows.map(r => ({ ...r, pts: r.pts ?? r.xp })) : [me];
  if (res?.live && !rows.some(r => r.is_me)) rows = [...rows, me];
  rows = rows.map(r => (r.is_me ? { ...r, pts: Math.max(r.pts || 0, mine), name: me.name, g: me.g, total: s.xp } : r)).sort((a, b) => b.pts - a.pts);
  const top = rows.slice(0, 3), rest = rows.slice(3);
  const myPos = rows.findIndex(r => r.is_me) + 1;
  const leagueLive = isLeague && res?.live && res.rows.length > 0 && 'div' in res.rows[0];
  const zones = leagueLive ? leagueZones(rows.length, div) : { up: 0, down: 0 };
  const zoneOf = pos => (zones.up && pos <= zones.up ? 'up' : zones.down && pos > rows.length - zones.down ? 'down' : '');

  return (
    <div className="scroll pad-dock pz-page">
      <Greeting nav={nav} line={period === 'week' ? `Liga ${LEAGUES[s.league?.div || 0].name}` : period === 'month' ? 'Liga do mês' : 'Ranking geral'} />

      {news && news.to !== news.from && (
        <motion.div className={'lg-news ' + (news.to > news.from ? 'up' : 'down')} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 20 }}>
          <I.trophy size={26} />
          <span><b>{news.to > news.from ? `Você subiu para a Liga ${LEAGUES[news.to].name}!` : `Você desceu para a Liga ${LEAGUES[news.to].name}.`}</b><small>Terminou a semana em {news.rank}º de {news.n}. {news.to > news.from ? 'Nova divisão, novos rivais.' : 'Esta semana dá para voltar.'}</small></span>
        </motion.div>
      )}

      <div className="pz-seg" role="tablist" aria-label="Período">
        {PERIODS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={period === id} onClick={() => { if (id !== period) { sfx('swish'); setPeriod(id); } }}>
            {period === id && <motion.span layoutId="segpill" className="pz-seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="lbl">{label}</span>
          </button>
        ))}
      </div>

      {isLeague && (
        <div className="lg-head">
          <div className="lg-ladder" aria-hidden="true">
            {LEAGUES.map((l, k) => <i key={k} className={k === div ? 'on' : k < div ? 'past' : ''} style={{ '--c': l.color }} />)}
          </div>
          <b>Liga {lg.name}</b>
          <small>{zones.up ? `Os ${zones.up} primeiros sobem` : div === LEAGUES.length - 1 ? 'A divisão mais alta' : 'Jogue para entrar na zona de subida'}{zones.down ? ` · os ${zones.down} últimos descem` : ''} · zera na segunda</small>
        </div>
      )}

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
                <div key={i} className={'pz-li' + (r.is_me ? ' me' : '') + (zoneOf(i + 4) ? ' z-' + zoneOf(i + 4) : '') + (zones.up && i + 4 === zones.up + 1 ? ' cut-up' : '') + (zones.down && i + 4 === rows.length - zones.down + 1 ? ' cut-down' : '')}>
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
      <p className="pz-foot">{isLeague ? 'Divisões: Rosé, Branco, Tinto, Reserva, Gran Reserva e Grand Cru. ' : ''}A liga zera toda segunda-feira. Cada lição, baú e rótulo lido soma XP.</p>
    </div>
  );
}
