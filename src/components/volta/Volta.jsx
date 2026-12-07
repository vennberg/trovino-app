import { useEffect, useRef } from 'react';
import { VoltaEngine, fmt } from './engine';
import './volta.css';

/* Anel "gelatina" do Scrolltide (Volta) usado como menu: cada fatia é um
   destino; toque para destacar, toque de novo para abrir. */
export default function Volta({ title, kicker, slices, totalLabel, unit, total, onOpen }) {
  const root = useRef(null);
  const open = useRef(onOpen);
  open.current = onOpen;
  const key = slices.map(s => `${s.name}:${s.value}:${s.shown}`).join('|');
  useEffect(() => {
    const engine = new VoltaEngine(root.current, { slices, totalLabel, unit, total }, undefined, i => open.current?.(i));
    return () => engine.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <div ref={root} className="vo">
      <div className="vo-card" role="group" aria-label={title}>
        <header className="vo-head">
          <h3 className="vo-title">{title}</h3>
          <span className="vo-month">{kicker}</span>
        </header>
        <canvas className="vo-cv" aria-hidden="true" />
        <div className="vo-mid" aria-hidden="true">
          <span className="vo-cap" />
          <span className="vo-num" />
          <span className="vo-sub">{unit}</span>
        </div>
        <div className="vo-keys">
          {slices.map(s => (
            <button key={s.name} type="button" className="vo-key" aria-pressed="false" aria-label={`${s.name}, ${fmt(s.shown ?? s.value)}`} />
          ))}
        </div>
        <p className="vo-live" aria-live="polite" />
      </div>
    </div>
  );
}
