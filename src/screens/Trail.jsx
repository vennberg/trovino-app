import { motion } from 'motion/react';
import { useRef, useState } from 'react';
import { FLAG, SCHOOL, SOON_NAMES, countries, countryBySlug, game, img, school, unitsOf } from '../game/content.js';
import { atlasOpen, countryProgress, countryUnlocked, lessonDone, lessonUnlocked, levelProgress, markEarned, nextLesson, titleOf, today, unitProgress } from '../game/rules.js';
import { actions, useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { Mark } from '../ui/brand.jsx';
import { EASE, Img, Sheet, Tube, sfx, useToast } from '../ui/kit.jsx';

import { TabBar } from './Home.jsx';

const OFF = [0, -70, 70, -70, 70, 0, -70];
const STEP = 154;

export default function Trail({ nav }) {
  const s = useGame();
  const toast = useToast();
  const [pick, setPick] = useState(false);
  const atlasRef = useRef(null);
  const atlas = atlasOpen(s);
  const LOCKED = school.gate ? `Passe na Prova do básico da ${school.name} para abrir os países.` : `Termine a unidade 1 da ${school.name} (${unitsOf(SCHOOL)[0]?.title}) para abrir os países.`;
  const next = nextLesson(s);
  const unit = next?.unit || game.units[game.units.length - 1];
  const us = unitsOf(unit.country), ui = us.indexOf(unit), up = unitProgress(s, unit), co = countryBySlug[unit.country];
  const visa = game.marks.find(m => m.kind === 'visa' && m.unit === unit.code);
  const earned = game.marks.filter(m => markEarned(s, m)).length;
  const dailyDone = s.daily === today();
  const heroStage = titleOf(s.xp).stage, heroG = heroStage === 6 ? s.profile.gala || s.profile.g : s.profile.g;

  // nós da trilha: lições da unidade + baú + visto/prova
  const nodes = unit.lessons.map((l, i) => ({ k: 'lesson', l, i, done: lessonDone(s, l.id), open: lessonUnlocked(s, unit, i) }));
  nodes.push({ k: 'chest' });
  if (visa) nodes.push({ k: 'visa' });
  const now = nodes.findIndex(n => n.k === 'lesson' && n.open && !n.done);
  const pts = nodes.map((_, i) => ({ x: 180 + OFF[i % OFF.length], y: 96 + i * STEP }));
  const path = pts.map((p, i) => (i ? `C ${pts[i - 1].x} ${pts[i - 1].y + STEP / 2}, ${p.x} ${p.y - STEP / 2}, ${p.x} ${p.y}` : `M ${p.x} ${p.y}`)).join(' ');
  const play = (l, e) => { sfx('tap'); nav.push('lesson', { lessonId: l.id }, { kind: 'pour' }); };

  return (
    <>
      <div className="paper" />
      <TabBar nav={nav} kicker={`${FLAG[unit.country]} ${co.name}`} title="Trilha" />
      <div className="scroll pad-dock">
        <section className="gut" style={{ paddingTop: 12 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <button className="regionpick" onClick={() => { sfx('tap'); setPick(true); }}>
              <span style={{ fontSize: 20 }}>{FLAG[unit.country]}</span>
              <span className="col" style={{ alignItems: 'flex-start' }}><span className="eyebrow" style={{ fontSize: 10 }}>Trilha ativa</span><b className="h2 row" style={{ gap: 2 }}>{co.name}<I.more size={18} style={{ color: 'var(--outline)' }} /></b></span>
            </button>
            <span className="chip"><I.compass /> Unidade {ui + 1} / {us.length}</span>
          </div>
          <div className="row" style={{ gap: 8, marginTop: 10 }}>
            <button className="chip line" onClick={e => nav.push('country', { slug: unit.country }, { kind: 'iris', event: e })}><I.map size={14} /> Ver todas as unidades</button>
            <button className="chip gold" onClick={() => { sfx('tap'); if (!atlas) toast({ icon: <I.lock size={18} />, kicker: 'Países', text: LOCKED }); atlasRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}><I.globe size={14} /> Explorar países</button>
          </div>
          <button className="card wine scancta" onClick={e => { sfx('tap'); nav.push('scan', {}, { kind: 'iris', event: e }); }}>
            <span className="token gold"><I.camera size={24} fill /></span>
            <span className="grow"><b>Ler um rótulo</b><span>{(s.scans || []).length ? `${s.scans.length} ${s.scans.length === 1 ? 'vinho na sua lista' : 'vinhos na sua lista'}` : 'Fotografe a garrafa e descubra o vinho'}</span></span>
            <I.arrow size={22} />
          </button>
          <div className="card flat streakrow">
            <span className="token"><I.flame size={24} /></span>
            <span className="grow"><b className="label" style={{ color: 'var(--ink)' }}>Chama do Sommelier</b><span className="small muted" style={{ display: 'block' }}>{s.streak.count > 1 ? `${s.streak.count} dias de exploração contínua` : s.streak.count === 1 ? 'Primeiro dia de exploração' : 'Jogue hoje para acender a chama'}</span></span>
            <span className={'chip line streakchip' + (dailyDone ? ' won' : '')}>{dailyDone ? <I.gift size={14} /> : <I.lock size={14} />}{dailyDone ? 'Baú ganho' : '1 lição p/ baú'}</span>
          </div>
        </section>

        {next && (
          <motion.section className="gut" style={{ marginTop: 14 }} initial={{ opacity: 0, y: 24, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.5, delay: 0.08, ease: EASE }}>
            <div className="card mission">
              <Img className="mission-wm" src={img.map(unit.map, true)} alt="" />
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <div className="grow">
                  <span className="eyebrow row" style={{ gap: 6 }}><i className="dotmark gold" /> Missão principal</span>
                  <h2 className="h1" style={{ marginTop: 4 }}>{next.lesson.title}</h2>
                  {next.lesson.objective && <p className="small muted clamp2" style={{ marginTop: 4 }}>{next.lesson.objective}</p>}
                </div>
                <I.terrain size={28} style={{ color: 'var(--wine-tint)' }} />
              </div>
              <div className="chips" style={{ margin: '14px 0 18px' }}>
                <span className="chip"><I.clock /> {next.lesson.minutes} min</span>
                <span className="chip gold"><I.cellar /> +{next.lesson.exercises.length * 10 + next.lesson.xp} XP</span>
                <span className="chip plain">🍇 {unit.title}</span>
              </div>
              <button className="btn" onClick={e => play(next.lesson, e)}><I.playc /> {s.stats.total ? 'Continuar expedição' : 'Começar expedição'} <I.arrow size={18} /></button>
            </div>
          </motion.section>
        )}

        <section className="gut" style={{ marginTop: 26 }}>
          <div className="sechead">
            <span className="row" style={{ gap: 8, minWidth: 0 }}><I.map size={20} style={{ color: 'var(--gold)' }} /><h3 className="h2 ell">{unit.title}</h3></span>
            <button className="linkbtn" style={{ padding: 4 }} onClick={e => nav.push('unit', { code: unit.code }, { kind: 'iris', event: e })}>Ver mapa</button>
          </div>
          <div className="trail" style={{ height: nodes.length * STEP + 60 }}>
            <svg viewBox={`0 0 360 ${nodes.length * STEP + 60}`} preserveAspectRatio="xMidYMin meet" aria-hidden="true"><path d={path} /></svg>
            {nodes.map((n, i) => {
              const style = { left: `calc(50% + ${OFF[i % OFF.length]}px)`, top: pts[i].y };
              const anim = { initial: { opacity: 0, scale: 0.5 }, whileInView: { opacity: 1, scale: 1 }, viewport: { once: true }, transition: { type: 'spring', stiffness: 380, damping: 20, delay: 0.05 } };
              if (n.k === 'lesson') {
                const isNow = i === now, boss = n.l.kind === 'checkpoint';
                return (
                  <motion.button key={n.l.id} className={'tnode' + (n.done ? ' done' : isNow ? ' now' : ' locked') + (boss ? ' boss' : '')} style={style} {...anim}
                    onClick={e => (n.open ? play(n.l, e) : toast({ icon: <I.lock size={18} />, text: 'Termine a lição anterior primeiro.' }))} aria-label={`${n.l.title}${n.done ? ', concluída' : isNow ? ', agora' : ', bloqueada'}`}>
                    <span className="tnode-tok">
                      {isNow && <><i className="halo" /><span className="tnode-now">Agora</span><img className={'tnode-hero' + (OFF[i % OFF.length] < 0 ? ' right' : '')} src={img.char(heroG, heroStage)} alt="" draggable={false} /></>}
                      {n.done ? <I.checkc size={28} /> : isNow ? (boss ? <I.passport size={30} /> : <I.nav size={30} />) : <I.lock size={24} />}
                      {n.done && s.lessons[n.l.id]?.perfect && <span className="tnode-stars"><I.star size={12} /><I.star size={12} /><I.star size={12} /></span>}
                    </span>
                    <b>{i + 1}. {n.l.title}</b>
                    <small>{n.done ? 'Concluído' : isNow ? 'Em progresso' : 'Bloqueado'}</small>
                  </motion.button>
                );
              }
              if (n.k === 'chest') return (
                <motion.button key="chest" className={'tnode chest' + (up.complete ? ' done' : '')} style={style} {...anim}
                  onClick={e => (s.chests > 0 ? nav.push('chest', {}, { kind: 'iris', event: e }) : toast({ kicker: 'Baú da unidade', text: up.complete ? 'Este baú já foi para a sua adega.' : 'Conclua as lições desta unidade para ganhar o baú.' }))}>
                  <span className="tnode-tok"><I.gift size={30} fill />{s.chests > 0 && <i className="ping" />}</span>
                  <b>Baú da unidade</b><small>Carta de vinho</small>
                </motion.button>
              );
              return (
                <motion.div key="visa" className={'tnode visa' + (markEarned(s, visa) ? ' done' : '')} style={style} {...anim}>
                  <span className="tnode-tok"><span><I.passport size={32} /></span><i className="tnode-cap">Visto final</i></span>
                  <b className="h3">{visa.name}</b><small>{markEarned(s, visa) ? 'Homologado' : 'Conclua a unidade'}</small>
                </motion.div>
              );
            })}
          </div>
        </section>

        <section className="gut" style={{ marginTop: 18 }}>
          <div className="card passcard">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="row" style={{ gap: 8 }}><I.verifiedUser size={22} style={{ color: 'var(--wine)' }} /><b className="h2">Passaporte do Viajante</b></span>
              <span className="chip gold">{earned} de {game.marks.length}</span>
            </div>
            <p className="small muted">{visa && !markEarned(s, visa) ? `Complete esta unidade para estampar o ${visa.name.toLowerCase()}.` : 'Um visto por região, um carimbo por país.'}</p>
            <Tube pct={earned / game.marks.length} />
            <button className="linkbtn row" style={{ alignSelf: 'flex-end', padding: '6px 0 0', gap: 2 }} onClick={() => nav.push('passaporte')}>Ver passaporte <I.chevron size={16} /></button>
          </div>
        </section>

        <section style={{ marginTop: 26, scrollMarginTop: 70 }} ref={atlasRef}>
          <div className="gut sechead">
            <span className="row" style={{ gap: 8 }}><I.globe size={20} style={{ color: 'var(--gold)' }} /><h3 className="h2">Atlas do vinho</h3></span>
            <span className="label" style={{ color: 'var(--outline)' }}>{countries.filter(c => countryProgress(s, c.slug).complete).length} de 11 países</span>
          </div>
          <motion.div className="atlas" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, ease: EASE }}>
            <Img className="atlas-map" src={img.map('world')} alt="Mapa-múndi ilustrado do vinho" />
            <span className="atlas-banner">Atlas do Vinho</span>
            {game.soon.map(c => (
              <button key={c.slug} className="soon" style={{ left: `${c.x}%`, top: `${c.y}%` }} onClick={() => toast({ kicker: 'Em breve', text: `${SOON_NAMES[c.slug]} entra em uma próxima safra.` })} aria-label={`${SOON_NAMES[c.slug]}, em breve`}><i /></button>
            ))}
            {game.world.spots.map(c => {
              const open = countryUnlocked(s, c.slug), p = countryProgress(s, c.slug), cc = countryBySlug[c.slug];
              return (
                <button key={c.slug} className={'spot' + (open ? '' : ' locked') + (p.complete ? ' done' : '')} style={{ left: `${c.x}%`, top: `${c.y}%` }}
                  onClick={e => { if (open) { sfx('tap'); nav.push('country', { slug: c.slug }, { kind: 'iris', event: e }); } else toast({ icon: <I.lock size={18} />, kicker: cc.name, text: LOCKED }); }}
                  aria-label={`${cc.name}${open ? '' : ', bloqueado'}`}>
                  {open && !p.complete && <i className="halo" />}
                  <span className="core">{open ? (p.complete ? <I.check size={18} /> : <I.nav size={16} />) : <I.lock size={15} />}</span>
                  <span className={'tag' + (c.slug === 'cl' ? ' left' : '')}>{cc.name}</span>
                </button>
              );
            })}
          </motion.div>
          <p className="small muted gut" style={{ marginTop: 10 }}>{atlas ? 'Toque num país para conhecer suas regiões, uvas e vinícolas. Cada país tem a sua trilha e o seu carimbo.' : LOCKED}</p>
        </section>
        <p className="moderation">Aprecie com moderação</p>

        <Sheet open={pick} onClose={() => setPick(false)}>
          <div className="t-reveal" style={{ paddingBottom: 6 }}>
            <h2 className="h1">Escolha a trilha</h2>
            <p className="small muted" style={{ marginTop: 6 }}>Comece pela {school.name}. Os países abrem quando você passar na Prova do básico.</p>
            <div className="col" style={{ gap: 10, marginTop: 16 }}>
              {[school, ...countries].map(c => {
                const open = countryUnlocked(s, c.slug), p = countryProgress(s, c.slug), on = c.slug === unit.country;
                return (
                  <button key={c.slug} className={'card flat trackrow' + (on ? ' on' : '') + (open ? '' : ' locked')}
                    onClick={() => { if (!open) return toast({ icon: <I.lock size={18} />, text: LOCKED }); sfx('tap'); actions.setTrack(c.slug); setPick(false); }}>
                    <span style={{ fontSize: 24 }}>{FLAG[c.slug]}</span>
                    <span className="grow" style={{ textAlign: 'left' }}><b className="h3" style={{ display: 'block' }}>{c.name}</b><span className="small muted">{open ? `${p.units} de ${p.unitTotal} unidades` : 'Bloqueado'}</span></span>
                    {open ? (on ? <I.check size={20} /> : <I.chevron size={18} />) : <I.lock size={18} />}
                  </button>
                );
              })}
            </div>
          </div>
        </Sheet>
      </div>
    </>
  );
}
