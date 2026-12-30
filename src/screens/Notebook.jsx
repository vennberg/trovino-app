import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import FlipCard from '../bits/FlipCard.jsx';
import { FLAG, countries, game, grapeBySlug, img, nameOf, unitByCode, units } from '../game/content.js';
import { GRUPOS, GUIAS } from '../data/guias.js';
import { countryUnlocked, mastered, unitUnlocked } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE, Img, Sheet, sfx, useToast } from '../ui/kit.jsx';
import { guiaLido } from './Guide.jsx';
import { TabBar } from './Home.jsx';

const FILTERS = [['todos', 'Todos', I.checkc], ['guias', 'Guias', I.image], ['uvas', 'Uvas', I.grape], ['fund', 'Fundamentos', I.school], ['reg', 'Regiões', I.landscape]];
const TYPE = { red: 'Uva tinta', white: 'Uva branca', pink: 'Uva rosada' };
const NIVEL = ['', 'Baixo', 'Leve', 'Médio', 'Alto', 'Forte'];
const norm = t => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function GuiaCard({ g, lido, nav }) {
  return (
    <button className="gv" onClick={e => { sfx('tap'); nav.push('guia', { id: g.id }, { kind: 'iris', event: e }); }}>
      <span className="gv-pic" style={{ background: g.cor }}><Img src={img.guia(g.id, true)} alt="" />{lido && <span className="chip gold"><I.check /> Lido</span>}</span>
      <b>{g.title}</b><span className="small muted">{g.sub}</span>
    </button>
  );
}

