import { Fragment } from 'react';
import { motion } from 'motion/react';
import { FLAG, SCHOOL, countryBySlug, game, img, unitsOf } from '../game/content.js';
import { LEVELS, PASS, countryProgress, countryUnlocked, isFinal, markEarned, unitProgress, unitUnlocked } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { countryNeedsPremium, usePremium } from '../game/premium.js';
import { I } from '../ui/icons.jsx';
import { EASE, Img, sfx, useToast } from '../ui/kit.jsx';

function Seal({ id, won }) {
  const b = game.badges.find(x => x.id === id);
  return b ? <span className={'tl-seal' + (won ? ' won' : '')}><Img src={img.seal(b.cat, b.rarity)} alt={`Selo ${b.name}${won ? ', conquistado' : ''}`} /></span> : null;
}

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
  const stageOf = u => (isSchool ? c.stages?.find(x => x.units[0] === u.code) : null);
  usePremium();
  const locked = countryNeedsPremium(slug);

  return (
    <>
      <div className="paper" />
      <header className="appbar">
        <button className="iconbtn" onClick={() => nav.pop()} aria-label="Voltar"><I.back /></button>
        <div className="ttl"><small>{isSchool ? 'Caminho principal' : 'Desafios'}</small><b>{c.name}</b></div>
        <span className="chip">{FLAG[slug]} {p.units} / {p.unitTotal}{isSchool ? '' : ` desafios · ${visas} ${visas === 1 ? 'visto' : 'vistos'}`}</span>
      </header>

      <div className="scroll">
        <div className="gut" style={{ paddingTop: 12 }}>
          <motion.div className="card maphead" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: EASE }}>
            <Img src={img.map(c.map)} alt={`Mapa ilustrado: ${c.name}`} />
            <span className="maphead-shade" />
            <span className="chip line maphead-tag"><I.school /> {isSchool ? 'Do zero ao avançado · comece aqui' : 'Opcional · 15 XP por acerto'}</span>
            <div className="maphead-foot">
              <div className="grow"><h1 className="display">{c.name}</h1><span className="small muted">{isSchool ? `${c.stages?.length || 0} etapas · ${us.length} unidades` : c.spots.map(r => r.name).join(' · ')}</span></div>
              <span className="maphead-prog"><small>Progresso</small><b className="num">{Math.round(p.pct * 100)}%</b></span>
            </div>
          </motion.div>
          <p className="body" style={{ marginTop: 14 }}>{isSchool ? c.summary : 'Escolha por onde começar: os desafios abrem em qualquer ordem. Cada um dá um selo, e o último libera a prova do passaporte.'}</p>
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
              const go = e => { if (open) { sfx('tap'); nav.push('unit', { code: u.code }, { kind: 'iris', event: e }); } else toast({ icon: <I.lock size={18} />, text: isSchool ? 'Conclua a unidade anterior para abrir esta.' : isFinal(u) && countryUnlocked(s, slug) ? 'O desafio final abre quando você concluir os outros.' : 'Passe na Prova do básico da Escola do Vinho para abrir os Desafios.' }); };
              const st = stageOf(u), lv = LEVELS[u.level];
              return (
                <Fragment key={u.code}>
                {st && <li className="tl-stage"><span className="grow"><small>Etapa {st.n}</small><b>{st.title}</b><span>{st.sub}</span></span><Seal id={st.seal} won={!!s.badges[st.seal]} /></li>}
                <motion.li className={up.complete ? 'done' : here ? 'here' : open ? 'open' : 'locked'}
                  initial={{ opacity: 0, x: 14, filter: 'blur(3px)' }} whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }} viewport={{ once: true, margin: '0px 0px -30px 0px' }} transition={{ duration: 0.4, ease: EASE }}>
                  <span className="tl-tok">{up.complete ? <I.checkc size={26} /> : here ? <I.compass size={24} /> : open ? <I.nav size={22} /> : <I.lock size={20} />}</span>
                  {here ? (
                    <div className="card wine tl-card">
                      <div className="row" style={{ justifyContent: 'space-between' }}><span className="chip amber"><I.compass /> {isSchool || up.done ? 'Em curso' : 'Sugestão para agora'}</span><span className="label num" style={{ opacity: 0.85 }}>{up.done}/{up.total} lições</span></div>
                      <b className="tl-title">{isSchool ? `${i + 1}. ` : ''}{u.title}</b>
                      {lv && <span className="small" style={{ opacity: 0.9 }}>Nível {lv.name.toLowerCase()}. {lv.tip}</span>}
                      <button className="btn white" onClick={go}>{up.done ? 'Continuar' : 'Começar'} <I.arrow size={18} /></button>
                    </div>
                  ) : (
                    <button className="card flat tl-card" onClick={go}>
                      <span className="grow">
                        <span className="label tl-status">{up.complete ? `${isSchool ? 'Concluída' : 'Vencido'} · ${up.done}/${up.total} lições` : open ? `${up.done}/${up.total} lições` : isSchool ? 'Bloqueada' : isFinal(u) ? 'Desafio final' : 'Bloqueado'}{lv && !up.complete ? ` · ${lv.name}` : ''}</span>
                        <b className="tl-title">{isSchool ? `${i + 1}. ` : ''}{u.title}</b>
                      </span>
                      {u.seal ? <Seal id={u.seal} won={!!s.badges[u.seal]} /> : up.complete && <span className="chip gold">+{u.lessons.reduce((n, l) => n + l.xp, 0) + 50} XP</span>}
                    </button>
                  )}
                </motion.li>
                </Fragment>
              );
            })}
          </ol>

          <div className={'card finale' + (got ? ' earned' : '')}>
            <span className="token" style={{ width: 52, height: 52, borderRadius: 14 }}>{got && stamp?.artInk ? <img src={stamp.artInk} alt="" /> : <I.seal size={26} />}</span>
            <div className="grow">
              <span className="eyebrow">{isSchool ? 'Diploma' : challenge ? 'Desafio do Passaporte' : 'Carimbo do país'}</span>
              <b className="h2" style={{ display: 'block' }}>{stamp?.name || `Carimbo: ${c.name}`}</b>
              <p className="small muted" style={{ marginTop: 4 }}>{isSchool ? (got ? 'Diploma conquistado. Parabéns, você completou a Escola!' : `Prova de ${game.units.flatMap(u => u.lessons).find(l => l.id === challenge)?.exercises.length || 15} perguntas (exige ${PASS}% de acerto) para ganhar o diploma.`) : got ? 'Carimbo conquistado. Está no seu passaporte.' : challenge ? `Prova final de 20 perguntas (exige ${PASS}% de acerto) para conquistar o carimbo.` : `Conclua os ${p.unitTotal} desafios para carimbar o passaporte.`}{best != null && !got ? ` Sua melhor nota: ${best}%.` : ''}</p>
              {!got && <span className="chip line" style={{ marginTop: 10 }}><I.lock /> {p.units < p.unitTotal ? `Complete ${isSchool ? `as ${p.unitTotal} unidades` : `os ${p.unitTotal} desafios`}` : 'Faça a prova final'}</span>}
            </div>
          </div>
          <p className="moderation">Aprecie com moderação</p>
        </div>
      </div>
    </>
  );
}
