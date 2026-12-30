// Guia ilustrado do Caderno: cena com os mascotes em cima e, embaixo, blocos curtos que se leem e se tocam.
import { AnimatePresence, motion } from 'motion/react';
import { BarricaBtn } from './Barrica.jsx';
import { useEffect, useRef, useState } from 'react';
import { GUIAS, GRUPOS, guiaById } from '../data/guias.js';
import { img, nameOf } from '../game/content.js';
import { actions } from '../game/store.js';
import { CAST, src } from '../mascots/cast.js';
import { I } from '../ui/icons.jsx';
import { EASE, Img, sfx } from '../ui/kit.jsx';

const pic = d => (d.prato ? img.prato(d.prato) : d.aroma ? img.aroma(d.aroma) : img.uva(d.uva));
export const guiaLido = id => 'guia_' + id;

function Itens({ itens }) {
  return (
    <div className="g-itens">
      {itens.map(([d, t, x]) => (
        <div key={t} className={'g-item' + (d ? '' : ' plain')}>
          {d && <span className="g-pic"><Img src={pic(d)} alt="" /></span>}
          <span className="grow"><b className="h3">{t}</b><span className="g-txt">{x}</span></span>
        </div>
      ))}
    </div>
  );
}

const Passos = ({ itens }) => (
  <ol className="g-passos">{itens.map(([t, x], i) => <li key={t}><span className="g-n num">{i + 1}</span><span className="grow"><b className="h3">{t}</b><span className="g-txt">{x}</span></span></li>)}</ol>
);

const Pares = ({ itens }) => (
  <dl className="g-pares">{itens.map(([t, x]) => <div key={t}><dt>{t}</dt><dd>{x}</dd></div>)}</dl>
);

function Escala({ itens, pontas, cores }) {
  const [k, setK] = useState(0);
  const [nome, medida, texto, pos] = itens[k];
  const cor = i => cores?.[i];
  return (
    <div className="g-escala">
      <div className="g-now" aria-live="polite">
        {cores && <motion.i className="g-gota" animate={{ background: cor(k) }} />}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={k} className="grow" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16, ease: EASE }}>
            <b className="h2">{nome}</b><span className="g-medida">{medida}</span><p className="g-txt">{texto}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="g-trilho" style={cores ? { background: `linear-gradient(90deg, ${cores.join(', ')})` } : undefined}>
        <motion.i className="g-pino" initial={false} animate={{ left: `${pos}%` }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} />
      </div>
      <div className="g-pontas"><span>{pontas[0]}</span><span>{pontas[1]}</span></div>
      <div className="g-degraus">
        {itens.map(([n], i) => <button key={n} className={'chip ' + (i === k ? 'wine' : 'line')} aria-pressed={i === k} onClick={() => { setK(i); sfx('tap'); }}>{n}</button>)}
      </div>
    </div>
  );
}

const Galeria = ({ itens }) => (
  <div className="g-galeria">
    {itens.map(([t, xs]) => (
      <div key={t}><b className="label">{t}</b>
        <div className="g-fila">{xs.map(x => <figure key={x}><span className="g-pic"><Img src={img.aroma(x)} alt="" /></span><figcaption>{nameOf('aroma_' + x)}</figcaption></figure>)}</div>
      </div>
    ))}
  </div>
);

const MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
function Meses({ itens }) {
  const [m, setM] = useState(() => new Date().getMonth() + 1);
  const f = itens.find(x => x[1].includes(m));
  return (
    <div className="g-meses">
      <div className="g-grade">
        {MES.map((n, i) => { const x = itens.find(y => y[1].includes(i + 1)); return <button key={n} style={{ background: x[3] }} className={(x === f ? 'fase' : '') + (i + 1 === m ? ' on' : '')} aria-pressed={i + 1 === m} onClick={() => { setM(i + 1); sfx('tap'); }}>{n}</button>; })}
      </div>
      <div className="g-now" aria-live="polite"><i className="g-gota" style={{ background: f[3] }} /><div className="grow"><b className="h2">{f[0]}</b><p className="g-txt">{f[2]}</p></div></div>
    </div>
  );
}

