import { motion } from 'motion/react';
import MapNames from '../components/MapNames';
import Slide from '../components/Slide';
import { useState } from 'react';
import { guiasDa } from '../data/guias.js';
import { SCHOOL, countryBySlug, game, img, school, unitByCode, unitsOf } from '../game/content.js';
import { pinsOf } from '../game/mapas.js';
import { LEVELS, PASS, lessonDone, lessonUnlocked, mastered, unitProgress, unitUnlocked, xpPerHit } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE, Img, Sheet, sfx, useToast } from '../ui/kit.jsx';

export default function Unit({ nav, code }) {
  const s = useGame();
  const toast = useToast();
  const u = unitByCode[code];
  const up = unitProgress(s, u);
  const n = unitsOf(u.country).indexOf(u) + 1;
  const firstOpen = u.lessons.findIndex((l, i) => lessonUnlocked(s, u, i) && !lessonDone(s, l.id));
  const [sel, setSel] = useState(null);
  const isSchool = u.country === SCHOOL;
  const concepts = game.concepts.filter(c => c.unit === code);
  const pages = game.pages.filter(p => (concepts.length ? p.unit === code : p.region === u.region));
  // pinos nas zonas do mapa novo; mapa sem posições próprias (ou lição extra) usa os pinos do conteúdo
  const pins = pinsOf(u.map, code);
  const pos = i => {
    const p = pins[i] || (!pins.length && u.pins[i]);
    return p ? { x: p.x, y: p.y - 2.8 } : { x: 50, y: (u.banner?.y || 86) - 11 };
  };

  const open = i => {
    if (!lessonUnlocked(s, u, i)) return toast({ icon: <I.lock size={18} />, text: unitUnlocked(s, u) || isSchool ? 'Termine a lição anterior primeiro.' : 'O desafio final abre quando você concluir os outros deste país.' });
    sfx('tap');
    setSel(i);
  };
  const guias = guiasDa(code);
  // mostra primeiro o guia que a pessoa ainda não leu
  const guia = guias.find(g => !s.read['guia_' + g.id]) || guias[0];
  const L = sel != null ? u.lessons[sel] : null;
  const rec = L ? s.lessons[L.id] : null;
  const basics = L?.id === school.gate?.lesson;

  return (
    <>
      <motion.div className="unit-map" initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 1.2, ease: EASE }}>
        <Img src={img.map(u.map)} alt="" />
        <MapNames map={u.map} beside={!!countryBySlug[u.map]} />
        <svg className="unit-route" viewBox="0 0 100 177" preserveAspectRatio="none" aria-hidden="true">
          <motion.path d={u.lessons.map((_, i) => `${i ? 'L' : 'M'}${pos(i).x} ${pos(i).y * 1.77}`).join(' ')} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, delay: 0.4, ease: 'easeInOut' }} />
        </svg>
        {u.lessons.map((l, i) => {
          const done = lessonDone(s, l.id), ok = lessonUnlocked(s, u, i), boss = l.kind === 'checkpoint';
          return (
            <motion.button key={l.id} className={'lpin' + (done ? ' done' : ok ? ' open' : ' locked') + (i === firstOpen ? ' next' : '')} style={{ left: `${pos(i).x}%`, top: `${pos(i).y}%` }}
              initial={{ opacity: 0, scale: 0, y: -24 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: 0.45 + i * 0.12, type: 'spring', stiffness: 360, damping: 17 }}
              onClick={() => open(i)} aria-label={`Lição ${i + 1}: ${l.title}${done ? ', concluída' : ok ? '' : ', bloqueada'}`}>
              {i === firstOpen && <i className="halo" />}
              <span className="lpin-core">{done ? <I.checkc size={26} /> : ok ? (boss ? <I.passport size={26} /> : <I.nav size={26} />) : <I.lock size={22} />}</span>
              <span className="lpin-tag">{boss ? 'Prova' : `Lição ${i + 1}`}</span>
            </motion.button>
          );
        })}
      </motion.div>
      <div className="unit-shade" />

      <header className="appbar clear float">
        <button className="iconbtn on-map" onClick={() => nav.pop()} aria-label="Voltar"><I.back /></button>
        <span className="sp" />
        <span className="chip" style={{ background: 'rgba(253,249,240,.94)', boxShadow: 'var(--sh-1)' }}><I.compass /> {isSchool ? `Unidade ${n}` : 'Desafio'} · {up.done}/{up.total}</span>
      </header>

      <motion.div className="card white unit-card" initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, delay: 0.3, ease: EASE }}>
        <span className="eyebrow row" style={{ gap: 6 }}><i className="dotmark gold" /> {isSchool ? (up.complete ? 'Unidade concluída' : 'Trilha da unidade') : `${up.complete ? 'Desafio vencido' : 'Desafio'}${LEVELS[u.level] ? ` · nível ${LEVELS[u.level].name.toLowerCase()}` : ''}`}</span>
        <h1 className="h1" style={{ marginTop: 4 }}>{u.title}</h1>
        {u.summary && <p className="small muted clamp2" style={{ marginTop: 6 }}>{u.summary}</p>}
        <div className="row" style={{ marginTop: 14 }}>
          {firstOpen >= 0
            ? <button className="btn" onClick={() => open(firstOpen)}><I.playc /> {u.lessons[firstOpen].kind === 'checkpoint' ? 'Fazer a prova' : `Lição ${firstOpen + 1}`}</button>
            : <button className="btn tonal" onClick={() => open(0)}><I.refresh /> Praticar de novo</button>}
          {pages.length > 0 && <button className="btn tonal sm sq" onClick={e => nav.push('reader', { title: u.title, ids: pages.map(p => p.id) }, { kind: 'push', event: e })} aria-label="Saiba mais (leitura opcional)"><I.book size={22} /></button>}
        </div>
        {guia && (
          <button className="unit-guia" onClick={e => { sfx('tap'); nav.push('guia', { id: guia.id }, { kind: 'push', event: e }); }}>
            <Img src={img.guia(guia.id, true)} alt="" /><span className="grow"><span className="label muted">Guia ilustrado</span><b>{guia.title}</b></span><I.chevron size={18} />
          </button>
        )}
        {concepts.length > 0 && (
          <div className="concept-strip">
            {concepts.map(c => <span key={c.slug} className={'cdot' + (mastered(s, c.slug) ? ' on' : '')} title={c.name} />)}
            <span className="label" style={{ color: 'var(--outline)' }}>{concepts.filter(c => mastered(s, c.slug)).length}/{concepts.length} conceitos dominados</span>
          </div>
        )}
      </motion.div>

      <Sheet open={!!L} onClose={() => setSel(null)}>
        {L && (
          <div className="t-reveal" style={{ paddingBottom: 4 }}>
            <span className="eyebrow">{L.kind === 'checkpoint' ? (basics ? 'Prova do básico' : isSchool ? 'Diploma da Escola' : 'Desafio do Passaporte') : `Lição ${sel + 1} de ${u.lessons.length}`}</span>
            <h2 className="h1" style={{ marginTop: 6 }}>{L.title}</h2>
            {L.objective && <p className="body" style={{ marginTop: 8 }}>{L.objective}</p>}
            <div className="chips" style={{ marginTop: 14 }}>
              <span className="chip"><I.clock /> {L.minutes} min</span>
              <span className="chip">{L.exercises.length} perguntas</span>
              <span className="chip gold"><I.cellar /> até {L.exercises.length * xpPerHit(u) + L.xp + 20} XP</span>
              {rec && <span className="chip line">Melhor: {rec.best}%</span>}
            </div>
            {L.kind === 'checkpoint' && <p className="note" style={{ marginTop: 14 }}><I.shield size={20} /><span>Sem segunda chance por pergunta. Você precisa de <b>{PASS}%</b> para {basics ? 'abrir os Desafios' : isSchool ? 'ganhar o diploma' : 'carimbar o passaporte'}.</span></p>}
            <Slide style={{ marginTop: 20 }} label={rec ? 'Deslize para jogar de novo' : L.kind === 'checkpoint' ? 'Deslize para a prova' : 'Deslize para começar'} done="Valendo!" busy="Servindo" go={() => { setSel(null); nav.push('lesson', { lessonId: L.id }, { kind: 'pour' }); }} />
          </div>
        )}
      </Sheet>
    </>
  );
}
