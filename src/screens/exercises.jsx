import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { aromaBySlug, img, nameOf } from '../game/content.js';
import { placeOn } from '../game/mapas.js';
import MapNames from '../components/MapNames';
import { I } from '../ui/icons.jsx';
import { EASE, Img, buzz, sfx } from '../ui/kit.jsx';

const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const shuffledDifferent = arr => {
  if (arr.length < 2) return [...arr];
  for (let n = 0; n < 8; n++) { const s = shuffle(arr); if (s.some((x, i) => x !== arr[i])) return s; }
  return [...arr].reverse();
};
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const stagger = i => ({ initial: { opacity: 0, y: 14, filter: 'blur(3px)' }, animate: { opacity: 1, y: 0, filter: 'blur(0px)' }, transition: { duration: 0.4, delay: 0.12 + i * 0.05, ease: EASE } });
const Prompt = ({ children }) => <motion.h2 className="qprompt" initial={{ opacity: 0, y: 12, filter: 'blur(3px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.5, ease: EASE }}>{children}</motion.h2>;

/* ---------- opções (múltipla escolha, harmonização, rótulo) ---------- */
function Choice({ ex, phase, register, header }) {
  const opts = useMemo(() => shuffle(ex.p.options), [ex.id]);
  const good = ex.p.correct_option_ids[0];
  const [sel, setSel] = useState(null);
  useEffect(() => {
    register(sel ? () => ({ ok: sel === good, answer: ex.p.options.find(o => o.id === good).text }) : null);
  }, [sel]);
  const checked = phase === 'checked';
  return (
    <>
      <Prompt>{ex.prompt}</Prompt>
      {header}
      <div className="opts" role="radiogroup">
        {opts.map((o, i) => {
          const st = checked ? (o.id === good ? ' ok' : o.id === sel ? ' no t-shake' : ' dim') : o.id === sel ? ' sel' : '';
          return (
            <motion.button key={o.id} {...stagger(i)} className={'opt' + st} role="radio" aria-checked={o.id === sel} disabled={checked} onClick={() => { setSel(o.id); sfx('pop'); buzz(6); }} whileTap={checked ? undefined : { scale: 0.975 }}>
              <span className="k">{ROMAN[i]}</span>
              <span className="t">{o.text}</span>
              <span className="mark">{checked ? (o.id === good ? <I.leaf size={18} /> : o.id === sel ? <I.x size={18} /> : null) : o.id === sel ? <I.check size={18} /> : null}</span>
            </motion.button>
          );
        })}
      </div>
    </>
  );
}

const Subject = ({ slug }) => (
  <motion.div className="subject" {...stagger(0)}>
    <span className="token wine" style={{ width: 48, height: 48 }}><I.cellar size={26} /></span>
    <span><small className="eyebrow">Na taça</small><b className="h2" style={{ display: 'block' }}>{nameOf(slug)}</b></span>
  </motion.div>
);

const Label = ({ label }) => (
  <motion.div className="labelwrap" initial={{ opacity: 0, rotateX: 30, y: 16 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
    <div className="wlabel">
      <span className="token plain" style={{ width: 40, height: 40 }}><I.cellar size={22} /></span>
      <small>{label.producer_text}</small>
      <b>{label.wine_text}</b>
      {label.region_text && <span className="wl-band">{label.region_text}</span>}
      <em>{label.grape_text}</em>
      {label.back_label_text && <p>{label.back_label_text}</p>}
      <small className="wl-foot">Rótulo ilustrativo</small>
    </div>
  </motion.div>
);

/* ---------- verdadeiro ou falso ---------- */
function TrueFalse({ ex, phase, register }) {
  const [sel, setSel] = useState(null);
  useEffect(() => { register(sel == null ? null : () => ({ ok: sel === ex.p.answer, answer: ex.p.answer ? 'Verdadeiro' : 'Falso' })); }, [sel]);
  const checked = phase === 'checked';
  const text = ex.prompt.replace(/^Verdadeiro ou falso:\s*/i, '');
  return (
    <>
      <motion.blockquote className="claim" initial={{ opacity: 0, scale: 0.96, filter: 'blur(4px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ duration: 0.5, ease: EASE }}>
        <span className="quote">“</span>{text.charAt(0).toUpperCase() + text.slice(1)}
      </motion.blockquote>
      <div className="tf">
        {[true, false].map((v, i) => {
          const st = checked ? (v === ex.p.answer ? ' ok' : v === sel ? ' no t-shake' : ' dim') : v === sel ? ' sel' : '';
          return (
            <motion.button key={String(v)} {...stagger(i)} className={'opt tfb' + st} disabled={checked} onClick={() => { setSel(v); sfx('pop'); buzz(6); }} whileTap={{ scale: 0.96 }} aria-pressed={v === sel}>
              <span className={'tf-ico ' + (v ? 'v' : 'f')}>{v ? <I.check size={28} /> : <I.x size={28} />}</span>
              <b>{v ? 'Verdadeiro' : 'Falso'}</b>
            </motion.button>
          );
        })}
      </div>
    </>
  );
}

/* ---------- ligar pares: uma pista por vez, até 3 respostas ---------- */
const MATCH_CHOICES = 3;
const MATCH_SLIPS = 1; // um tropeço ainda vale o acerto
/** o lado mais comprido vira a pista e o mais curto vira a resposta: sobra menos texto para ler e comparar */
const matchCards = pairs => {
  const L = pairs.map(p => p.left.text), R = pairs.map(p => p.right.text);
  const repeats = a => new Set(a).size < a.length;
  const size = a => a.join('').length;
  const answerRight = repeats(R) || (!repeats(L) && size(R) <= size(L));
  return pairs.map((_, i) => ({ i, clue: answerRight ? L[i] : R[i], answer: answerRight ? R[i] : L[i] }));
};
function Match({ ex, phase, submit }) {
  const { cards, answers, repeated } = useMemo(() => {
    const c = shuffle(matchCards(ex.p.pairs));
    const a = shuffle([...new Set(c.map(x => x.answer))]);
    return { cards: c, answers: a, repeated: a.length < c.length };
  }, [ex.id]);
  const [at, setAt] = useState(0);
  const [hit, setHit] = useState(false);
  const [out, setOut] = useState([]); // respostas já descartadas nesta pista
  const [slips, setSlips] = useState([]); // uma entrada (índice do par) por tropeço
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const card = cards[at];
  const opts = useMemo(() => {
    if (!card) return [];
    // com respostas repetidas (ex.: "Mito"/"Verdade") todas continuam valendo; sem repetição, as já usadas saem
    const pool = (repeated ? answers : cards.slice(at).map(c => c.answer)).filter(a => a !== card.answer);
    const keep = new Set([card.answer, ...shuffle(pool).slice(0, MATCH_CHOICES - 1)]);
    return answers.filter(a => keep.has(a));
  }, [at]);
  const finished = phase === 'checked' || !card;
  const tap = a => {
    if (hit || finished || out.includes(a)) return;
    if (a !== card.answer) {
      setOut([...out, a]);
      setSlips([...slips, card.i]);
      sfx('tap');
      buzz(30);
      return;
    }
    setHit(true);
    sfx('coin', at + 1);
    buzz(10);
    timer.current = setTimeout(() => {
      // a última pista só teria uma resposta possível: ela se liga sozinha
      const next = !repeated && at + 2 === cards.length ? cards.length : at + 1;
      setHit(false);
      setOut([]);
      setAt(next);
      if (next === cards.length) submit({ ok: slips.length <= MATCH_SLIPS });
    }, 850);
  };
  const lastOut = out[out.length - 1];
  return (
    <>
      <Prompt>{ex.prompt}</Prompt>
      {finished ? (
        <ul className="mpairs">
          {cards.map((c, n) => (
            <motion.li key={c.i} {...stagger(n)} className={slips.includes(c.i) ? 'slip' : ''}>
              <b>{c.answer}</b>
              <span>{c.clue}</span>
            </motion.li>
          ))}
        </ul>
      ) : (
        <>
          <div className="msteps" role="img" aria-label={`Par ${at + 1} de ${cards.length}`}>
            {cards.map((c, n) => <i key={c.i} className={n < at || (n === at && hit) ? 'done' : n === at ? 'now' : ''} />)}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={card.i} className={'mclue' + (hit ? ' ok' : '')} aria-live="polite"
              initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.2, ease: EASE }}>
              <small>O que combina com</small>
              <b>{card.clue}</b>
            </motion.div>
          </AnimatePresence>
          <div className="opts">
            {opts.map((a, n) => {
              const st = hit ? (a === card.answer ? ' ok' : ' dim') : out.includes(a) ? ' no t-shake' : '';
              return (
                <motion.button key={at + a} {...stagger(n)} className={'opt' + st} disabled={hit || out.includes(a)} onClick={() => tap(a)}>
                  <span className="t">{a}</span>
                  <span className="mark">{hit && a === card.answer ? <I.check size={18} /> : out.includes(a) ? <I.x size={18} /> : null}</span>
                </motion.button>
              );
            })}
          </div>
          <p className="mhint" aria-live="polite">
            {hit ? 'Combinou!' : lastOut ? <><b>{lastOut}</b> combina com: {cards.find(c => c.answer === lastOut).clue}. Tente outra.</> : 'Toque na resposta que combina.'}
          </p>
        </>
      )}
    </>
  );
}

/* ---------- ordenar: tocar nos cartões na sequência ---------- */
/** "do MAIS LEVE ao MAIS INTENSO" → ['mais leve', 'mais intenso'], para marcar as pontas da fila */
const orderEnds = prompt => {
  const m = prompt.match(/\b((?:mais|menos)\b[^,.:]*?) (?:ao|à|para [oa]) ((?:mais|menos)\b[^,.:(]*)/i);
  if (!m) return null;
  let [from, to] = [m[1], m[2].split(/ (?:para|que|segundo|no|na) /i)[0]].map(s => s.trim().toLowerCase());
  if (!from.includes(' ')) from += to.slice(to.indexOf(' ')); // "da menos para a mais tânica"
  return Math.max(from.length, to.length) <= 26 ? [from, to] : null;
};
function Ordering({ ex, phase, register }) {
  const goal = ex.p.correct_order;
  const byId = useMemo(() => Object.fromEntries(ex.p.items.map(x => [x.id, x])), [ex.id]);
  const cards = useMemo(() => shuffledDifferent(goal), [ex.id]);
  const ends = useMemo(() => orderEnds(ex.prompt), [ex.id]);
  const [slots, setSlots] = useState(() => goal.map(() => null));
  const checked = phase === 'checked';
  const loose = cards.filter(id => !slots.includes(id));
  const full = !loose.length;
  useEffect(() => { register(full ? () => ({ ok: slots.every((id, i) => id === goal[i]) }) : null); }, [slots]);
  const place = id => {
    const next = [...slots];
    next[next.indexOf(null)] = id;
    const rest = cards.filter(x => !next.includes(x));
    if (rest.length === 1) next[next.indexOf(null)] = rest[0]; // o último só tem um lugar possível
    setSlots(next);
    sfx('flip');
    buzz(6);
  };
  const lift = id => { setSlots(slots.map(x => (x === id ? null : x))); sfx('tap'); };
  const tail = slots.reduce((n, id, i) => (id ? i + 1 : n), 0); // depois do último ocupado não há buraco a mostrar
  const row = (id, i) => {
    const placed = i != null;
    const st = checked ? (slots[i] === id ? ' ok' : ' no') : placed ? ' placed' : '';
    return (
      <motion.li key={id} layout transition={{ type: 'spring', stiffness: 480, damping: 36 }}>
        <button className={'oitem' + st} disabled={checked} onClick={() => (placed ? lift(id) : place(id))} aria-label={placed ? `${i + 1}º: ${byId[id].text}. Tirar da fila` : `${byId[id].text}. Colocar na fila`}>
          <span className="onum num">{placed ? i + 1 : ''}</span>
          <span className="ot">{byId[id].text}</span>
        </button>
      </motion.li>
    );
  };
  const nth = slots.indexOf(null) + 1;
  return (
    <>
      <Prompt>{ex.prompt}</Prompt>
      <p className="mhint" aria-live="polite">
        {checked ? (slots.every((id, i) => id === goal[i]) ? 'Ordem certa!' : 'A ordem certa é esta. Em rosa, os que estavam fora do lugar.')
          : full ? 'Quer trocar? Toque num cartão para tirar da fila.'
          : nth === 1 ? <>Toque nos cartões na ordem. Comece por: <b>{ends ? ends[0] : 'o que vem primeiro'}</b>.</>
          : <>Agora, qual é o <b>{nth}º</b>?</>}
      </p>
      <ol className="order">
        {(checked ? goal : slots.slice(0, tail)).map((id, i) => (id ? row(id, i) : <motion.li key={'hole' + i} layout className="ohole" aria-hidden="true"><span className="onum num">{i + 1}</span></motion.li>))}
        {!checked && loose.map(id => row(id))}
      </ol>
      {ends && <p className="oends"><span>1 = {ends[0]}</span><span>{goal.length} = {ends[1]}</span></p>}
    </>
  );
}

/* ---------- completar a frase ---------- */
function FillBlank({ ex, phase, register }) {
  const blank = ex.p.blanks[0];
  const bank = useMemo(() => shuffle(blank.word_bank), [ex.id]);
  const [word, setWord] = useState(null);
  const accept = blank.accept.map(a => a.toLowerCase());
  useEffect(() => { register(word ? () => ({ ok: accept.includes(word.toLowerCase()), answer: blank.accept[0] }) : null); }, [word]);
  const [a, b] = ex.p.text.split('___');
  const checked = phase === 'checked';
  const ok = word && accept.includes(word.toLowerCase());
  return (
    <LayoutGroup>
      <Prompt>{ex.prompt}</Prompt>
      <motion.p className="sentence" {...stagger(0)}>
        {a}
        <span className={'blank' + (word ? ' filled' : '') + (checked ? (ok ? ' ok' : ' no') : '')} onClick={() => !checked && word && (setWord(null), sfx('tap'))}>
          {word ? <motion.span layoutId={'w-' + word} className="chipword in" transition={{ type: 'spring', stiffness: 500, damping: 34 }}>{word}</motion.span> : <i />}
        </span>
        {b}
      </motion.p>
      <div className="bank">
        {bank.map((w, i) => (
          <span key={w} className="bankslot">
            {word !== w && (
              <motion.button layoutId={'w-' + w} {...stagger(i)} className="chipword" disabled={checked} onClick={() => { setWord(w); sfx('flip'); buzz(6); }} transition={{ type: 'spring', stiffness: 500, damping: 34 }}>{w}</motion.button>
            )}
          </span>
        ))}
      </div>
    </LayoutGroup>
  );
}

/* ---------- roda de aromas ---------- */
const arc = (r0, r1, a0, a1) => {
  const p = (r, a) => [120 + r * Math.cos(a), 120 + r * Math.sin(a)];
  const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
  const big = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0} ${y0}A${r1} ${r1} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 ${big} 0 ${x3} ${y3}Z`;
};
const ROOT_COLOR = { aroma_fruit: '#722f37', aroma_floral: '#a8687a', aroma_herbal: '#6f7f45', aroma_spice: '#a44a32', aroma_sweet_roast: '#8e5e1b', aroma_earthy_aged: '#6b5b4d' };
const tint = (hex, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + 255 * t).toString(16).padStart(2, '0')).join('');
function AromaWheel({ ex, phase, register }) {
  const { pick, min_correct, target_aroma_slugs: targets, distractor_aroma_slugs: distractors } = ex.p;
  const rootOf = s => { let a = aromaBySlug[s]; while (a?.parent) a = aromaBySlug[a.parent]; return a; };
  const leaves = useMemo(() => {
    const all = shuffle([...targets, ...distractors]).map(s => ({ slug: s, a: aromaBySlug[s], root: rootOf(s) }));
    all.sort((x, y) => x.root.slug.localeCompare(y.root.slug));
    return all;
  }, [ex.id]);
  const [sel, setSel] = useState([]);
  const checked = phase === 'checked';
  useEffect(() => {
    register(sel.length === pick ? () => ({ ok: sel.filter(s => targets.includes(s)).length >= min_correct, answer: targets.map(nameOf).join(', ') }) : null);
  }, [sel]);
  const toggle = s => {
    if (checked) return;
    sfx('pop'); buzz(6);
    setSel(v => (v.includes(s) ? v.filter(x => x !== s) : v.length < pick ? [...v, s] : [...v.slice(1), s]));
  };
  const n = leaves.length, step = (Math.PI * 2) / n, gap = 0.035, start = -Math.PI / 2 - step / 2;
  const roots = [];
  leaves.forEach((l, i) => { const last = roots[roots.length - 1]; if (last && last.root === l.root) last.to = i; else roots.push({ root: l.root, from: i, to: i }); });
  return (
    <>
      <Prompt>{ex.prompt}</Prompt>
      <motion.div className="wheel" initial={{ opacity: 0, scale: 0.7, rotate: -40 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.9, ease: EASE }}>
        <svg viewBox="0 0 240 240">
          {roots.map(r => (
            <path key={r.root.slug + r.from} d={arc(42, 54, start + r.from * step + gap, start + (r.to + 1) * step - gap)} fill={ROOT_COLOR[r.root.slug] || '#722f37'} />
          ))}
          {leaves.map((l, i) => {
            const a0 = start + i * step + gap, a1 = start + (i + 1) * step - gap, mid = (a0 + a1) / 2;
            const on = sel.includes(l.slug), isT = targets.includes(l.slug);
            const st = checked ? (isT ? ' ok' : on ? ' no' : ' dim') : on ? ' sel' : '';
            const lx = 120 + 87 * Math.cos(mid), ly = 120 + 87 * Math.sin(mid) + 13, iy = ly - 21;
            const words = l.a.name.split(' ');
            return (
              <g key={l.slug} className={'wseg' + st} onClick={() => toggle(l.slug)} role="checkbox" aria-checked={on} aria-label={l.a.name} style={{ transformOrigin: '120px 120px' }}>
                <path d={arc(58, 114, a0, a1)} fill={tint(ROOT_COLOR[l.root.slug] || '#722f37', i % 2 ? 0.18 : 0)} />
                <circle cx={lx} cy={iy} r="13" fill="#fff" />
                <image href={img.aroma(l.slug)} x={lx - 9} y={iy - 9} width="18" height="18" />
                <text x={lx} y={ly - (words.length - 1) * 3} textAnchor="middle" dominantBaseline="middle">
                  {words.map((w, k) => <tspan key={k} x={lx} dy={k ? 9 : 0}>{w}</tspan>)}
                </text>
              </g>
            );
          })}
          <circle cx="120" cy="120" r="38" fill="#fff" stroke="#e8dcbe" />
          <text x="120" y="118" textAnchor="middle" className="wcount">{sel.length}/{pick}</text>
          <text x="120" y="134" textAnchor="middle" className="wcap">família olfativa</text>
        </svg>
      </motion.div>
      <div className="wlegend">{roots.map(r => <span key={r.root.slug + r.from} className="chip line"><i style={{ background: ROOT_COLOR[r.root.slug] }} />{r.root.name}</span>)}</div>
      <p className="hint">Escolha {pick}. Vale acertar pelo menos {min_correct}.</p>
    </>
  );
}

/* ---------- tocar no mapa ---------- */
function MapTap({ ex, phase, submit, register }) {
  const { map, target, maxAttempts } = ex.p;
  const options = ex.p.options.map(o => { const z = placeOn(map, o.slug); return z ? { ...o, x: z.x, y: z.y } : { ...o, x: null, y: null }; });
  const hasSpots = options.every(o => o.x != null);
  const [tries, setTries] = useState([]);
  const [hit, setHit] = useState(false);
  const targetName = options.find(o => o.slug === target)?.name;
  const tap = slug => {
    if (phase === 'checked' || hit || tries.includes(slug)) return;
    if (slug === target) {
      setHit(true);
      sfx('unlock');
      setTimeout(() => submit({ ok: tries.length === 0, answer: targetName }), 500);
    } else {
      const t = [...tries, slug];
      setTries(t);
      sfx('no');
      buzz(30);
      if (t.length >= maxAttempts) setTimeout(() => submit({ ok: false, answer: targetName }), 500);
    }
  };
  if (!hasSpots) return <Choice ex={{ ...ex, p: { options: options.map(o => ({ id: o.slug, text: o.name })), correct_option_ids: [target] } }} phase={phase} register={register} header={map && <motion.div className="mapthumb" {...stagger(0)}><Img src={img.map(map, true)} alt="" /></motion.div>} />;
  const done = phase === 'checked' || hit || tries.length >= maxAttempts;
  return (
    <>
      <Prompt>{ex.prompt}</Prompt>
      <motion.div className="tapmap" initial={{ opacity: 0, scale: 0.94, filter: 'blur(6px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ duration: 0.6, ease: EASE }}>
        <div className="tapmap-in">
          <Img src={img.map(map)} alt="Mapa" />
          <MapNames map={map} />
          {options.map((o, i) => {
            const st = o.slug === target && done ? ' ok' : tries.includes(o.slug) ? ' no t-shake' : '';
            return (
              <motion.button key={o.slug} className={'tspot' + st} style={{ left: `${o.x}%`, top: `${o.y}%` }} onClick={() => tap(o.slug)} disabled={done}
                initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i * 0.08, type: 'spring', stiffness: 400, damping: 16 }} aria-label={o.name}>
                {!done && <i className="halo" />}
                <span className="core">{o.slug === target && done ? <I.check size={16} /> : tries.includes(o.slug) ? <I.x size={15} /> : null}</span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
      <p className={'hint' + (tries.length ? ' warn' : '')}>{tries.length ? `Tentativa ${Math.min(tries.length + 1, maxAttempts)} de ${maxAttempts}` : 'Toque no ponto certo do mapa.'}</p>
    </>
  );
}

export default function Exercise(props) {
  const { ex } = props;
  switch (ex.type) {
    case 'multiple_choice': return <Choice {...props} />;
    case 'pairing_choice': return <Choice {...props} header={<Subject slug={ex.p.subject_slug} />} />;
    case 'label_identify': return <Choice {...props} header={<Label label={ex.p.label} />} />;
    case 'true_false': return <TrueFalse {...props} />;
    case 'match_pairs': return <Match {...props} />;
    case 'ordering': return <Ordering {...props} />;
    case 'fill_blank': return <FillBlank {...props} />;
    case 'aroma_wheel': return <AromaWheel {...props} />;
    case 'map_tap': return <MapTap {...props} />;
    default: return <p className="body">Tipo de exercício desconhecido: {ex.type}</p>;
  }
}
