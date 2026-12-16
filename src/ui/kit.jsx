import { haptic } from '../game/native.js';
import { AnimatePresence, motion } from 'motion/react';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { I } from './icons.jsx';

export const EASE = [0.22, 1, 0.36, 1];
export const BOUNCE = [0.34, 1.36, 0.64, 1];
export const spring = { type: 'spring', stiffness: 420, damping: 32 };

/* ---------- som e vibração ---------- */
let ctx = null;
let muted = false;
try { muted = localStorage.getItem('trovino3-mute') === '1'; } catch {}
export const isMuted = () => muted;
export const setMuted = m => { muted = m; try { localStorage.setItem('trovino3-mute', m ? '1' : '0'); } catch {} };
/* motor de som: tudo sintetizado na hora (WebAudio), sem arquivos de áudio */
let master = null, noiseBuf = null;
const out = () => {
  if (!master) {
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -14; master.ratio.value = 4;
    master.connect(ctx.destination);
  }
  return master;
};
const tone = (freq, t0, dur, type = 'sine', gain = 0.08, to) => {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + t0;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out());
  o.start(t);
  o.stop(t + dur + 0.02);
};
/* ruído filtrado: sopros, rolha, carimbo, papel */
const noise = (t0, dur, f0, f1, gain = 0.08, q = 1.2, type = 'bandpass') => {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + t0;
  src.buffer = noiseBuf; src.loop = true;
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.04, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out());
  src.start(t);
  src.stop(t + dur + 0.03);
};
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568, 1760];
const note = n => SCALE[Math.max(0, Math.min(SCALE.length - 1, n))];
const SOUNDS = {
  tap: () => { tone(640, 0, 0.05, 'triangle', 0.035, 420); },
  pop: () => { tone(420, 0, 0.09, 'sine', 0.07, 760); },
  swish: () => noise(0, 0.16, 900, 3200, 0.045, 0.8),
  whoosh: () => { noise(0, 0.32, 300, 2600, 0.06, 0.7); tone(180, 0, 0.3, 'sine', 0.02, 420); },
  back: () => noise(0, 0.26, 2400, 320, 0.05, 0.7),
  iris: () => { noise(0, 0.5, 240, 3600, 0.05, 0.9); tone(330, 0.05, 0.45, 'sine', 0.03, 990); },
  sheet: () => { noise(0, 0.18, 500, 1500, 0.04, 0.6); tone(300, 0, 0.12, 'sine', 0.03, 460); },
  flip: () => { noise(0, 0.1, 1800, 4200, 0.05, 1.5); tone(700, 0.04, 0.08, 'triangle', 0.03, 900); },
  /* acerto: rolha estourando + duas notas que sobem a cada acerto seguido */
  ok: (n = 0) => {
    noise(0, 0.07, 1400, 500, 0.12, 2.2); tone(170, 0, 0.09, 'sine', 0.12, 70);
    const k = Math.min(n, 6);
    tone(note(k), 0.06, 0.14, 'triangle', 0.08); tone(note(k + 2), 0.15, 0.3, 'triangle', 0.08);
    tone(note(k + 2) * 2, 0.15, 0.25, 'sine', 0.02);
  },
  no: () => { tone(196, 0, 0.16, 'triangle', 0.09, 150); tone(147, 0.12, 0.26, 'triangle', 0.08, 110); noise(0, 0.1, 300, 120, 0.06, 1, 'lowpass'); },
  combo: (n = 3) => { noise(0, 0.5, 400, 5000, 0.05, 0.6); [0, 2, 4, 5].forEach((k, i) => tone(note(Math.min(n, 5) - 3 + k + 1), i * 0.07, 0.22, 'sawtooth', 0.035)); tone(note(6), 0.3, 0.4, 'triangle', 0.07); },
  tick: (n = 0) => tone(1200 + n * 40, 0, 0.03, 'square', 0.018),
  coin: (n = 0) => { tone(note(4 + (n % 4)), 0, 0.07, 'square', 0.03); tone(note(6 + (n % 4)), 0.05, 0.16, 'square', 0.03); },
  star: (n = 0) => { tone(note(3 + n * 2), 0, 0.5, 'triangle', 0.09); tone(note(3 + n * 2) * 2, 0.02, 0.4, 'sine', 0.04); noise(0, 0.12, 5000, 9000, 0.03, 3); },
  win: () => { [0, 2, 4, 5].forEach((k, i) => tone(note(k), i * 0.1, 0.32, 'triangle', 0.08)); [0, 2, 4].forEach(k => tone(note(k + 3), 0.42, 0.7, 'triangle', 0.05)); noise(0.4, 0.5, 4000, 9000, 0.025, 2); },
  fail: () => { [4, 3, 1, 0].forEach((k, i) => tone(note(k) / 2, i * 0.13, 0.3, 'triangle', 0.07)); },
  levelup: () => { [0, 2, 4, 5, 7, 9].forEach((k, i) => tone(note(k), i * 0.075, 0.34, 'triangle', 0.07)); [5, 7, 9].forEach(k => tone(note(k), 0.5, 0.9, 'sine', 0.05)); noise(0.45, 0.8, 3000, 10000, 0.03, 1.5); },
  unlock: () => { tone(880, 0, 0.1, 'square', 0.03); tone(1320, 0.08, 0.1, 'square', 0.03); tone(1760, 0.16, 0.35, 'triangle', 0.06); noise(0.16, 0.3, 6000, 10000, 0.02, 3); },
  stamp: () => { noise(0, 0.09, 900, 150, 0.2, 0.9, 'lowpass'); tone(95, 0, 0.2, 'sine', 0.2, 45); tone(60, 0.02, 0.25, 'sine', 0.12); },
  clink: () => { tone(2093, 0, 0.9, 'sine', 0.05); tone(2637, 0.01, 0.7, 'sine', 0.035); tone(3520, 0.02, 0.5, 'sine', 0.02); noise(0, 0.03, 6000, 9000, 0.05, 4); },
  pour: () => { noise(0, 0.6, 500, 1400, 0.05, 3); tone(320, 0, 0.55, 'sine', 0.03, 620); tone(480, 0.12, 0.5, 'sine', 0.025, 820); },
  drop: () => { tone(900, 0, 0.12, 'sine', 0.06, 300); },
  chest: () => { noise(0, 0.25, 300, 2000, 0.07, 1); [3, 4, 5, 7, 8, 9].forEach((k, i) => tone(note(k), 0.12 + i * 0.06, 0.4, 'triangle', 0.06)); noise(0.3, 0.7, 5000, 10000, 0.03, 2); },
  shake: (n = 1) => { noise(0, 0.12, 200 + n * 80, 900, 0.1, 1.2); tone(120 + n * 30, 0, 0.12, 'square', 0.04, 80); }
};
/* iPhone: o Safari/WKWebView só libera o áudio dentro de um toque, trata o WebAudio como som
   "ambiente" (silenciado pela chave lateral) e suspende o contexto ao trocar de app. Por isso:
   1) pedimos a sessão de áudio "playback" (Safari 16.4+), que toca mesmo no modo silencioso;
   2) destravamos o contexto no primeiro toque, tocando um buffer mudo;
   3) retomamos o contexto sempre que o app volta ou ele fica "suspended"/"interrupted". */
