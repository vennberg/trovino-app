// "Vai com o meu jantar?": foto do prato, nome ou ingredientes → a garrafa que combina.
// Com `wine`, responde primeiro sobre aquela garrafa; sem ele, só sugere.
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { img } from '../game/content.js';
import { FAM_NAME, canAsk, dishAsk, dishLocal, fromCatalog, fromCellar, grapesFor, verdict } from '../game/prato.js';
import { prepareImage } from '../game/scan.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { BOUNCE, EASE, buzz, sfx } from '../ui/kit.jsx';
import { useBarricaConsent } from './FichaKit.jsx';

const FACE = { otimo: 'jump', bom: 'hello', arrisca: 'think' };
const TINT = { tinto: '#F9D9E0', branco: '#FBF3D0', 'rosé': '#FDE2E7', espumante: '#FBF3D0', fortificado: '#FDE7CF', sobremesa: '#FDE7CF' };
const QUICK = [['Picanha', 'picanha'], ['Frango assado', 'frango'], ['Costela', 'costela'], ['Queijo brie', 'brie'], ['Linguiça', 'linguica'], ['Queijo curado', 'queijo-duro']];
const TABS = [['nome', 'Nome'], ['ingr', 'Ingredientes'], ['foto', 'Foto']];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const list = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} ou ${a.at(-1)}` : a[0]);

export default function Dinner({ nav, wine }) {
  const s = useGame();
  const [tab, setTab] = useState('nome');
  const [name, setName] = useState('');
  const [items, setItems] = useState([]);
  const [item, setItem] = useState('');
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState(null); // { d, grapes, cellar, wines }
  const [guard, consent] = useBarricaConsent();
  const cam = useRef(null), gal = useRef(null), top = useRef(null);
  const run = useRef(0);

  const show = async (d, id) => {
    const wines = await fromCatalog(d, 6, wine?.id).catch(() => []);
    if (run.current !== id) return;
    setRes({ d, grapes: grapesFor(d), cellar: fromCellar(s.cellar, d), wines });
    setBusy(false); sfx('unlock'); buzz([10, 30, 20]);
    top.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const fail = (m, id) => { if (run.current === id) { setErr(m); setBusy(false); sfx('no'); } };
  const ai = (args, id) => guard(async () => {
    if (!canAsk()) return fail('Entre com uma conta para eu olhar fotos e pratos que ainda não conheço.', id);
    setBusy(true); setErr('');
    try { await show(await dishAsk(args), id); } catch (e) { fail(e.message, id); }
  });
  const byText = text => {
    const id = ++run.current;
    if (text.trim().length < 3) return;
    setErr(''); sfx('tap');
    const d = dishLocal(text);
    if (d) { setBusy(true); show(d, id); } else ai({ text: text.trim() }, id);
  };
  const byPhoto = e => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    const id = ++run.current;
    prepareImage(f).then(im => { setPhoto(im.preview); ai({ image: im.base64 }, id); }).catch(x => fail(x.message, id));
  };
  const addItem = () => { const v = item.split(',').map(x => x.trim()).filter(Boolean); if (v.length) { setItems(l => [...new Set([...l, ...v])].slice(0, 12)); setItem(''); sfx('tap'); } };
  const again = () => { run.current++; setRes(null); setPhoto(null); setErr(''); setBusy(false); sfx('tap'); };
  const open = w => { sfx('tap'); buzz(8); nav.push('scan', { open: { ...w, wine_id: w.id } }, { kind: 'push' }); };
  const v = res && wine ? verdict(wine, res.d) : null;

  return (
    <div className="screen dn">
      <div className="paper" />
      <header className="appbar centered">
        <button className="iconbtn" onClick={() => (res ? again() : nav.pop())} aria-label={res ? 'Outro prato' : 'Voltar'}>{res ? <I.back /> : <I.close />}</button>
        <div className="ttl"><small>Barrica responde</small><b>{wine ? 'Vai com o jantar?' : 'Vinho do jantar'}</b></div>
        <span style={{ width: 46 }} />
      </header>
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={byPhoto} />
      <input ref={gal} type="file" accept="image/*" hidden onChange={byPhoto} />
      <div className="scroll gut" ref={top} style={{ paddingBottom: 40 }}>
        <AnimatePresence mode="wait">
          {!res ? (
            <motion.div key="in" className="dn-in" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3, ease: EASE }}>
              <div className="dn-say"><img src="img/mascots/barril-think.webp" alt="" /><p>{wine ? <>O que tem para comer hoje? Eu digo se o <b>{wine.name}</b> acompanha.</> : 'O que tem para comer hoje? Eu escolho o vinho.'}</p></div>
              <div className="pz-seg" role="tablist">
                {TABS.map(([k, l]) => (
                  <button key={k} role="tab" aria-selected={tab === k} disabled={busy} onClick={() => { setTab(k); setErr(''); sfx('tap'); }}>
                    {tab === k && <motion.i layoutId="dntab" className="pz-seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}<span className="lbl">{l}</span>
                  </button>
                ))}
              </div>
              {tab === 'nome' && (
                <form className="dn-box" onSubmit={e => { e.preventDefault(); byText(name); }}>
                  <label className="dn-field"><I.search /><input value={name} onChange={e => setName(e.target.value.slice(0, 80))} placeholder="Ex.: feijoada, pizza, moqueca" aria-label="Nome do prato" enterKeyHint="search" /></label>
                  <button className="btn" disabled={busy || name.trim().length < 3}>{busy ? 'Pensando…' : 'Achar o vinho'}</button>
                  <small className="dn-or">ou toque em um prato</small>
                  <div className="dn-quick">{QUICK.map(([l, p]) => <button type="button" key={p} disabled={busy} onClick={() => { setName(l); byText(l); }}><img src={img.prato(p)} alt="" /><b>{l}</b></button>)}</div>
                </form>
              )}
              {tab === 'ingr' && (
                <form className="dn-box" onSubmit={e => { e.preventDefault(); addItem(); }}>
                  <label className="dn-field"><I.add /><input value={item} onChange={e => setItem(e.target.value.slice(0, 80))} onBlur={addItem} placeholder="Ex.: camarão, leite de coco" aria-label="Adicionar ingrediente" enterKeyHint="done" /></label>
                  <div className="dn-items">{items.map(x => <button type="button" key={x} onClick={() => setItems(l => l.filter(y => y !== x))} aria-label={`Tirar ${x}`}>{x} <I.close size={16} /></button>)}</div>
                  <button type="button" className="btn" disabled={busy || !items.length} onClick={() => byText(items.join(', '))}>{busy ? 'Pensando…' : 'Achar o vinho'}</button>
                  <p className="small muted">Conte o principal: a carne, o molho e o tempero mais forte.</p>
                </form>
              )}
              {tab === 'foto' && (
                <div className="dn-box">
                  <button type="button" className={'dn-photo' + (photo ? ' has' : '')} disabled={busy} onClick={() => { sfx('tap'); guard(() => cam.current?.click()); }}>
                    {photo ? <img src={photo} alt="Foto do prato" /> : <><I.camera size={42} fill /><b>Fotografar o prato</b><small>De cima, com o prato inteiro na foto</small></>}
                    {busy && <span className="dn-wait">Olhando o prato…</span>}
                  </button>
                  <button type="button" className="btn tonal" disabled={busy} onClick={() => { sfx('tap'); guard(() => gal.current?.click()); }}><I.image /> Escolher da galeria</button>
                </div>
              )}
              {err && <p className="dn-err" role="alert">{err}</p>}
            </motion.div>
          ) : (
            <motion.div key="out" className="dn-out" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
              <div className={'dn-hero ' + (v?.level || 'pick')}>
                <motion.img src={photo || `img/mascots/barril-${FACE[v?.level] || 'jump'}.webp`} className={photo ? 'ph' : ''} alt="" initial={{ scale: 0.7, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ duration: 0.5, ease: BOUNCE }} />
                <div><small>{cap(res.d.dish)}{wine ? ` com ${wine.name}` : ''}</small><h1>{v ? v.title : `Vá de ${list(res.d.fams.slice(0, 2).map(f => FAM_NAME[f]))}`}</h1><p>{v ? v.text : res.d.reason}</p></div>
              </div>
              {v && v.level !== 'otimo' && <p className="dn-why"><b>O que o prato pede:</b> {res.d.reason}</p>}
              {res.d.tip && <p className="dn-why"><b>Dica:</b> {res.d.tip}</p>}

              {res.cellar.length > 0 && <section><h2 className="wsh-h">Você já tem em casa</h2>
                <div className="dn-rows">{res.cellar.map(b => <button key={b.key} onClick={() => open(b)}><span className="dn-bot" style={{ '--bg': TINT[b.wine_type] || '#F9D9E0' }}>{b.photo ? <img src={b.photo} alt="" /> : <I.wine />}</span><span><b>{b.name}{b.vintage ? ` ${b.vintage}` : ''}</b><small>{[b.producer, `${b.qty} ${b.qty === 1 ? 'garrafa' : 'garrafas'} na adega`].filter(Boolean).join(' · ')}</small></span><I.chevron /></button>)}</div>
              </section>}
              {res.grapes.length > 0 && <section><h2 className="wsh-h">Uvas para procurar no rótulo</h2>
                <div className="dn-grapes">{res.grapes.map(g => <figure key={g.slug}><img src={img.uva(g.slug)} alt="" /><figcaption><b>{g.name}</b><small>{g.jeito.split('.')[0]}</small></figcaption></figure>)}</div>
              </section>}
              {res.wines.length > 0 && <section><h2 className="wsh-h">Vinhos do catálogo</h2>
                <div className="dn-wines">{res.wines.map(w => <button key={w.id} onClick={() => open(w)}><span style={{ '--bg': TINT[w.wine_type] || '#F9D9E0' }}>{w.photo ? <img className={w.product ? 'product' : ''} src={w.photo} alt="" loading="lazy" /> : <I.wine size={34} />}</span><small>{w.producer || w.country}</small><b>{w.name}</b></button>)}</div>
              </section>}
              <p className="small muted">{res.d.source === 'ia' ? 'Prato analisado por IA. Pode conter erros.' : 'Sugestão pelas regras de harmonização do Trovino.'} Gosto é seu: beba o que te dá prazer, com moderação.</p>
              <button className="btn" onClick={again}><I.refresh /> Tentar outro prato</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {consent}
    </div>
  );
}
