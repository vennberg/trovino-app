import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { QuartoEngine } from './engine';
import './quarto.css';

/* Livro de capa dura do Scrolltide (Quarto), adaptado: `leaves` é uma lista
   de [frente, verso]; a folha 0 é a capa. Em "single" uma página ocupa o
   palco e as folhas viradas caem para a esquerda; em "spread" abre em duas. */
const Quarto = forwardRef(function Quarto({ leaves, mode = 'single', start = 0, onStep, label }, ref) {
  const root = useRef(null);
  const eng = useRef(null);
  const cb = useRef(onStep);
  cb.current = onStep;
  useImperativeHandle(ref, () => ({ go: d => eng.current?.go(d), get step() { return eng.current?.step ?? 0; } }), []);
  useEffect(() => {
    const e = new QuartoEngine(root.current, mode, start, s => cb.current?.(s));
    eng.current = e;
    return () => e.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, leaves.length]);
  return (
    <div ref={root} className={'qt qt--' + mode} tabIndex={0} data-step={start} role="region" aria-roledescription="livro" aria-label={label}>
      <div className="qt-stage">
        <div className="qt-world">
          <div className="qt-book">
            {leaves.map(([front, back], i) => (
              <div key={i} className={'qt-leaf' + (i === 0 ? ' qt-leaf--cover' : '')}>
                <div className="qt-face qt-front">{front}</div>
                <div className="qt-face qt-back">{back}</div>
                <div className="qt-edge qt-edge--fore" />
                <div className="qt-edge qt-edge--foot" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});
export default Quarto;
