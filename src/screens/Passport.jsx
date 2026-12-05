import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { FLAG, countries, game, unitByCode } from '../game/content.js';
import { PASS, countryProgress, countryUnlocked, markEarned, titleName, titleOf, unitProgress, unitUnlocked } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE, Tube, sfx } from '../ui/kit.jsx';
import { TabBar } from './Home.jsx';
import { PassportCard } from './Onboarding.jsx';
import { FallbackVisa } from './Reward.jsx';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const REPUBLIC = { ar: 'República Argentina', br: 'República Federativa do Brasil', cl: 'República do Chile' };
const fmt = d => (d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, '') : '');

export default function Passport({ nav }) {
  const s = useGame();
  const t = titleOf(s.xp), g = s.profile.g;
  const firstOpen = [...countries].reverse().find(c => countryUnlocked(s, c.slug) && !countryProgress(s, c.slug).complete) || countries[0];
  const [sel, setSel] = useState(firstOpen.slug);
  const earned = game.marks.filter(m => markEarned(s, m));
  const c = countries.find(x => x.slug === sel);
  const p = countryProgress(s, sel), open = countryUnlocked(s, sel);
  const stamp = game.marks.find(m => m.kind === 'stamp' && m.country === sel);
  const visas = game.marks.filter(m => m.kind === 'visa' && m.country === sel);
  const got = markEarned(s, stamp);
  const best = c.challenge ? s.lessons[c.challenge.lesson]?.best : null;

  return (
    <>
      <div className="paper" />
      <TabBar nav={nav} kicker="Expedição Trovino" title="Passaporte" />
      <div className="scroll pad-dock">
        <header className="gut row t-reveal" style={{ paddingTop: 14, justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div><span className="eyebrow">Documento diplomático</span><h1 className="h1">Passaporte Consular de Terroirs</h1></div>
        </header>

        <motion.div className="gut" style={{ marginTop: 14, perspective: 900 }} initial={{ opacity: 0, rotateX: 25, y: 20 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
          <PassportCard name={s.profile.name} g={t.stage === 6 ? s.profile.gala || g : g} stage={t.stage} title={`${titleName(s.xp, g)} · título ${t.stage} de 6`}>
            <div className="pcard-stats">
              <span><b className="num">{countries.filter(x => countryProgress(s, x.slug).complete).length} / {countries.length}</b><small>Países carimbados</small></span>
              <span><b className="num">{earned.filter(m => m.kind === 'visa').length} / {game.marks.filter(m => m.kind === 'visa').length}</b><small>Vistos regionais</small></span>
              <span><b className="num">{Object.keys(s.badges).length}</b><small>Selos coletados</small></span>
            </div>
          </PassportCard>
        </motion.div>

        <div className="gut sechead" style={{ marginTop: 22 }}><span className="label">Caderno de vistos</span><span className="label" style={{ color: 'var(--outline)' }}>Folhas 1 a {countries.length}</span></div>
        <div className="filters" role="tablist" style={{ marginTop: 0 }}>
          {countries.map((x, i) => {
            const o = countryUnlocked(s, x.slug);
            return <button key={x.slug} role="tab" aria-selected={sel === x.slug} className={'chip' + (sel === x.slug ? ' wine' : ' line')} onClick={() => { setSel(x.slug); sfx('tap'); }}>{o ? <I.book /> : <I.lock />} Página {i + 1}: {x.name}</button>;
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.section key={sel} className="gut" style={{ marginTop: 14 }} initial={{ opacity: 0, x: 8, filter: 'blur(3px)' }} animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, x: -8, filter: 'blur(3px)' }} transition={{ duration: 0.25, ease: EASE }}>
            <div className={'card flat ppanel' + (open ? '' : ' closed')}>
              <div className="row"><I.flag size={22} style={{ color: 'var(--wine)' }} /><div className="grow"><b className="h2">{FLAG[sel]} {REPUBLIC[sel]}</b><span className="small muted" style={{ display: 'block' }}>{c.spots.map(r => r.name).join(' · ')}</span></div></div>

              <div className="card white stamprow">
                <span className={'stampslot' + (got ? ' got' : '')}>{got && stamp.artInk ? <motion.img src={stamp.artInk} alt={stamp.name} initial={{ scale: 1.5, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 0.95, rotate: -8 }} transition={{ duration: 0.5, ease: EASE }} /> : <I.seal size={28} />}</span>
                <div className="grow">
                  <span className="eyebrow">Grande carimbo nacional</span>
                  <b className="h2" style={{ display: 'block' }}>{c.challenge ? 'Desafio do Passaporte' : 'Carimbo do país'}</b>
                  <span className="small muted">{p.units} de {p.unitTotal} unidades concluídas{got ? ` · ${fmt(s.marks[stamp.id])}` : ''}</span>
                  <Tube pct={p.pct} style={{ marginTop: 8, height: 8 }} />
                  {!got && c.challenge && <span className="small muted" style={{ display: 'block', marginTop: 6 }}>{best != null ? `Melhor nota na prova: ${best}%. ` : ''}Prova final exige {PASS}%.</span>}
                </div>
              </div>

              <div className="sechead" style={{ margin: '4px 0 0' }}><span className="label">Vistos regionais</span><span className="label" style={{ color: 'var(--gold-ink)' }}>{visas.filter(v => markEarned(s, v)).length} homologados</span></div>
              <div className="visagrid">
                {visas.map((v, i) => {
                  const ok = markEarned(s, v), u = v.unit && unitByCode[v.unit];
                  const doing = !ok && u && unitUnlocked(s, u) && unitProgress(s, u).done > 0;
                  const name = v.name.replace(/^Visto\s*(de|da|do)?\s*/i, '');
                  return (
                    <div key={v.id} className={'card white visa' + (ok ? ' ok' : doing ? ' doing' : ' locked')}>
                      <span className="row" style={{ justifyContent: 'space-between' }}><span className="label" style={{ color: 'var(--outline)' }}>Visto {ROMAN[i]}</span>{ok ? <span className="token wine" style={{ width: 22, height: 22 }}><I.check size={14} /></span> : doing ? <span className="chip amber" style={{ padding: '3px 6px', fontSize: 9 }}>Ativo</span> : <I.lock size={16} style={{ color: 'var(--outline)' }} />}</span>
                      <span className="visa-art">{ok ? (v.artInk ? <motion.img src={v.artInk} alt={v.name} initial={{ scale: 1.4, opacity: 0 }} whileInView={{ scale: 1, opacity: 0.95 }} viewport={{ once: true }} transition={{ duration: 0.45, delay: i * 0.06, ease: EASE }} style={{ rotate: [-5, 4, -3, 5][i % 4] }} /> : <span style={{ color: 'var(--wine)', width: '100%', rotate: '-4deg' }}><FallbackVisa name={v.name} /></span>) : <span className="token plain"><I.landscape size={22} /></span>}</span>
                      <b>{name}</b>
                      <span className="visa-status">{ok ? 'Homologado' : doing ? 'Em curso' : 'Bloqueado'}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {open && !got && (
              <div className="card white nextgoal">
                <span className="eyebrow row" style={{ gap: 6 }}><i className="dotmark" /> Próxima grande conquista</span>
                <div className="row" style={{ alignItems: 'flex-start' }}><span className="token" style={{ borderRadius: 12 }}><I.shield size={22} /></span><div className="grow"><b className="h2">{stamp.name}</b><p className="small muted" style={{ marginTop: 4 }}>{c.challenge ? `Complete as ${p.unitTotal} unidades e obtenha ${PASS}% ou mais na prova de 20 perguntas.` : `Complete as ${p.unitTotal} unidades da expedição.`}</p></div></div>
                <button className="btn" onClick={e => nav.push('country', { slug: sel }, { kind: 'iris', event: e })}><I.compass /> Acessar trilha de estudos</button>
              </div>
            )}
            {!open && <p className="note" style={{ marginTop: 14 }}><I.lock size={20} /><span>{sel === 'br' ? 'Conclua a Argentina e passe no Desafio do Passaporte para abrir esta página.' : 'Conclua o Brasil para abrir esta página.'}</span></p>}
          </motion.section>
        </AnimatePresence>
        <p className="moderation">Aprecie com moderação. Conteúdo educacional exclusivo para maiores de 18 anos.</p>
      </div>
    </>
  );
}
