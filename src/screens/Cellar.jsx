import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { CAT_PT, RARITY_PT, game, img, nameOf, wineBySlug, wineryBySlug } from '../game/content.js';
import { ruleProgress } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE, Img, Sheet, Tube, sfx } from '../ui/kit.jsx';
import { WineCard } from './Chest.jsx';
import { TabBar } from './Home.jsx';
import { BottleSheet, Bottles, openFicha } from './CellarKit.jsx';
import { BatchSheet } from './CellarBatch.jsx';

const pane = {
  initial: d => ({ opacity: 0, x: d * 8, filter: 'blur(3px)' }),
  animate: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { duration: 0.25, ease: EASE } },
  exit: d => ({ opacity: 0, x: d * -8, filter: 'blur(3px)', transition: { duration: 0.15, ease: EASE } })
};
const CATS = ['concept', 'skill', 'country', 'region', 'grape', 'winery', 'terroir', 'designation', 'pairing', 'style'];
const RANK = { legendary: 0, epic: 1, rare: 2, common: 3 };

export default function Cellar({ nav }) {
  const s = useGame();
  const [seg, setSeg] = useState(0);
  const [badge, setBadge] = useState(null);
  const [wine, setWine] = useState(null);
  const [bottle, setBottle] = useState(null);
  const [batch, setBatch] = useState(false);
  const groups = useMemo(() => CATS.map(cat => ({ cat, items: game.badges.filter(b => b.cat === cat && (!b.hidden || s.badges[b.id])) })).filter(g => g.items.length), [s.badges]);
  const earned = Object.keys(s.badges).length;
  const bottles = Object.values(s.cellar || {}).reduce((n, b) => n + (b.qty > 0 ? b.qty : 0), 0);
  const wines = useMemo(() => [...game.wines].sort((a, b) => RANK[a.rarity] - RANK[b.rarity]), []);
  const owned = wines.filter(w => s.cards[w.slug]);
  const missing = wines.filter(w => !s.cards[w.slug]);
  const teaser = ['legendary', 'epic', 'rare', 'common'].map(r => missing.find(w => w.rarity === r)).filter(Boolean);
  const B = badge && game.badges.find(b => b.id === badge);
  const W = wine && wineBySlug[wine];
  const prog = B ? ruleProgress(s, B.rule) : null;

  return (
    <>
      <div className="paper" />
      <TabBar nav={nav} kicker="Expedição Trovino" title="Adega" />
      <div className="scroll pad-dock">
        <header className="gut t-reveal" style={{ paddingTop: 14, display: 'grid', gap: 4 }}>
          <span className="eyebrow row" style={{ gap: 6 }}><i className="dotmark gold" /> Reserva pessoal do enófilo</span>
          <h1 className="h1">Sua adega</h1>
          <p className="small muted">As garrafas que você tem em casa, as cartas dos baús de expedição e a sua folha de selos de campo.</p>
          <div className="chips" style={{ marginTop: 8 }}>
            <span className="chip"><I.cellar /> {bottles} {bottles === 1 ? 'garrafa' : 'garrafas'}</span>
            <span className="chip"><I.cards /> {owned.length} / {wines.length} cartas</span>
            <span className="chip"><I.medal /> {earned} / {game.badges.length} selos</span>
          </div>
        </header>

        {s.chests > 0 && (
          <motion.button className="chest-banner" onClick={e => nav.push('chest', {}, { kind: 'iris', event: e })} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
            <Img src={img.chest('rare')} alt="" />
            <span className="grow" style={{ textAlign: 'left' }}><b className="h2" style={{ color: 'var(--ink)' }}>{s.chests} {s.chests === 1 ? 'baú esperando' : 'baús esperando'}</b><span className="label" style={{ display: 'block', marginTop: 2 }}>Toque para abrir</span></span>
            <I.arrow size={22} />
          </motion.button>
        )}

        <div className="gut" style={{ marginTop: 16, position: 'sticky', top: 0, zIndex: 6, paddingTop: 6, paddingBottom: 6, background: 'linear-gradient(180deg, var(--surface) 80%, transparent)' }}>
          <div className="seg three" role="tablist">
            <span className="seg-pill" style={{ transform: `translateX(${seg * 100}%)` }} />
            <button role="tab" aria-selected={seg === 0} onClick={() => { setSeg(0); sfx('tap'); }}><I.cellar size={18} /> Garrafas</button>
            <button role="tab" aria-selected={seg === 1} onClick={() => { setSeg(1); sfx('tap'); }}><I.cards size={18} /> Cartas</button>
            <button role="tab" aria-selected={seg === 2} onClick={() => { setSeg(2); sfx('tap'); }}><I.medal size={18} /> Selos</button>
          </div>
        </div>

        <AnimatePresence mode="wait" custom={seg ? 1 : -1} initial={false}>
          <motion.div key={seg} className="gut" custom={seg ? 1 : -1} variants={pane} initial="initial" animate="animate" exit="exit" style={{ marginTop: 8 }}>
            {seg === 0 && <Bottles nav={nav} onOpen={setBottle} onBatch={() => setBatch(true)} />}
            {seg === 1 && (
              <div style={{ display: 'grid', gap: 12 }}>
                {owned.map(w => <WineCard key={w.slug} slug={w.slug} count={s.cards[w.slug]} big onClick={() => { setWine(w.slug); sfx('tap'); }} />)}
                {!owned.length && <div className="card flat empty"><span className="token"><I.chest size={24} /></span><b className="h2">Adega vazia, por enquanto</b><p className="small muted">Cada dia jogado e cada unidade concluída rendem um baú com uma carta de vinho.</p></div>}
                {teaser.map(w => (
                  <div key={w.slug} className={`card lockcard rar-${w.rarity}`}>
                    <span className="lockcard-pic"><I.lock size={24} /></span>
                    <span className="grow"><span className="chip rarchip"><I.lock /> {RARITY_PT[w.rarity]} · bloqueada</span><b className="h2" style={{ display: 'block', marginTop: 6 }}>{{ legendary: 'Ícone lendário', epic: 'Rótulo de colecionador', rare: 'Achado de safra', common: 'Vinho do dia a dia' }[w.rarity]}</b><span className="small muted">Abra baús de expedição para encontrar.</span></span>
                  </div>
                ))}
                {missing.length > teaser.length && <p className="label" style={{ textAlign: 'center', color: 'var(--outline)' }}>e mais {missing.length - teaser.length} cartas por descobrir</p>}
              </div>
            )}

            {seg === 2 && groups.map(g => (
              <section key={g.cat} style={{ marginBottom: 22 }}>
                <div className="sechead"><span className="row" style={{ gap: 8 }}><I.inventory size={18} style={{ color: 'var(--gold)' }} /><b className="h2">{CAT_PT[g.cat]}</b></span><span className="label num" style={{ color: 'var(--outline)' }}>{g.items.filter(b => s.badges[b.id]).length} / {g.items.length}</span></div>
                <div className="seal-grid">
                  {g.items.map(b => {
                    const got = !!s.badges[b.id];
                    return (
                      <button key={b.id} className={`card white sealbtn rar-${b.rarity}` + (got ? ' got' : '')} onClick={() => { setBadge(b.id); sfx('tap'); }} aria-label={`${b.name}${got ? '' : ', bloqueado'}`}>
                        <span className="seal-pic"><img src={img.seal(b.cat, b.rarity)} alt="" loading="lazy" draggable={false} />{!got && <I.lock size={18} className="seal-lock" />}</span>
                        <span className="label seal-rar">{got ? RARITY_PT[b.rarity] : 'Bloqueado'}</span>
                        <b>{b.name}</b>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </motion.div>
        </AnimatePresence>
        <p className="moderation">Aprecie com moderação. Conteúdo educacional exclusivo para maiores de 18 anos.</p>
      </div>

      <Sheet open={!!B} onClose={() => setBadge(null)}>
        {B && (
          <div className={`bsheet rar-${B.rarity}`}>
            <div className={'bsheet-seal' + (s.badges[B.id] ? ' got' : '')}><img src={img.seal(B.cat, B.rarity)} alt="" /></div>
            <div className="t-reveal" style={{ textAlign: 'center', display: 'grid', justifyItems: 'center', gap: 6 }}>
              <span className="chip rarchip">{RARITY_PT[B.rarity]} · {CAT_PT[B.cat]}</span>
              <h2 className="h1">{B.name}</h2>
              <p className="body">{B.desc}</p>
              {s.badges[B.id]
                ? <span className="chip gold" style={{ marginTop: 8 }}><I.check /> Conquistado · +{B.xp} XP</span>
                : <div style={{ marginTop: 10, width: '100%' }}><Tube pct={prog.pct} gold /><span className="label num" style={{ display: 'block', marginTop: 8, color: 'var(--outline)' }}>{Math.round(prog.pct * 100)}% do caminho · vale {B.xp} XP</span></div>}
            </div>
            <div style={{ height: 8 }} />
          </div>
        )}
      </Sheet>

      <BottleSheet b={bottle} onClose={() => setBottle(null)} onFicha={b => { setBottle(null); openFicha(nav, s, b); }} />
      <BatchSheet open={batch} onClose={() => setBatch(false)} nav={nav} />

      <Sheet open={!!W} onClose={() => setWine(null)}>
        {W && (
          <div className="t-reveal">
            <WineCard slug={W.slug} count={s.cards[W.slug]} big />
            <div style={{ marginTop: 16 }}><span className="eyebrow">Notas e estrutura</span>
              {W.summary && <p className="body" style={{ marginTop: 6 }}>{W.summary}</p>}
              <div className="chips" style={{ marginTop: 10 }}>{W.grapes.map(g => <span key={g} className="chip line plain"><I.grape /> {nameOf(g)}</span>)}<span className="chip line plain"><I.pin /> {nameOf(W.region)}</span><span className="chip line plain">{wineryBySlug[W.winery]?.name}</span></div>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
