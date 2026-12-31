import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getState } from '../game/store.js';
import { buzz, sfx } from '../ui/kit.jsx';
import Mascot, { warmMascots } from './Mascot.jsx';
import { CAST, SCENES, fill, hashPick, lineFor, pick } from './cast.js';

/* Companheiro flutuante: sempre tem um mascote na tela.
   - escolhe personagem e fala pela tela atual (SCENES)
   - reage às respostas da lição pelo evento window 'trovino:mascot'
     detail: { moment: 'intro'|'ok'|'miss'|'combo'|'end', host?, line?, combo?, passed? }
   - toque: pula e solta uma curiosidade; parado muito tempo: cochila */
const SAY_MS = 4600, TAB_SAY_MS = 3400, REACT_MS = 3000, NAP_MS = 45000, CHAT_MS = 28000, CALM_MS = 20000;

const nameOf = () => { try { return getState().profile?.name; } catch { return null; } };

export default function Buddy({ screen, tab, params = {} }) {
  const key = screen === 'main' ? tab : screen;
  const scene = SCENES[key] || SCENES.jornada;
  const inLesson = screen === 'lesson';
  const inLessonRef = useRef(inLesson);
  inLessonRef.current = inLesson;
  const [id, setId] = useState(() => pick(scene.who));
  const [mood, setMood] = useState(scene.mood);
  const [say, setSay] = useState(null); // { text, k, tone }
  const [beat, setBeat] = useState(0);
  const [bottom, setBottom] = useState(null);
  const t = useRef({});
  const base = useRef(scene.mood);
  const live = useRef({ id, mood });
  live.current = { id, mood };

  const clear = k => { clearTimeout(t.current[k]); t.current[k] = null; };
  const later = (k, fn, ms) => { clear(k); t.current[k] = setTimeout(fn, ms); };

  const lastTouch = useRef(0);
  const speak = useCallback((text, tone, ms = inLessonRef.current ? SAY_MS : TAB_SAY_MS) => {
    if (!text) return;
    setSay({ text: fill(text, nameOf()), k: Date.now(), tone });
    later('say', () => setSay(null), ms);
  }, []);

  const react = useCallback((m, ms = REACT_MS) => {
    setMood(m); setBeat(b => b + 1);
    later('mood', () => setMood(base.current), ms);
  }, []);

  /* troca de tela */
  useEffect(() => {
    warmMascots();
    let who = scene.who.length > 1 ? pick(scene.who.filter(w => w !== live.current.id)) : scene.who[0];
    if (inLesson) who = hashPick(params.lessonId || 'review', scene.who);
    let m = scene.mood, line = pick(scene.lines), tone;
    if (screen === 'reward') {
      const passed = params.summary?.passed !== false;
      m = passed ? 'cheer' : 'sad'; tone = passed ? 'ok' : 'no';
      line = lineFor(passed ? 'pass' : 'fail', who);
    }
    base.current = screen === 'reward' ? (m === 'cheer' ? 'happy' : 'sad') : m;
    setId(who); setMood(m); setBeat(b => b + 1); setSay(null);
    later('enter', () => speak(line, tone), inLesson ? 1800 : 700);
    if (screen === 'reward') later('mood', () => setMood(base.current), 2600);
    return () => clear('enter');
  }, [key, params.lessonId]);

  /* reações da lição (e de quem mais quiser chamar) */
  useEffect(() => {
    const on = e => {
      const d = e.detail || {};
      const who = d.host && CAST[d.host] ? d.host : live.current.id;
      if (who !== live.current.id) setId(who);
      const mom = d.moment;
      if (mom === 'ok' || mom === 'combo') { react('cheer'); speak(d.line || lineFor(mom === 'combo' ? 'combo' : 'ok', who), 'ok', REACT_MS + 600); }
      else if (mom === 'miss') { react('sad', REACT_MS + 400); speak(d.line || lineFor('miss', who), 'no', REACT_MS + 900); }
      else if (mom === 'end') { const p = d.passed !== false; react(p ? 'cheer' : 'sad'); speak(d.line || lineFor(p ? 'pass' : 'fail', who), p ? 'ok' : 'no'); }
      else if (mom === 'intro' && d.line) speak(d.line);
      else if (d.line) speak(d.line, undefined);
      if (d.mood) react(d.mood);
    };
    window.addEventListener('trovino:mascot', on);
    window.trovinoMascot = { say: (host, line, mood) => on({ detail: { host, line, mood } }) };
    return () => window.removeEventListener('trovino:mascot', on);
  }, [react, speak]);

  /* cochilo por inatividade + papo de vez em quando */
  useEffect(() => {
    const arm = () => later('nap', () => {
      if (inLesson) return;
      setSay(null); setMood('sleep'); base.current = 'sleep';
    }, NAP_MS);
    const wake = () => {
      if (live.current.mood === 'sleep') { base.current = scene.mood; react('happy', 1800); speak(lineFor('wake')); }
      arm();
    };
    arm();
    const chat = setInterval(() => {
      // papo espontâneo só com a pessoa parada: o balão não cobre o que ela está lendo
      if (inLesson || live.current.mood === 'sleep' || document.hidden || Date.now() - lastTouch.current < CALM_MS) return;
      speak(Math.random() < 0.5 ? pick(scene.lines) : lineFor('poke', live.current.id));
    }, CHAT_MS);
    // fora da lição, rolar ou tocar a tela recolhe o balão
    const hush = () => { lastTouch.current = Date.now(); if (!inLesson) setSay(null); };
    const touch = e => { lastTouch.current = Date.now(); if (!inLesson && !e.target.closest?.('.buddy')) setSay(null); };
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('pointerdown', touch, { passive: true });
    document.addEventListener('scroll', hush, { passive: true, capture: true });
    return () => { window.removeEventListener('pointerdown', wake); window.removeEventListener('pointerdown', touch); document.removeEventListener('scroll', hush, { capture: true }); clearInterval(chat); clear('nap'); };
  }, [key]);

  useEffect(() => () => Object.keys(t.current).forEach(clear), []);

  /* na lição, fica logo acima do rodapé (que muda de altura com a explicação) */
  useEffect(() => {
    if (!inLesson) { setBottom(null); return; }
    const tick = () => {
      const f = document.querySelector('.lesson .lfoot'), app = document.querySelector('.app');
      if (!f || !app) return;
      const v = Math.round(app.getBoundingClientRect().bottom - f.getBoundingClientRect().top + 6);
      setBottom(b => (b === v ? b : v));
    };
    tick();
    const iv = setInterval(tick, 250);
    return () => clearInterval(iv);
  }, [inLesson]);

  const poke = e => {
    e.stopPropagation();
    sfx('pop'); buzz(8);
    if (mood === 'sleep') { base.current = scene.mood; react('happy', 1800); return speak(lineFor('wake')); }
    react(Math.random() < 0.5 ? 'happy' : 'cheer', 1600);
    speak(lineFor('poke', id));
  };

  const reacting = mood === 'cheer' || mood === 'sad' || (inLesson && mood === 'happy');
  const peek = inLesson && !reacting && !say;
  const size = inLesson ? (reacting ? 104 : 74) : screen === 'scan' ? 70 : 82;
  const pos = screen === 'scan' ? 'top' : SUBLESS.has(screen) ? 'corner' : '';
  const tone = say?.tone || (mood === 'cheer' ? 'ok' : mood === 'sad' ? 'no' : '');
  const style = { '--mtint': CAST[id].tint, '--bsz': size + 'px', ...(bottom != null ? { bottom } : {}) };

  return (
    <div className={`buddy ${pos} ${screen === 'main' ? 'tab' : ''} ${peek ? 'peek' : ''} ${tone}`} style={style}>
      <AnimatePresence mode="popLayout">
        {say && (
          <motion.div key={say.k} className="buddy-say" onClick={() => setSay(null)}
            initial={{ opacity: 0, scale: 0.6, x: 20, y: 10 }} animate={{ opacity: 1, scale: 1, x: 0, y: 0 }} exit={{ opacity: 0, scale: 0.8, y: 6 }}
            transition={{ type: 'spring', stiffness: 520, damping: 26 }} style={{ transformOrigin: '100% 100%' }}>
            <small>{CAST[id].name}</small>{say.text}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={id} initial={{ y: 60, opacity: 0, rotate: 12 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ y: 60, opacity: 0, rotate: -12 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}>
          <Mascot id={id} mood={mood} beat={beat} size={size} onClick={poke} rive={inLesson} style={{ transition: 'width 260ms, height 260ms' }} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* telas sem barra de abas: o mascote desce para o canto */
const SUBLESS = new Set(['country', 'unit', 'reader', 'chest', 'reward', 'caderno', 'passaporte', 'adega', 'perfil']);
