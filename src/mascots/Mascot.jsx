import { lazy, Suspense, useState } from 'react';
import { CAST, poseFor, src } from './cast.js';
import './mascots.css';

/* Rive: só os humores que os arquivos .riv sabem fazer; o resto continua com as imagens */
const RiveMascot = lazy(() => import('./RiveMascot.jsx'));
const RIVE_MOODS = new Set(['idle', 'peek', 'happy', 'cheer', 'sad']);
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Um mascote animado. mood: idle | happy | cheer | sad | think | sleep | walk | peek
   `beat` muda a cada reação para reiniciar a animação. */
export default function Mascot({ id = 'uva', mood = 'idle', size = 96, beat = 0, onClick, className = '', style, rive = false }) {
  const c = CAST[id] || CAST.uva;
  const pose = poseFor(id, mood === 'peek' ? 'idle' : mood);
  const [rvFail, setRvFail] = useState(false);
  const rv = rive && !rvFail && CAST[id] && RIVE_MOODS.has(mood) && !calm();
  const img = <img src={src(id, pose)} alt="" draggable={false} />;
  if (rv) return (
    <span className={`msc msc-rv ${className}`} style={{ '--msz': size + 'px', '--mtint': c.tint, ...style }} onClick={onClick} role={onClick ? 'button' : undefined} aria-label={onClick ? `${c.name}: toque para falar` : c.name}>
      <span className="msc-body">
        <Suspense fallback={img}><RiveMascot id={id} mood={mood} onFail={() => setRvFail(true)} /></Suspense>
      </span>
    </span>
  );
  return (
    <span className={`msc msc-${mood} ${className}`} style={{ '--msz': size + 'px', '--mtint': c.tint, ...style }} onClick={onClick} role={onClick ? 'button' : undefined} aria-label={onClick ? `${c.name}: toque para falar` : c.name}>
      <i className="msc-shadow" />
      <span key={mood + beat} className="msc-body">
        {img}
      </span>
      {mood === 'sad' && <><span key={'c' + beat} className="msc-cloud" aria-hidden="true">🌧️</span><i className="msc-tear" /></>}
      {mood === 'sleep' && <span className="msc-z" aria-hidden="true"><b>z</b><b>z</b><b>Z</b></span>}
      {mood === 'think' && <span className="msc-q" aria-hidden="true">?</span>}
      {mood === 'cheer' && <span key={'s' + beat} className="msc-stars" aria-hidden="true"><b>✦</b><b>✦</b><b>✧</b><b>✦</b><b>✧</b></span>}
    </span>
  );
}

/* imagens carregam antes de precisarmos delas (troca de pose sem piscar) */
let warmed = false;
export const warmMascots = () => {
  if (warmed || typeof Image === 'undefined') return;
  warmed = true;
  for (const [id, c] of Object.entries(CAST)) for (const p of c.poses) { const i = new Image(); i.src = src(id, p); }
};