export default function Notebook({ nav }) {
  const s = useGame();
  const toast = useToast();
  const [f, setF] = useState('todos');
  const [q, setQ] = useState('');
  const [grape, setGrape] = useState(null);
  const [openUnit, setOpenUnit] = useState(null);
  const nq = norm(q.trim());
  const hit = t => !nq || norm(t).includes(nq);
  const show = k => f === 'todos' || f === k;

  const conceptUnits = useMemo(() => units.filter(u => game.concepts.some(c => c.unit === u.code)), []);
  const regions = useMemo(() => countries.flatMap(c => game.regions.filter(r => r.country === c.slug && r.map).map(r => ({ ...r, c }))), []);
  const daily = useMemo(() => {
    const pool = game.concepts.filter(c => unitUnlocked(s, unitByCode[c.unit]));
    const list = pool.length ? pool : game.concepts.slice(0, 4);
    return list[new Date().getDate() % list.length];
  }, []);
  const G = grape && grapeBySlug[grape];
  const fRegions = regions.filter(r => hit(r.name));
  const fGrapes = game.grapes.filter(g => hit(g.name));
  const fGuias = GUIAS.filter(g => hit(g.title) || hit(g.sub));
  const lido = g => !!s.read[guiaLido(g.id)];
  const fUnits = conceptUnits.filter(u => hit(u.title) || game.concepts.some(c => c.unit === u.code && hit(c.name)));
  const locked = text => toast({ icon: <I.lock size={18} />, text });

  return (
    <>
      <div className="paper" />
      <TabBar nav={nav} kicker="Expedição Trovino" title="Caderno" from="estudo" />
      <div className="scroll pad-dock">
        <header className="gut t-reveal" style={{ paddingTop: 14, display: 'grid', gap: 4 }}>
          <span className="eyebrow row" style={{ gap: 6 }}><I.scroll size={16} /> Tomo de estudos</span>
          <h1 className="h1">Caderno de Viagem</h1>
          <p className="small muted">Notas de campo, segredos de terroir e fichas de varietais.</p>
        </header>

        <div className="gut" style={{ marginTop: 14 }}>
          <label className="input search"><I.search size={22} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar castas, regiões ou termos…" enterKeyHint="search" />{q && <button className="eye" onClick={() => setQ('')} aria-label="Limpar busca"><I.close size={20} /></button>}</label>
        </div>
        <div className="filters" role="tablist">
          {FILTERS.map(([k, label, Ico]) => <button key={k} role="tab" aria-selected={f === k} className={'chip' + (f === k ? ' wine' : ' line')} onClick={() => { setF(k); sfx('tap'); }}><Ico /> {label}</button>)}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={f} initial={{ opacity: 0, y: 8, filter: 'blur(3px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(3px)' }} transition={{ duration: 0.25, ease: EASE }}>
            {f === 'todos' && !nq && (
              <section className="gut" style={{ marginTop: 16 }}>
                <div className="card flat review">
                  <div className="row" style={{ alignItems: 'flex-start' }}>
                    <span className="token wine" style={{ borderRadius: 12 }}><I.stories size={22} /></span>
                    <div className="grow"><span className="eyebrow">Laboratório de campo</span><b className="h1" style={{ display: 'block' }}>{s.wrong.length ? `${s.wrong.length} ${s.wrong.length === 1 ? 'pergunta' : 'perguntas'} para fixar` : 'Tudo em dia'}</b></div>
                    {s.wrong.length > 0 && <span className="chip gold"><I.bolt /> +{Math.min(10, s.wrong.length) * 5} XP</span>}
                  </div>
                  <p className="small muted">{s.wrong.length ? 'O que você errou volta aqui. Acertando na revisão, a pergunta sai da fila.' : 'Quando você errar uma pergunta, ela aparece aqui para uma releitura rápida.'}</p>
                  <button className="btn" disabled={!s.wrong.length} onClick={() => nav.push('lesson', { review: true }, { kind: 'pour' })}><I.checkc fill={false} /> Revisar agora</button>
                </div>
              </section>
            )}

            {show('guias') && fGuias.length > 0 && (
              <section style={{ marginTop: 24 }}>
                <div className="gut sechead"><span className="row" style={{ gap: 8 }}><I.image size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Guias ilustrados</h2></span><span className="label" style={{ color: 'var(--outline)' }}>{GUIAS.filter(lido).length}/{GUIAS.length} lidos</span></div>
                {nq ? <div className="gut gv-grid">{fGuias.map(g => <GuiaCard key={g.id} g={g} lido={lido(g)} nav={nav} />)}</div>
                  : f === 'guias' ? GRUPOS.map(([k, t]) => <div key={k} className="gut gv-group"><h3 className="h3" style={{ marginBottom: 10 }}>{t}</h3><div className="gv-grid">{fGuias.filter(g => g.grupo === k).map(g => <GuiaCard key={g.id} g={g} lido={lido(g)} nav={nav} />)}</div></div>)
                    : <><div className="rail">{[...fGuias].sort((a, b) => lido(a) - lido(b)).slice(0, 6).map(g => <GuiaCard key={g.id} g={g} lido={lido(g)} nav={nav} />)}</div><div className="gut" style={{ marginTop: 12 }}><button className="btn tonal" onClick={() => setF('guias')}>Ver os {GUIAS.length} guias <I.arrow size={18} /></button></div></>}
              </section>
            )}

            {show('reg') && fRegions.length > 0 && (
              <section style={{ marginTop: 24 }}>
                <div className="gut sechead"><span className="row" style={{ gap: 8 }}><I.pin size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Guias de região em 1 minuto</h2></span></div>
                <div className={f === 'reg' ? 'gut guide-grid' : 'rail'}>
                  {fRegions.map(r => {
                    const ids = game.pages.filter(p => p.region === r.slug).map(p => p.id), open = countryUnlocked(s, r.c.slug), read = ids.filter(id => s.read[id]).length;
                    return (
                      <button key={r.slug} className={'card white guide' + (open ? '' : ' locked')} onClick={e => (open ? nav.push('reader', { title: r.name, ids }, { kind: 'iris', event: e }) : locked(`Abra ${r.c.name} na jornada para ler este guia.`))}>
                        <span className="guide-pic"><Img src={img.map(r.map, true)} alt="" /><span className="chip guide-flag">{FLAG[r.c.slug]} {r.c.name}</span>{!open && <span className="guide-lock"><I.lock size={22} /></span>}</span>
                        <span className="row" style={{ justifyContent: 'space-between' }}><span className="chip line"><I.clock /> {ids.length} páginas</span>{read === ids.length && ids.length > 0 && <span className="chip gold"><I.check /> Lido</span>}</span>
                        <b className="h2">{r.name}</b>
                        <span className="small muted clamp2">{r.summary || `${read} de ${ids.length} páginas lidas`}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {show('fund') && fUnits.length > 0 && (
              <section className="gut" style={{ marginTop: 24 }}>
                <div className="sechead"><span className="row" style={{ gap: 8 }}><I.edit size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Dicionário do enófilo</h2></span><span className="label" style={{ color: 'var(--outline)' }}>{game.concepts.filter(c => mastered(s, c.slug)).length}/{game.concepts.length}</span></div>
                <div className="accordion">
                  {fUnits.map((u, n) => {
                    const cs = game.concepts.filter(c => c.unit === u.code), open = unitUnlocked(s, u), isOpen = openUnit === u.code || (nq && cs.some(c => hit(c.name)));
                    const ids = game.pages.filter(p => p.unit === u.code).map(p => p.id);
                    return (
                      <div key={u.code} className={'card flat acc' + (isOpen ? ' open' : '') + (open ? '' : ' locked')}>
                        <button className="acc-head" aria-expanded={!!isOpen} onClick={() => (open ? (setOpenUnit(isOpen ? null : u.code), sfx('tap')) : locked('Chegue a esta unidade na jornada para abrir as fichas.'))}>
                          <span className="roman">{['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][conceptUnits.indexOf(u)]}</span>
                          <span className="grow"><b className="h3">{u.title}</b><span className="label" style={{ display: 'block', color: 'var(--outline)', marginTop: 2 }}>{cs.filter(c => mastered(s, c.slug)).length}/{cs.length} dominados</span></span>
                          {open ? <I.more size={22} className="acc-chev" /> : <I.lock size={18} style={{ color: 'var(--outline)' }} />}
                        </button>
                        <div className="acc-body"><div>
                          {cs.map(c => (
                            <button key={c.slug} className="acc-item" onClick={e => nav.push('reader', { title: u.title, ids, start: Math.max(0, game.pages.filter(p => p.unit === u.code).findIndex(p => p.concept === c.slug)) }, { kind: 'push', event: e })}>
                              <span className={'cdot' + (mastered(s, c.slug) ? ' on' : '')} /><span className="grow"><b>{c.name}</b><span className="small muted clamp2">{c.def}</span></span><I.chevron size={18} style={{ color: 'var(--outline)' }} />
                            </button>
                          ))}
                        </div></div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {show('uvas') && fGrapes.length > 0 && (
              <section className="gut" style={{ marginTop: 24 }}>
                <div className="sechead"><span className="row" style={{ gap: 8 }}><I.spa size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Fichas de castas</h2></span><span className="label" style={{ color: 'var(--outline)' }}>{fGrapes.length} fichas</span></div>
                <div style={{ display: 'grid', gap: 12 }}>
                  {(f === 'uvas' || nq ? fGrapes : fGrapes.slice(0, 3)).map(g => (
                    <button key={g.slug} className="card flat ficha" onClick={() => { setGrape(g.slug); sfx('tap'); }}>
                      <span className="row" style={{ alignItems: 'flex-start' }}>
                        <span className="grow"><span className="label" style={{ color: 'var(--terra)' }}>{TYPE[g.color]}{mastered(s, g.slug) ? ' · dominada' : ''}</span><b className="h1" style={{ display: 'block' }}>{g.name}</b></span>
                        <span className="uvapic"><Img src={img.uva(g.slug)} alt="" /></span>
                      </span>
                      <span className="body muted">{g.jeito}</span>
                      {g.aromas.length > 0 && <span className="chips">{g.aromas.slice(0, 3).map(a => <span key={a} className="chip line plain">{nameOf(a)}</span>)}</span>}
                    </button>
                  ))}
                  {f === 'todos' && !nq && fGrapes.length > 3 && <button className="btn tonal" onClick={() => setF('uvas')}>Ver as {fGrapes.length} fichas <I.arrow size={18} /></button>}
                </div>
              </section>
            )}

            {f === 'todos' && !nq && (
              <section className="gut" style={{ marginTop: 26 }}>
                <div className="sechead"><span className="row" style={{ gap: 8 }}><I.swap size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Carta do dia</h2></span><span className="label" style={{ color: 'var(--outline)' }}>Toque para virar</span></div>
                <div className="center">
                  <FlipCard width={300} height={300} radius={20} background="#ffffff" color="#251d1a" tiltMax={8} glareOpacity={0.12} shadowOpacity={0.14}
                    front={<div className="fcard"><span className="eyebrow">Conceito</span><b className="display">{daily.name}</b><span className="small muted">O que é isso mesmo?</span></div>}
                    back={<div className="fcard back"><span className="eyebrow">Resposta</span><p className="body">{daily.def}</p>{daily.analogy && <p className="small muted">{daily.analogy}</p>}</div>} />
                </div>
              </section>
            )}
            {nq && !fRegions.length && !fGrapes.length && !fUnits.length && <p className="body gut" style={{ marginTop: 30, textAlign: 'center' }}>Nada encontrado para “{q}”.</p>}
          </motion.div>
        </AnimatePresence>
        <p className="moderation">Aprecie com moderação. Conteúdo educacional exclusivo para maiores de 18 anos.</p>
      </div>

      <Sheet open={!!G} onClose={() => setGrape(null)}>
        {G && (
          <div className="t-reveal">
            <div className="uva-top">
              <span className="uvapic"><Img src={img.uva(G.slug)} alt="" /></span>
              <div><span className="label" style={{ color: 'var(--terra)' }}>{TYPE[G.color]}</span><h2 className="h1" style={{ marginTop: 2 }}>{G.name}</h2><span className="chip line plain" style={{ marginTop: 8 }}><I.wine /> {G.temp}</span></div>
            </div>
            <p className="uva-jeito">{G.jeito}</p>
            <div className="uva-niveis">
              {[['Corpo', G.corpo, '#7A3E4A'], ['Tanino', G.tanino, '#6C61DA'], ['Acidez', G.acidez, '#2F7A72']].map(([t, n, c]) => (
                <div key={t} style={{ '--c': c }}><span>{t}</span><span className="pts" aria-hidden="true">{[1, 2, 3, 4, 5].map(k => <i key={k} className={k <= n ? 'on' : ''} />)}</span><small>{NIVEL[n]}</small></div>
              ))}
            </div>
            <div className="eyebrow" style={{ marginTop: 18 }}>Combina com</div><div className="chips" style={{ marginTop: 8 }}>{G.pratos.map(a => <span key={a} className="chip line plain">{a}</span>)}</div>
            {G.aromas.some(a => a !== 'aroma_floral') && <><div className="eyebrow" style={{ marginTop: 18 }}>Cheira a</div><div className="uva-aromas">{G.aromas.filter(a => a !== 'aroma_floral').slice(0, 4).map(a => <figure key={a}><Img src={img.aroma(a)} alt="" /><figcaption>{nameOf(a)}</figcaption></figure>)}</div></>}
            <div className="eyebrow" style={{ marginTop: 18 }}>A história dela</div>
            {G.summary && <p className="body" style={{ marginTop: 6 }}>{G.summary}</p>}
            {G.origin && <p className="small muted" style={{ marginTop: 6 }}>Origem: {G.origin}</p>}
            {G.regions.length > 0 && <><div className="eyebrow" style={{ marginTop: 16 }}>Onde brilha</div><div className="chips" style={{ marginTop: 8 }}>{G.regions.slice(0, 8).map(a => <span key={a} className="chip line plain"><I.pin /> {nameOf(a)}</span>)}</div></>}
            <button className="btn tonal" style={{ marginTop: 20 }} onClick={() => { sfx('swish'); setGrape(G.prima); }}>Se gosta desta, prove {nameOf(G.prima)}</button>
            <div style={{ height: 10 }} />
          </div>
        )}
      </Sheet>
    </>
  );
}
