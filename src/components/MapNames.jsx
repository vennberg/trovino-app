import { PLACES } from '../game/mapas.js';

/* nomes das zonas por cima do mapa ilustrado (a arte não tem texto).
   beside: nome ao lado do pino, para mapas de país, onde as zonas ficam muito perto uma da outra */
export default function MapNames({ map, beside }) {
  return (PLACES[map] || []).map(p => {
    const left = p.x > 60;
    return beside
      ? <span key={p.slug} className={'mapname beside' + (left ? ' left' : '')} style={{ left: `${p.x + (left ? -9 : 9)}%`, top: `${p.y - 2.8}%` }}>{p.name}</span>
      : <span key={p.slug} className="mapname" style={{ left: `${p.x}%`, top: `${p.base}%` }}>{p.name}</span>;
  });
}
