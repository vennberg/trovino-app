import { CAST, poseFor, src } from './cast.js';
import './mascots.css';

/* Um mascote animado. mood: idle | happy | cheer | sad | think | sleep | walk | peek
   `beat` muda a cada reação para reiniciar a animação. */
export default function Mascot({ id = 'uva', mood = 'idle', size = 96, beat = 0, onClick, className = '', style }) {
  const c = CAST[id] || CAST.uva;
  const pose = poseFor(id, mood === 'peek' ? 'idle' : mood);
  return (
    <span className={`msc msc-${mood} ${className}`} style={{ '--msz': size + 'px', '--mtint': c.tint, ...style }} onClick={onClick} role={onClick ? 'button' : undefined} aria-label={onClick ? `${c.name}: toque para falar` : c.name}>
      <i className="msc-shadow" />
      <span key={mood + beat} className="msc-body">
        <img src={src(id, pose)} alt="" draggable={false} />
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