const getCtx = () => {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
  }
  if (ctx.state !== 'running') { try { ctx.resume(); } catch {} }
  return ctx;
};
let unlocked = false;
const unlock = () => {
  const c = getCtx();
  if (!c) return;
  try {
    const b = c.createBuffer(1, 1, 22050), src = c.createBufferSource();
    src.buffer = b; src.connect(c.destination); src.start(0);
  } catch {}
  if (c.state === 'running') {
    unlocked = true;
    ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach(e => window.removeEventListener(e, unlock, true));
  }
};
if (typeof window !== 'undefined') {
  ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach(e => window.addEventListener(e, unlock, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') { unlocked = false; ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach(e => window.addEventListener(e, unlock, { capture: true, passive: true })); try { ctx.resume(); } catch {} } });
}
/* no app do iPhone, os momentos-chave também vibram (acerto, erro, conquista) */
const HAPTIC = { ok: 'success', no: 'error', win: 'success', levelup: 'success', combo: 'heavy', fail: 'warning', unlock: 'medium', tap: 'select', stamp: 'heavy' };
export const sfx = (name, n) => {
  if (window.__trovinoNative && HAPTIC[name]) haptic(HAPTIC[name]);
  if (muted) return;
  try {
    const c = getCtx();
    if (!c) return;
    const play = () => SOUNDS[name]?.(n);
    if (c.state === 'running') play();
    else c.resume().then(() => { if (c.state === 'running') play(); }).catch(() => {});
  } catch {}
};
/* vibração: no app do iPhone usa o Taptic Engine (navigator.vibrate não existe no iOS) */
export const buzz = ms => {
  if (window.__trovinoNative) {
    const total = Array.isArray(ms) ? ms.reduce((a, b) => a + b, 0) : ms || 0;
    return haptic(Array.isArray(ms) && ms.length > 2 ? 'success' : total >= 40 ? 'heavy' : total >= 15 ? 'medium' : 'light');
  }
  try { navigator.vibrate?.(ms); } catch {}
};

/* ---------- anel de progresso ---------- */
export function Ring({ pct = 0, size = 64, stroke = 6, children, color }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle className="trk" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
        <circle className="val" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, pct)))} style={color ? { stroke: color } : null} />
      </svg>
      <div className="in">{children}</div>
    </div>
  );
}

