import { AnimatePresence, motion } from 'motion/react';
import Slide from '../components/Slide';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ClickSpark from '../bits/ClickSpark.jsx';
import { TYPE_PT, exerciseIndex, img, lessonIndex } from '../game/content.js';
import { titleOf, xpPerHit } from '../game/rules.js';
import { actions, getState } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { BOUNCE, Confetti, EASE, Sheet, buzz, sfx } from '../ui/kit.jsx';
import Exercise from './exercises.jsx';
import { MASCOTS, hostOf, lineOf } from '../game/mascots.js';

const COMBO_WORD = { 3: 'Em chamas!', 5: 'Imparável!', 7: 'Grand Cru!', 10: 'Lendário!' };
/** gancho dos personagens: o overlay animado ouve 'trovino:mascot' (ver src/game/mascots.js) */
const say = (moment, host, line, extra) => window.dispatchEvent(new CustomEvent('trovino:mascot', { detail: { moment, host, line, ...extra } }));

export default function Lesson({ nav, lessonId, review }) {
  const info = lessonIndex[lessonId];
  const isCheckpoint = info?.lesson.kind === 'checkpoint';
  // erros antigos voltam no meio das lições comuns (até 2, com a etiqueta "Erro anterior")
  const revisit = useMemo(() => {
    if (review || isCheckpoint) return [];
    const own = new Set(info.lesson.exercises.map(e => e.id));
    // só da mesma trilha: pergunta de país não aparece no meio da Escola (e vice-versa)
    const here = info.unit.country;
    return getState().wrong.filter(id => !own.has(id) && exerciseIndex[id]?.ex && exerciseIndex[id].unit?.country === here).slice(0, 2);
  }, [lessonId, review]);
  const base = useMemo(() => {
    if (review) return getState().wrong.slice(0, 10).map(id => exerciseIndex[id]?.ex).filter(Boolean);
    const out = [...info.lesson.exercises];
    revisit.forEach((id, k) => out.splice(Math.min(out.length, 2 + k * 3), 0, exerciseIndex[id].ex));
    return out;
  }, [lessonId, review]);
  const old = useMemo(() => new Set(revisit), [revisit]);
  const started = useRef(Date.now());
  const host = useMemo(() => hostOf(review ? null : info?.lesson, review ? { code: 'review' } : info?.unit), [lessonId, review]);
  const introLine = useMemo(() => lineOf(host, 'intro', review ? null : info?.lesson), [host]);
  const face = useMemo(() => {
    const s = getState(), t = titleOf(s.xp), g = s.profile?.g || 'm';
    return img.face(t.stage === 6 ? s.profile?.gala || g : g, t.stage);
  }, []);

  const [queue, setQueue] = useState(() => base.map(ex => ({ ex, key: ex.id + '-0', retry: false })));
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState('answering'); // answering | checked
  const [result, setResult] = useState(null);
  const [ready, setReady] = useState(false);
  const [combo, setCombo] = useState(0);
  const [xp, setXp] = useState(0);
  const [quit, setQuit] = useState(false);
  const [intro, setIntro] = useState(true);
  const t0 = useRef(Date.now()); // minutos de estudo contam nas missões
  const [flash, setFlash] = useState(null); // { k, ok }
  const [flare, setFlare] = useState(null); // { k, n }
  const [flies, setFlies] = useState([]);
  const [boom, setBoom] = useState(0);
  const checker = useRef(null);
  const results = useRef([]);
  const seq = useRef(0);
  const firstCount = base.length;
  const item = queue[at];
  const doneFirst = Math.min(at + (phase === 'checked' ? 1 : 0), queue.length);
  const pct = doneFirst / queue.length;
  const each = review ? 5 : xpPerHit(info?.unit);

  useEffect(() => {
    if (!item) return;
    say('intro', host, introLine, { lessonId });
    const a = setTimeout(() => sfx('clink'), 350);
    const b = setTimeout(() => setIntro(false), 2600);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  const register = useCallback(fn => { checker.current = fn; setReady(!!fn); }, []);

  const settle = useCallback(r => {
    if (phase !== 'answering') return;
    results.current.push({ id: item.ex.id, ok: r.ok });
    const nextCombo = r.ok ? combo + 1 : 0;
    const word = lineOf(host, r.ok ? 'ok' : 'miss', info?.lesson);
    say(r.ok ? 'ok' : 'miss', host, word, { combo: nextCombo });
    setResult({ ...r, word });
    setPhase('checked');
    setCombo(nextCombo);
    setFlash({ k: ++seq.current, ok: r.ok });
    if (r.ok) {
      sfx('ok', nextCombo - 1);
      buzz(nextCombo >= 3 ? [10, 30, 20] : 12);
      // faíscas de XP voam do rodapé até o contador
      const ids = Array.from({ length: 5 }, () => ++seq.current);
      setFlies(f => [...f, ...ids]);
      ids.forEach((id, i) => setTimeout(() => { sfx('tick', i); setXp(v => v + each / 5); setFlies(f => f.filter(x => x !== id)); }, 520 + i * 70));
      if (COMBO_WORD[nextCombo]) {
        setTimeout(() => { setFlare({ k: ++seq.current, n: nextCombo }); sfx('combo', nextCombo); say('combo', host, lineOf(host, 'combo'), { combo: nextCombo }); buzz([20, 40, 20, 40, 60]); setBoom(b => b + 1); }, 380);
        setTimeout(() => setFlare(null), 1900);
      }
    } else {
      sfx('no');
      buzz([30, 40, 30]);
    }
    // lições comuns: quem erra revê a pergunta no fim (a nota considera só a 1ª tentativa)
    if (!r.ok && !isCheckpoint && !item.retry) setQueue(q => [...q, { ex: item.ex, key: item.ex.id + '-r', retry: true }]);
  }, [phase, item, isCheckpoint, combo, each]);

  const verify = () => { if (checker.current) settle(checker.current()); };

  const next = () => {
    if (at + 1 < queue.length) {
      setAt(at + 1);
      setPhase('answering');
      setResult(null);
      setReady(false);
      checker.current = null;
      sfx('swish');
      return;
    }
    const summary = actions.completeLesson(lessonId || 'review', results.current, { review: !!review, revisit, ms: Date.now() - started.current, secs: Math.min(1200, (Date.now() - t0.current) / 1000) });
    say('end', host, lineOf(host, 'end', info?.lesson), { passed: summary.passed, pct: summary.pct });
    sfx(summary.passed ? 'win' : 'fail');
    nav.replace('reward', { summary }, { kind: 'pour', tint: 'gold' });
  };

  if (!item) return (
    <div className="screen center gut" style={{ textAlign: 'center', gap: 16 }}>
      <h2 className="h1">Nada para revisar</h2>
      <p className="body muted">Seus erros aparecem aqui para você tentar de novo.</p>
      <button className="btn ghost" onClick={() => nav.pop()}>Voltar</button>
    </div>
  );

  const hot = combo >= 2;
  return (
    <ClickSpark sparkColor="#c98a2c" sparkSize={8} sparkRadius={20} sparkCount={6} duration={380} style={{ position: 'absolute', inset: 0 }}>
      <div className="screen lesson">
        <div className="paper" />
        <Confetti fire={boom} />
        <AnimatePresence>{flash && <motion.i key={flash.k} className={'lflash ' + (flash.ok ? 'ok' : 'no')} initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.7, ease: 'easeOut' }} />}</AnimatePresence>

        <header className="lhead gut">
          <button className="iconbtn" onClick={() => setQuit(true)} aria-label="Sair da lição"><I.close /></button>
          <div className={'lprog' + (hot ? ' hot' : '')} role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin="0" aria-valuemax="100">
            {queue.map((q, i) => <i key={q.key} className={i < doneFirst ? 'done' : i === at ? 'now' : ''} />)}
          </div>
          <AnimatePresence>
            {hot && (
              <motion.span key="combo" className="combochip" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}>
                <I.flame size={18} fill /><motion.b key={combo} className="num" initial={{ scale: 1.9, y: -4 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 600, damping: 12 }}>{combo}</motion.b>
              </motion.span>
            )}
          </AnimatePresence>
          <motion.span key={'xp' + Math.floor(xp)} className="statchip xpchip" initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 700, damping: 14 }}>
            <I.bolt size={16} fill style={{ color: 'var(--gold)' }} /><b className="num">{Math.round(xp)}</b>
          </motion.span>
        </header>

        <div className={'lbody scroll gut' + (flash && !flash.ok && phase === 'checked' ? ' t-shake' : '')}>
          <AnimatePresence mode="wait">
            <motion.div key={item.key} className="qwrap"
              initial={{ opacity: 0, x: 60, rotate: 2.5, scale: 0.96, filter: 'blur(4px)' }} animate={{ opacity: 1, x: 0, rotate: 0, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, x: -80, rotate: -4, scale: 0.94, filter: 'blur(4px)' }} transition={{ type: 'spring', stiffness: 320, damping: 28 }}>
              <div className="qtag">
                <span className="chip gold"><I.compass /> {TYPE_PT[item.ex.type]}</span>
                {old.has(item.ex.id) && !item.retry && <span className="chip oldmiss"><I.history size={16} /> Erro anterior</span>}
                {item.retry && <span className="chip line">Mais uma chance</span>}
                {isCheckpoint && <span className="chip wine">Prova · {at + 1}/{firstCount}</span>}
              </div>
              <Exercise ex={item.ex} phase={phase} result={result} register={register} submit={settle} />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* faíscas de XP */}
        {flies.map((id, i) => (
          <motion.span key={id} className="xpfly" initial={{ left: '50%', bottom: 150, scale: 0.4, opacity: 0 }} animate={{ left: ['50%', `${30 + ((id * 37) % 45)}%`, '86%'], bottom: [150, 420, 'calc(100% - 46px)'], scale: [0.4, 1.3, 0.6], opacity: [0, 1, 1] }} transition={{ duration: 0.5 + (i % 5) * 0.07, ease: 'easeIn', times: [0, 0.45, 1] }}>
            <I.bolt size={18} fill />
          </motion.span>
        ))}

        {/* sequência de acertos */}
        <AnimatePresence>
          {flare && (
            <motion.div key={flare.k} className="flare" initial={{ opacity: 0, scale: 0.3, rotate: -12 }} animate={{ opacity: 1, scale: 1, rotate: -4 }} exit={{ opacity: 0, scale: 1.5, y: -60, filter: 'blur(6px)' }} transition={{ type: 'spring', stiffness: 420, damping: 13 }}>
              <span className="flare-rays" />
              <span className="flare-n"><I.flame size={38} fill />×{flare.n}</span>
              <b>{COMBO_WORD[flare.n]}</b>
              <small>+{flare.n * 2} XP de sequência</small>
            </motion.div>
          )}
        </AnimatePresence>

        <footer className={'lfoot gut' + (phase === 'answering' && item.ex.type === 'match_pairs' ? ' bare' : '') + (phase === 'checked' ? (result.ok ? ' ok' : ' no') : '')}>
          <AnimatePresence>
            {phase === 'checked' && (
              <motion.div key="fb" className="fb card white" initial={{ y: 60, opacity: 0, scale: 0.94 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 22 }}>
                <motion.span className={'mascot' + (result.ok ? '' : ' bad')} initial={{ scale: 0, rotate: -40 }} animate={result.ok ? { scale: 1, rotate: [0, -10, 10, -6, 0], y: [0, -12, 0, -5, 0] } : { scale: 1, rotate: [0, 8, -8, 5, 0] }} transition={{ duration: 0.8, ease: BOUNCE }}>
                  <img src={face} alt="" draggable={false} />
                  <i>{result.ok ? <I.check size={14} /> : <I.x size={14} />}</i>
                </motion.span>
                <div className="grow">
                  <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span className="col" style={{ minWidth: 0 }}><small className="label fb-host">{MASCOTS[host]?.name}</small><b className="h3">{result.word}</b></span>
                    {result.ok && <span className="chip gold t-pop">+{each} XP</span>}
                  </div>
                  {result.ok && old.has(item.ex.id) && <p className="fb-ans"><span>Agora foi!</span> Essa sai do seu caderno de erros.</p>}
                  {!result.ok && result.answer && <p className="fb-ans"><span>Resposta:</span> {result.answer}</p>}
                  {item.ex.explanation && <p className="fb-exp">{item.ex.explanation}</p>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {phase === 'answering'
            ? item.ex.type !== 'match_pairs' && <button className={'btn' + (ready ? ' ready' : '')} disabled={!ready} onClick={verify}>Confirmar resposta</button>
            : <button className={'btn ' + (result.ok ? 'jade' : 'coral')} onClick={next} autoFocus>{at + 1 < queue.length ? 'Continuar lição' : 'Ver resultado'} <I.arrow size={18} /></button>}
        </footer>

        {/* abertura da lição */}
        <AnimatePresence>
          {intro && (
            <motion.div className="lintro" initial={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.15, filter: 'blur(8px)' }} transition={{ duration: 0.35, ease: EASE }} onClick={() => setIntro(false)}>
              <motion.span className="lintro-face" initial={{ scale: 0, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 13, delay: 0.1 }}><img src={face} alt="" /></motion.span>
              <motion.small initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>{review ? 'Revisão do caderno' : isCheckpoint ? (info.unit.country === 'escola' ? 'Prova da Escola' : 'Desafio do Passaporte') : `Lição ${info.index + 1} · ${info.unit.title}`}</motion.small>
              <motion.b initial={{ opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.32 }}>{review ? 'Hora de acertar as contas' : info.lesson.title}</motion.b>
              {introLine && <motion.p className="lintro-say" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>“{introLine}”</motion.p>}
              <motion.em initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>{queue.length} perguntas · até {queue.length * each} XP</motion.em>
            </motion.div>
          )}
        </AnimatePresence>

        <Sheet open={quit} onClose={() => setQuit(false)}>
          <div className="t-reveal" style={{ paddingBottom: 6 }}>
            <h2 className="h1">Sair da lição?</h2>
            <p className="body" style={{ marginTop: 8 }}>O progresso desta lição não é salvo. A taça fica pela metade.</p>
            <button className="btn" style={{ marginTop: 20 }} onClick={() => setQuit(false)}>Continuar jogando</button>
            <Slide exit style={{ marginTop: 14 }} label="Deslize para sair" busy="Saindo" done="Até já" go={() => { setQuit(false); nav.pop({ kind: 'pour' }); }} />
          </div>
        </Sheet>
      </div>
    </ClickSpark>
  );
}
