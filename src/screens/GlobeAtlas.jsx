import { AnimatePresence, motion, useInView } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { SOON_NAMES, countryBySlug } from '../game/content.js';
import { countryProgress, countryUnlocked } from '../game/rules.js';
import { I } from '../ui/icons.jsx';
import { EASE, sfx } from '../ui/kit.jsx';

/* Atlas em globo 2.5D: uma imagem low-poly pré-renderizada por continente ("face").
   Girar = deslizar a face dentro do círculo; países sem conteúdo ficam sob nuvem.
   Posições dos pinos em % da imagem da face (public/img/globe/<id>.webp). */
const G = n => `img/globe/${n}.webp`;
const EXTRA = { nz: 'Nova Zelândia', de: 'Alemanha', oriente: 'Vinho no Oriente' };
export const GLOBE_TOTAL = 14;
export const FACES = [
  { id: 'sa', name: 'América do Sul', boat: [76, 40], pins: [{ slug: 'ar', x: 45, y: 70, west: true }, { slug: 'cl', x: 35, y: 79, left: true }, { slug: 'br', x: 61, y: 55 }, { slug: 'uy', x: 61, y: 69 }] },
  { id: 'eu', name: 'Europa', boat: [44, 58], pins: [{ slug: 'pt', x: 15, y: 45 }, { slug: 'es', x: 30, y: 57 }, { slug: 'fr', x: 38, y: 35 }, { slug: 'it', x: 58, y: 47 }, { slug: 'de', x: 52, y: 22 }] },
  { id: 'na', name: 'América do Norte', boat: [14, 64], pins: [{ slug: 'us', x: 34, y: 46 }] },
  { id: 'af', name: 'África', boat: [20, 56], pins: [{ slug: 'za', x: 50, y: 75 }] },
  { id: 'oc', name: 'Oceania', boat: [72, 34], pins: [{ slug: 'au', x: 52, y: 66 }, { slug: 'nz', x: 74, y: 78 }] },
  { id: 'as', name: 'Ásia', boat: [40, 74], pins: [{ slug: 'oriente', x: 46, y: 42 }] },
];
const SEEN = 'trovino.globe.seen';
const seenList = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch { return []; } };
const nameOf = slug => countryBySlug[slug]?.name || SOON_NAMES[slug] || EXTRA[slug] || slug;
const LINES = ['Apertem os cintos, próxima parada: vinho!', 'Lá de cima dá pra ver os vinhedos!', 'Escolhe um país que eu te levo.'];

export default function GlobeAtlas({ s, onOpen, onLocked, onSoon }) {
  const [[i, dir], setFace] = useState([0, 0]);
  const [seen, setSeen] = useState(seenList);
  const face = FACES[i];
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.6 });
  const go = d => { sfx('tap'); setFace(([k]) => [(k + d + FACES.length) % FACES.length, d]); };
  const pick = k => { if (k === i) return; sfx('tap'); setFace([k, k > i ? 1 : -1]); };
  const live = slug => !!countryBySlug[slug];
  const count = f => f.pins.filter(p => live(p.slug) && countryUnlocked(s, p.slug)).length;

  // países recém-abertos: a nuvem se desfaz na primeira vez que aparecem
  const fresh = face.pins.filter(p => live(p.slug) && countryUnlocked(s, p.slug) && !seen.includes(p.slug)).map(p => p.slug);
  useEffect(() => {
    if (!fresh.length || !inView) return;
    const t = setTimeout(() => { const next = [...new Set([...seenList(), ...fresh])]; localStorage.setItem(SEEN, JSON.stringify(next)); setSeen(next); sfx('unlock'); }, 700);
    return () => clearTimeout(t);
  }, [fresh.join(), inView]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="globe-card" ref={ref}>
      <img className="gl-cloud c1" src={G('cloud')} alt="" />
      <img className="gl-cloud c2" src={G('cloud')} alt="" />
      <button className="gl-plane" onClick={() => window.trovinoMascot?.say?.('garrafa', LINES[i % LINES.length], 'happy')} aria-label="Garrafinha voando"><img src={G('plane')} alt="" /></button>

      <div className="gl-stage">
        <button className="gl-arrow l" onClick={() => go(-1)} aria-label="Girar para a esquerda"><I.chevron size={20} style={{ transform: 'scaleX(-1)' }} /></button>
        <motion.div className="gl-ball" drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
          onDragEnd={(_, info) => { if (info.offset.x < -40) go(1); else if (info.offset.x > 40) go(-1); }}>
          <AnimatePresence initial={false} custom={dir}>
            <motion.div key={face.id} className="gl-face" custom={dir}
              variants={{
                enter: d => ({ x: `${d * 70}%`, scaleX: 0.7, opacity: 0.4, filter: 'blur(3px)' }),
                center: { x: 0, scaleX: 1, opacity: 1, filter: 'blur(0px)' },
                exit: d => ({ x: `${d * -70}%`, scaleX: 0.7, opacity: 0, filter: 'blur(3px)' }),
              }}
              initial="enter" animate="center" exit="exit" transition={{ duration: 0.55, ease: EASE }}>
              <img className="gl-img" src={G(face.id)} alt={`Globo: ${face.name}`} draggable={false} />
              <img className="gl-boat" src={G('boat')} alt="" style={{ left: `${face.boat[0]}%`, top: `${face.boat[1]}%` }} />
              {face.pins.map(p => {
                const has = live(p.slug), open = has && countryUnlocked(s, p.slug), done = open && countryProgress(s, p.slug).complete, nm = nameOf(p.slug);
                const pos = { left: `${p.x}%`, top: `${p.y}%` };
                if (!has) return (
                  <button key={p.slug} className="gl-soon" style={pos} onClick={() => onSoon(nm)} aria-label={`${nm}, em breve`}>
                    <img src={G('cloud')} alt="" /><span className="tag">{nm}</span>
                  </button>
                );
                return (
                  <button key={p.slug} className={'spot' + (open ? '' : ' locked') + (done ? ' done' : '')} style={pos}
                    onClick={e => (open ? onOpen(p.slug, e) : onLocked(nm))} aria-label={`${nm}${open ? '' : ', bloqueado'}`}>
                    {open && !done && <i className="halo" />}
                    <span className="core">{open ? (done ? <I.check size={18} /> : <I.nav size={16} />) : <I.lock size={15} />}</span>
                    <span className={'tag' + (p.left ? ' left' : p.west ? ' west' : '')}>{nm}</span>
                    <AnimatePresence>
                      {fresh.includes(p.slug) && (
                        <motion.img key="c" className="gl-reveal" src={G('cloud')} alt="" initial={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 2.2, y: -18, filter: 'blur(6px)' }} transition={{ duration: 0.9, ease: EASE }} />
                      )}
                    </AnimatePresence>
                  </button>
                );
              })}
            </motion.div>
          </AnimatePresence>
          <span className="gl-shine" aria-hidden="true" />
        </motion.div>
        <button className="gl-arrow r" onClick={() => go(1)} aria-label="Girar para a direita"><I.chevron size={20} /></button>
      </div>

      <div className="gl-tabs" role="tablist">
        {FACES.map((f, k) => {
          const n = count(f), total = f.pins.length;
          return (
            <button key={f.id} role="tab" aria-selected={k === i} className={'gl-tab' + (k === i ? ' on' : '')} onClick={() => pick(k)}>
              {f.name}<small>{n ? `${n}/${total}` : <I.lock size={11} />}</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}