export const Tube = ({ pct, gold, style }) => (
  <div className={'tube' + (gold ? ' gold' : '')} style={style}><i style={{ width: `${Math.max(0, Math.min(1, pct)) * 100}%` }} /></div>
);

/* ---------- folha inferior (panel reveal) ---------- */
export function Sheet({ open, onClose, children }) {
  useEffect(() => { if (open) sfx('sheet'); }, [open]);
  // folha aberta: a barra de baixo e o mascote saem da frente (senão cobrem o fim da folha)
  useEffect(() => {
    if (!open) return;
    const h = document.documentElement;
    h.dataset.sheets = String((+h.dataset.sheets || 0) + 1);
    h.classList.add('sheet-open');
    return () => { const n = (+h.dataset.sheets || 1) - 1; h.dataset.sheets = String(n); if (!n) h.classList.remove('sheet-open'); };
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="sheet-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose} />
          <motion.div
            className="sheet" role="dialog" aria-modal="true"
            initial={{ y: '100%', filter: 'blur(2px)' }} animate={{ y: 0, filter: 'blur(0px)' }} exit={{ y: '100%', filter: 'blur(2px)' }}
            transition={{ duration: 0.4, ease: EASE }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose(); }}
          >
            <div className="grip" />
            <div className="sheet-body">{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ---------- toasts ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastHost({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback(t => {
    const id = Math.random().toString(36).slice(2);
    setItems(xs => [...xs.slice(-2), { id, ...t }]);
    sfx('drop');
    setTimeout(() => setItems(xs => xs.filter(x => x.id !== id)), t.ms || 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        <AnimatePresence>
          {items.map(t => (
            <motion.div key={t.id} className="toast" layout
              initial={{ opacity: 0, y: -16, scale: 0.97, filter: 'blur(2px)' }} animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10, scale: 0.97, filter: 'blur(2px)' }}
              transition={{ duration: 0.35, ease: EASE }}>
              {t.img ? <img src={t.img} alt="" /> : <span className="tico">{t.icon || <I.sparkle size={18} />}</span>}
              <span>{t.kicker && <small>{t.kicker}</small>}{t.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- transição de "servir": o vinho sobe, cobre a tela e escoa ---------- */
const PourCtx = createContext(async fn => fn());
export const usePour = () => useContext(PourCtx);
export function PourHost({ children }) {
  const [phase, setPhase] = useState('idle'); // idle | in | out
  const [tint, setTint] = useState('wine');
  const busy = useRef(false);
  const run = useCallback(async (swap, color = 'wine') => {
    if (busy.current) return swap();
    busy.current = true;
    setTint(color);
    setPhase('in');
    sfx('pour');
    await new Promise(r => setTimeout(r, 560));
    await swap();
    await new Promise(r => setTimeout(r, 90));
    setPhase('out');
    await new Promise(r => setTimeout(r, 620));
    setPhase('idle');
    busy.current = false;
  }, []);
  return (
    <PourCtx.Provider value={run}>
      {children}
      {phase !== 'idle' && (
        <div className={`pour pour-${phase} pour-${tint}`} aria-hidden="true">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="pour-wave w1"><path d="M0 60 C150 10 300 110 450 60 S750 10 900 60 S1100 100 1200 60 V120 H0z" /></svg>
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="pour-wave w2"><path d="M0 70 C200 110 320 20 520 66 S820 110 980 54 S1140 30 1200 70 V120 H0z" /></svg>
          <div className="pour-body"><i /><i /><i /><i /><i /><i /></div>
        </div>
      )}
    </PourCtx.Provider>
  );
}

/* ---------- confete dourado (canvas) ---------- */
export function Confetti({ fire = 0, colors = ['#5b132b', '#c98a2c', '#ffb958', '#a44a32', '#db7991', '#55682e'] }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!fire) return;
    const cv = ref.current;
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = (cv.width = cv.clientWidth * dpr), H = (cv.height = cv.clientHeight * dpr);
    const g = cv.getContext('2d');
    const ps = Array.from({ length: 110 }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 3.4, v = (5 + Math.random() * 12) * dpr;
      return { x: W / 2, y: H * 0.16, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: (4 + Math.random() * 6) * dpr, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: colors[i % colors.length], life: 1, shape: i % 3 };
    });
    let raf = 0, last = performance.now();
    const tick = now => {
      const dt = Math.min(32, now - last) / 16.7;
      last = now;
      g.clearRect(0, 0, W, H);
      let alive = false;
      for (const p of ps) {
        p.vy += 0.42 * dpr * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= 0.0085 * dt;
        if (p.life <= 0 || p.y > H + 40) continue;
        alive = true;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.min(1, p.life * 2.2); g.fillStyle = p.c;
        if (p.shape === 0) g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        else if (p.shape === 1) { g.beginPath(); g.arc(0, 0, p.s / 2.6, 0, 6.3); g.fill(); }
        else { g.beginPath(); g.moveTo(0, -p.s / 2); g.lineTo(p.s / 2, p.s / 2); g.lineTo(-p.s / 2, p.s / 2); g.fill(); }
        g.restore();
      }
      if (alive) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fire]);
  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 70 }} aria-hidden="true" />;
}

/* ---------- número com pop por dígito (number pop-in do transitions.dev) ---------- */
export function PopNumber({ value, className }) {
  const str = String(value);
  return (
    <span className={'popnum ' + (className || '')} aria-label={str}>
      {str.split('').map((ch, i) => (
        <span key={i + ch} className="popdigit" style={{ '--digit-i': i }} aria-hidden="true">{ch}</span>
      ))}
    </span>
  );
}

/* imagem que entra com desfoque quando carrega */
export function Img({ src, alt = '', className, style, ...rest }) {
  const [ok, setOk] = useState(false);
  return <img src={src} alt={alt} className={className} style={{ opacity: ok ? 1 : 0, filter: ok ? 'none' : 'blur(8px)', transition: 'opacity 400ms var(--ease-smooth-out), filter 400ms var(--ease-smooth-out)', ...style }} onLoad={() => setOk(true)} draggable={false} {...rest} />;
}
