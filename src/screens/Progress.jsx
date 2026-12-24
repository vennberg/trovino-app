import { motion } from 'motion/react';
import { game, countries } from '../game/content.js';
import { countryProgress, lastDays, levelProgress, markEarned, titleOf, totals } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE } from '../ui/kit.jsx';
import { Greeting } from './Home.jsx';
import Volta from '../components/volta/Volta.jsx';

/* O menu em anel (Volta): cada fatia abre uma tela. Ícones 24 px em traço. */
const MENU = [
  { name: 'Lições feitas', to: 'caderno', color: '#F7A8B8', n: c => c.lessons, icon: 'M4 5.5A2 2 0 0 1 6 3.5h5v16H6a2 2 0 0 0-2 2zM20 5.5a2 2 0 0 0-2-2h-5v16h5a2 2 0 0 1 2 2z' },
  { name: 'Vistos no passaporte', to: 'passaporte', color: '#FFD36E', n: c => c.marks, icon: 'M9.5 3.5h5l-1 7h-3zM5 13.5h14v3.5H5zM6.5 20.5h11' },
  { name: 'Vinhos na adega', to: 'adega', color: '#A9A3F2', n: c => c.cards, icon: 'M7 3.5h10c0 5-2 8-5 8s-5-3-5-8zM12 11.5v8.5M8.5 20.5h7' },
  { name: 'Selos ganhos', to: 'adega', color: '#F4A340', n: c => c.badges, icon: 'M12 9.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM8.5 3.5l3.5 5.5 3.5-5.5M12 12.3l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z' },
  { name: 'Países concluídos', to: 'perfil', color: '#8FD3C1', n: c => c.done, icon: 'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM3.5 12h17M12 3.5c2.4 2.4 3.4 5.4 3.4 8.5s-1 6.1-3.4 8.5M12 3.5c-2.4 2.4-3.4 5.4-3.4 8.5s1 6.1 3.4 8.5' },
];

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
  const ctx = { lessons: tot.lessons, marks, cards, badges, done };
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

      <motion.div className="pz-ring" {...rise(3)}>
        <Volta
          title="Seu acervo" kicker="Menu"
          totalLabel="Conquistas" unit="toque numa fatia" total={tot.lessons + marks + cards + badges + done}
          slices={MENU.map(m => ({ name: m.name, color: m.color, icon: m.icon, value: m.n(ctx) + 2, shown: m.n(ctx) }))}
          onOpen={i => (['adega', 'perfil'].includes(MENU[i].to) ? nav.home(MENU[i].to) : nav.push(MENU[i].to, {}, { kind: 'iris' }))}
        />
      </motion.div>
      <p className="moderation">Aprecie com moderação</p>
    </div>
  );
}
