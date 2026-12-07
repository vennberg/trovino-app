import { useEffect, useRef } from 'react';
import { BonbonEngine } from './engine';
import './bonbon.css';

export const RARITY_ICON = { common: '●', rare: '◆', holo: '◆◆', legend: '★' };

/* Pacote de figurinhas do Scrolltide (Bonbon), adaptado para as recompensas:
   rasgue o topo (ou toque) e as cartas pulam para fora numa fileira.
   items: [{ key, name, chip, no, rarity, rarityLabel, frame: { bg, ink, soft }, art }] */
export default function Bonbon({ items, edition, brand = 'Trovino', kind = 'Recompensas', count, hint = 'Rasgue aqui →', logo, again = 'Continuar', onTear, onDone }) {
  const root = useRef(null);
  const cbs = useRef({ onTear, onDone });
  cbs.current = { onTear, onDone };
  useEffect(() => {
    const engine = new BonbonEngine(root.current, {
      names: items.map(s => `${s.name} (${s.rarityLabel})`),
      edition,
      onTear: () => cbs.current.onTear?.(),
      onDone: () => cbs.current.onDone?.()
    });
    return () => engine.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);
  return (
    <div ref={root} className="bb">
      <canvas className="bb-burst" aria-hidden="true" />
      <div className="bb-cards">
        {items.map((s, i) => (
          /* keyed by place: the engine holds these elements, so they must never remount */
          <article className="bb-card" key={i} data-rarity={s.rarity} aria-hidden="true" aria-label={`${s.name}, ${s.rarityLabel}`}>
            <div className="bb-card-in">
              <div className="bb-face" style={{ background: s.frame.bg, '--ink': s.frame.ink, '--soft': s.frame.soft }}>
                <div className="bb-art">{s.art}</div>
                <div className="bb-meta">
                  <h4 className="bb-name">{s.name}</h4>
                  {s.chip && <span className="bb-chip">{s.chip}</span>}
                </div>
                <i className="bb-rule" />
                <div className="bb-foot">
                  <span>{s.no}</span>
                  <span className="bb-rar"><b aria-hidden="true">{RARITY_ICON[s.rarity]}</b> {s.rarityLabel}</span>
                </div>
                <i className="bb-foil" />
                <i className="bb-gloss" />
                <i className="bb-glare" />
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="bb-pack" role="button" tabIndex={0} aria-label="Rasgue para abrir o pacote">
        <i className="bb-pack-shadow" />
        <div className="bb-pack-float">
          <div className="bb-pack-tilt">
            <div className="bb-body">
              <span className="bb-hint">{hint}</span>
              <span className="bb-logo">{brand}</span>
              <span className="bb-edition" />
              <div className="bb-mascot" aria-hidden="true">{logo}</div>
              <span className="bb-kind">{kind}</span>
              <span className="bb-count">{count ?? `${items.length} ${items.length === 1 ? 'carta' : 'cartas'}`}</span>
              <i className="bb-sheen" />
            </div>
            <div className="bb-strip" aria-hidden="true" />
          </div>
        </div>
      </div>
      <canvas className="bb-confetti" aria-hidden="true" />
      <button className="bb-again" type="button">{again}</button>
      <p className="bb-sr" aria-live="polite" />
    </div>
  );
}
