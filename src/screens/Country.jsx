import { motion } from 'motion/react';
import { FLAG, SCHOOL, countryBySlug, game, img, unitsOf } from '../game/content.js';
import { PASS, countryProgress, markEarned, unitProgress, unitUnlocked } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { countryNeedsPremium, usePremium } from '../game/premium.js';
import { I } from '../ui/icons.jsx';
import { EASE, Img, sfx, useToast } from '../ui/kit.jsx';

export default function Country({ nav, slug }) {
  const s = useGame();
  const toast = useToast();
  const c = countryBySlug[slug];
  const us = unitsOf(slug);
  const p = countryProgress(s, slug);
  const stamp = game.marks.find(m => m.kind === 'stamp' && m.country === slug);
  const visas = game.marks.filter(m => m.kind === 'visa' && m.country === slug && markEarned(s, m)).length;
  const challenge = c.challenge?.lesson;
  const best = challenge ? s.lessons[challenge]?.best : null;
  const current = us.find(u => unitUnlocked(s, u) && !unitProgress(s, u).complete);
  const got = !!stamp && markEarned(s, stamp);
  const isSchool = slug === SCHOOL;
  usePremium();
  const locked = countryNeedsPremium(slug);

  return (
    <>
      <div className="paper" />
      <header className="appbar">
        <button className="iconbtn" onClick={() => nav.pop()} aria-label="Voltar"><I.back /></button>
        <div className="ttl"><small>{isSchool ? 'Trilha básica' : 'Expedição'}</small><b>{c.name}</b></div>
        <span className="chip">{FLAG[slug]} {p.units} / {p.unitTotal}{isSchool ? '' : ` unidades · ${visas} ${visas === 1 ? 'visto' : 'vistos'}`}</span>
      </header>

      <div className="scroll">
        <div className="gut" style={{ paddingTop: 12 }}>
          <motion.div className="card maphead" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: EASE }}>
            <Img src={img.map(c.map)} alt={`Mapa ilustrado: ${c.name}`} />
            <span className="maphead-shade" />
            <span className="chip line maphead-tag"><I.school /> {isSchool ? 'Do zero ao básico · comece aqui' : 'Expedição pelo país'}</span>
            <div className="maphead-foot">
              <div className="grow"><h1 className="display">{c.name}</h1><span className="small muted">{isSchool ? `${us.length} unidades · uva, vinhedo, adega e mesa` : c.spots.map(r => r.name).join(' · ')}</span></div>
              <span className="maphead-prog"><small>Progresso</small><b className="num">{Math.round(p.pct * 100)}%</b></span>
            </div>
          </motion.div>
          {c.summary && <p className="body" style={{ marginTop: 14 }}>{c.summary}</p>}
          {locked && (
            <button type="button" className="card pm-banner" onClick={e => { sfx('tap'); nav.push('premium', { reason: 'country' }, { kind: 'iris', event: e }); }}>
              <span className="pm-ic"><I.premium size={22} /></span>
              <span className="grow"><b>Viagem Premium</b><span className="small muted">Assine o Trovino Premium para jogar as lições deste país. 7 dias grátis.</span></span>
              <I.chevron size={20} />
            </button>
          )}

          <ol className="timeline">
            {us.map((u, i) => {
              const up = unitProgress(s, u), open = unitUnlocked(s, u), here = current === u;
              const go = e => { if (open) { sfx('tap'); nav.push('unit', { code: u.code }, { kind: 'iris', event: e }); } else toast({ icon: <I.lock size={18} />, text: 'Conclua a unidade anterior para abrir esta.' }); };
              return (
                <motion.li key={u.code} className={up.complete ? 'done' : here ? 'here' : open ? 'open' : 'locked'}
                  initial={{ opacity: 0, x: 14, filter: 'blur(3px)' }} whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }} viewport={{ once: true, margin: '0px 0px -30px 0px' }} transition={{ duration: 0.4, ease: EASE }}>
                  <span className="tl-tok">{up.complete ? <I.checkc size={26} /> : here ? <I.compass size={24} /> : <I.lock size={20} />}</span>
                  {here ? (
                    <div className="card wine tl-card">
                      <div className="row" style={{ justifyContent: 'space-between' }}><span className="chip amber"><I.compass /> Em curso</span><span className="label num" style={{ opacity: 0.85 }}>{up.done}/{up.total} lições</span></div>
                      <b className="tl-title">{i + 1}. {u.title}</b>
                      <button className="btn white" onClick={go}>Continuar <I.arrow size={18} /></button>
                    </div>
                  ) : (
                    <button className="card flat tl-card" onClick={go}>
                      <span className="grow">
                        <span className="label tl-status">{up.complete ? `Concluída · ${up.done}/${up.total} lições` : open ? `${up.done}/${up.total} lições` : 'Bloqueada'}</span>
                        <b className="tl-title">{i + 1}. {u.title}</b>
                      </span>
                      {up.complete && <span className="chip gold">+{u.lessons.reduce((n, l) => n + l.xp, 0) + 50} XP</span>}
                    </button>
                  )}
                </motion.li>
              );
            })}
          </ol>

          <div className={'card finale' + (got ? ' earned' : '')}>
            <span className="token" style={{ width: 52, height: 52, borderRadius: 14 }}>{got && stamp?.artInk ? <img src={stamp.artInk} alt="" /> : <I.seal size={26} />}</span>
            <div className="grow">
              <span className="eyebrow">{isSchool ? 'Prova final' : challenge ? 'Desafio do Passaporte' : 'Carimbo do país'}</span>
              <b className="h2" style={{ display: 'block' }}>{stamp?.name || `Carimbo: ${c.name}`}</b>
              <p className="small muted" style={{ marginTop: 4 }}>{isSchool ? (got ? 'Diploma conquistado. Parabéns, você sabe o básico do vinho!' : `Prova de ${game.units.flatMap(u => u.lessons).find(l => l.id === challenge)?.exercises.length || 15} perguntas (exige ${PASS}% de acerto) para ganhar o diploma.`) : got ? 'Carimbo conquistado. Está no seu passaporte.' : challenge ? `Prova final de 20 perguntas (exige ${PASS}% de acerto) para conquistar o carimbo.` : `Conclua as ${p.unitTotal} unidades para carimbar o passaporte.`}{best != null && !got ? ` Sua melhor nota: ${best}%.` : ''}</p>
              {!got && <span className="chip line" style={{ marginTop: 10 }}><I.lock /> {p.units < p.unitTotal ? `Complete as ${p.unitTotal} unidades` : 'Faça a prova final'}</span>}
            </div>
          </div>
          <p className="moderation">Aprecie com moderação</p>
        </div>
      </div>
    </>
  );
}