function Calc() {
  const [n, setN] = useState(12);
  const [t, setT] = useState(2);
  const tacas = n * t, gar = Math.ceil(tacas / 5), agua = Math.ceil(tacas * 0.2);
  const passo = d => { setN(v => Math.min(200, Math.max(2, v + d))); sfx('tick'); };
  return (
    <div className="g-calc">
      <div className="row g-linha"><span className="grow"><b className="h3">Adultos que bebem</b></span>
        <button className="iconbtn" onClick={() => passo(-1)} aria-label="Menos um">−</button><b className="h1 num" aria-live="polite">{n}</b><button className="iconbtn" onClick={() => passo(1)} aria-label="Mais um">+</button></div>
      <div className="g-degraus" role="group" aria-label="Tipo de encontro">
        {[[1, 'Só o brinde'], [2, 'Almoço ou jantar'], [3, 'Festa longa']].map(([v, l]) => <button key={v} className={'chip ' + (t === v ? 'wine' : 'line')} aria-pressed={t === v} onClick={() => { setT(v); sfx('tap'); }}>{l}</button>)}
      </div>
      <div className="g-conta">
        <span><b className="display num">{gar}</b> {gar === 1 ? 'garrafa' : 'garrafas'}<small>e mais 1 de reserva</small></span>
        <span><b className="display num">{agua}</b> {agua === 1 ? 'litro' : 'litros'}<small>de água na mesa</small></span>
      </div>
      <p className="small muted">{n} pessoas × {t} {t === 1 ? 'taça' : 'taças'} = {tacas} taças. Cada garrafa serve 5.</p>
    </div>
  );
}

const BLOCO = { itens: Itens, passos: Passos, pares: Pares, escala: Escala, galeria: Galeria, meses: Meses, calc: Calc };

export default function Guide({ nav, id }) {
  const g = guiaById[id];
  const end = useRef(null);
  // conta como lido quando a dica do fim aparece
  useEffect(() => {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) actions.markRead(guiaLido(id)); }, { threshold: 0.4 });
    if (end.current) io.observe(end.current);
    return () => io.disconnect();
  }, [id]);
  const next = GUIAS[(GUIAS.indexOf(g) + 1) % GUIAS.length];
  return (
    <>
      <div className="paper" />
      <header className="appbar clear float"><button className="iconbtn on-map" onClick={() => nav.pop()} aria-label="Voltar"><I.back /></button><BarricaBtn nav={nav} from="estudo" /></header>
      <div className="scroll guia">
        <div className="g-capa" style={{ background: g.cor }}>
          <motion.img src={img.guia(g.id)} alt="" draggable={false} initial={{ scale: 1.06 }} animate={{ scale: 1 }} transition={{ duration: 0.8, ease: EASE }} />
        </div>
        <div className="g-corpo gut">
          <span className="eyebrow">{GRUPOS.find(x => x[0] === g.grupo)[1]}</span>
          <h1 className="display">{g.title}</h1>
          <p className="body muted">{g.sub}</p>
          {g.blocos.map(b => { const B = BLOCO[b.t]; return <section key={b.h}><h2 className="h2">{b.h}</h2><B {...b} /></section>; })}
          <div className="g-dica" ref={end}>
            <img src={src(g.host, 'hello')} alt="" />
            <div><b className="label">{CAST[g.host].name} dá a dica</b><p>{g.dica}</p></div>
          </div>
          <button className="card flat g-next" onClick={() => { sfx('swish'); nav.replace('guia', { id: next.id }, { kind: 'fade' }); }}>
            <Img src={img.guia(next.id, true)} alt="" /><span className="grow"><span className="label muted">Próximo guia</span><b className="h3">{next.title}</b></span><I.arrow size={20} />
          </button>
          <p className="moderation">Aprecie com moderação</p>
        </div>
      </div>
    </>
  );
}
