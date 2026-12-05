import { motion } from 'motion/react';
import { game, countries } from '../game/content.js';
import { countryProgress, lastDays, levelProgress, markEarned, titleOf, totals } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE } from '../ui/kit.jsx';
import { Greeting } from './Home.jsx';

const fmt = n => n.toLocaleString('pt-BR');
const rise = i => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, delay: 0.05 + i * 0.06, ease: EASE } });

export default function Progress({ nav }) {
  const s = useGame();
  const tot = totals(s), lv = levelProgress(s.xp), t = titleOf(s.xp);
  const acc = s.stats.total ? Math.round((100 * s.stats.correct) / s.stats.total) : 0;
  const days = lastDays(s), max = Math.max(30, ...days.map(d => d.xp)), week = days.reduce((n, d) => n + d.xp, 0);
  const marks = game.marks.filter(m => markEarned(s, m)).length;
  const cards = Object.keys(s.cards).length;
  const badges = Object.keys(s.badges).length;
  const done = countries.filter(c => countryProgress(s, c.slug).complete).length;
  const go = (name, e) => nav.push(name, {}, { kind: 'iris', event: e });
  return (
    <div className="scroll pad-dock pz-page">
      <Greeting nav={nav} line="Seu progresso" />

      <motion.div className="pz-level" {...rise(0)}>
        <div className="grow">
          <small>Nível {lv.level}</small>
          <b>{t.title[s.profile.g === 'f' ? 'f' : 'm']}</b>
          <span>{fmt(lv.span - lv.into)} XP para o nível {lv.level + 1}</span>
        </div>
        <div className="pz-pie" style={{ '--p': lv.pct }}><b className="num">{Math.round(lv.pct * 100)}%</b></div>
      </motion.div>

      <motion.div className="pz-grid2" {...rise(1)}>
        <div className="pz-stat peach"><span className="pz-ico orange"><I.book size={18} /></span><small>Lições</small><b className="num">{tot.lessons}<em>/{tot.lessonTotal}</em></b></div>
        <div className="pz-stat mint"><span className="pz-ico teal"><I.target size={18} /></span><small>Acertos</small><b className="num">{acc}<em>%</em></b></div>
      </motion.div>

      <motion.div className="pz-card line" {...rise(2)}>
        <div className="pz-row"><b>XP nos últimos 7 dias</b><span className="pz-pill">{fmt(week)} XP</span></div>
        <div className="pz-chart" role="img" aria-label={`XP por dia: ${days.map(d => `${d.day} ${d.xp}`).join(', ')}`}>
          {days.map((d, i) => (
            <div key={i} className={'col' + (d.today ? ' today' : '')}>
              <span className="v num">{d.xp || ''}</span>
              <motion.i initial={{ height: 6 }} animate={{ height: `${Math.max(6, (d.xp / max) * 100)}%` }} transition={{ duration: 0.7, delay: 0.2 + i * 0.05, ease: EASE }} />
              <small>{d.day}</small>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div className="pz-tiles" {...rise(3)}>
        <button className="pz-tile rose" onClick={e => go('caderno', e)}>
          <span className="pz-ico pink"><I.book size={18} /></span><b>Caderno</b><small>{s.wrong.length ? `${s.wrong.length} para revisar` : 'Conceitos e revisão'}</small>
          {s.wrong.length > 0 && <i className="pz-dot" />}
        </button>
        <button className="pz-tile cream" onClick={e => go('passaporte', e)}>
          <span className="pz-ico yellow"><I.passport size={18} /></span><b>Passaporte</b><small>{marks} de {game.marks.length} vistos</small>
        </button>
        <button className="pz-tile lilac" onClick={e => go('adega', e)}>
          <span className="pz-ico violet"><I.cellar size={18} /></span><b>Adega</b><small>{cards} vinhos · {badges} selos</small>
          {s.chests > 0 && <i className="pz-dot" />}
        </button>
        <button className="pz-tile teal" onClick={e => go('perfil', e)}>
          <span className="pz-ico white"><I.user size={18} /></span><b>Perfil</b><small>{done} de 11 países</small>
        </button>
      </motion.div>
      <p className="moderation">Aprecie com moderação</p>
    </div>
  );
}
