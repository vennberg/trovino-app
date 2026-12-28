// Administração dos links de compra (afiliados Amazon / Mercado Livre). Só aparece para quem está em app_admins.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { ANY_WINE, PLAIN_AMAZON_MSG, isPlainAmazonUrl } from '../game/affiliate.js';
import { deleteOffer, listOffers, saveOffer, searchCatalog, uploadProductPhoto } from '../game/wine.js';
import { I } from '../ui/icons.jsx';
import { EASE, buzz, sfx, useToast } from '../ui/kit.jsx';

const STORES = [['amazon', 'Amazon'], ['mercadolivre', 'Mercado Livre']];
const EMPTY = { id: null, producer: '', name: '', wine_id: null, photo: null, store: 'amazon', url: '', price: '', image_url: '', active: true };
const brl = v => (v != null ? Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'sem preço');
const parsePrice = t => { const s = String(t || '').replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); const n = parseFloat(s); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };

export default function Offers({ nav }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [f, setF] = useState(EMPTY);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState([]);
  const [busy, setBusy] = useState(false);
  const [upl, setUpl] = useState(false);
  const fileRef = useRef(null);
  const onPhoto = async e => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setUpl(true);
    try { set('image_url', await uploadProductPhoto(file)); sfx('unlock'); }
    catch (err) { toast({ kicker: 'Foto não enviada', text: err.message }); sfx('no'); }
    setUpl(false);
  };
  const load = () => listOffers().then(setRows).catch(e => { setRows([]); toast({ kicker: 'Links de compra', text: e.message }); });
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (f.wine_id || q.trim().length < 2) { setHits([]); return; }
    const t = setTimeout(() => searchCatalog(q).then(setHits), 280);
    return () => clearTimeout(t);
  }, [q, f.wine_id]);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const pickWine = w => { sfx('tap'); setF(x => ({ ...x, wine_id: w.id, producer: w.producer || '', name: w.name, photo: w.photo })); setQ(''); setHits([]); };
  const unpick = () => setF(x => ({ ...x, wine_id: null, photo: null }));
  const ok = f.name.trim() !== ANY_WINE && f.name.trim().length > 1 && /^https:\/\/\S+$/.test(f.url.trim()) && !isPlainAmazonUrl(f.url);
  const submit = async () => {
    if (!ok || busy) return;
    setBusy(true);
    try {
      await saveOffer({ ...f, price: parsePrice(f.price), image_url: f.image_url ? f.image_url : 'image_url' in (rows?.find(r => r.id === f.id) || {}) ? null : undefined });
      sfx('unlock'); buzz([10, 30]);
      toast({ kicker: 'Links de compra', text: f.id ? 'Link atualizado.' : 'Link salvo. Já aparece na ficha desse vinho.' });
      setF(x => ({ ...EMPTY, store: x.store === 'amazon' ? 'mercadolivre' : 'amazon', ...(x.id ? {} : { producer: x.producer, name: x.name, wine_id: x.wine_id, photo: x.photo, image_url: x.image_url }) }));
      await load();
    } catch (e) { toast({ kicker: 'Não salvou', text: e.message }); sfx('no'); }
    setBusy(false);
  };
  const edit = o => { sfx('tap'); setF({ ...EMPTY, ...o, producer: o.producer || '', price: o.price != null ? String(o.price).replace('.', ',') : '', image_url: o.image_url || '' }); document.querySelector('.offers .scroll')?.scrollTo({ top: 0, behavior: 'smooth' }); };
  const toggle = async o => { try { await saveOffer({ ...o, active: !o.active }); sfx('tap'); await load(); } catch (e) { toast({ kicker: 'Links de compra', text: e.message }); } };
  const del = async o => { if (!window.confirm(`Apagar o link da ${o.store === 'amazon' ? 'Amazon' : 'Mercado Livre'} de ${o.name}?`)) return; try { await deleteOffer(o.id); sfx('tap'); if (f.id === o.id) setF(EMPTY); await load(); } catch (e) { toast({ kicker: 'Links de compra', text: e.message }); } };

  return (
    <div className="screen scan offers">
      <div className="paper" />
      <header className="appbar centered">
        <button className="iconbtn" onClick={() => nav.pop()} aria-label="Fechar"><I.close /></button>
        <div className="ttl"><small>Administração</small><b>Links de compra</b></div>
        <span className="statchip"><I.cart size={16} /><b className="num">{rows?.length ?? '…'}</b></span>
      </header>
      <div className="scroll gut" style={{ paddingBottom: 30 }}>
        <motion.section className="card white of-form" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
          <b className="h2">{f.id ? 'Editar link' : 'Novo link de afiliado'}</b>

          <label className="field"><span>Vinho</span>
            {f.wine_id ? (
              <div className="of-picked">
                {f.photo ? <img src={f.photo} alt="" /> : <span className="of-ph"><I.wine size={20} /></span>}
                <span className="grow" style={{ minWidth: 0 }}><small className="muted">{f.producer || 'Produtor não informado'}</small><b className="ell" style={{ display: 'block' }}>{f.name}</b><small className="of-ok"><I.checkc size={13} /> Ligado ao catálogo</small></span>
                <button type="button" className="iconbtn" onClick={unpick} aria-label="Trocar vinho"><I.close size={18} /></button>
              </div>
            ) : (
              <div className="input search"><I.search size={20} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar nos vinhos já escaneados" /></div>
            )}
          </label>
          <AnimatePresence>
            {hits.length > 0 && (
              <motion.div className="of-hits" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {hits.map(w => (
                  <button key={w.id} type="button" className="of-hit" onClick={() => pickWine(w)}>
                    {w.photo ? <img src={w.photo} alt="" /> : <span className="of-ph"><I.wine size={18} /></span>}
                    <span className="grow" style={{ minWidth: 0 }}><b className="ell" style={{ display: 'block' }}>{w.name}</b><small className="muted ell" style={{ display: 'block' }}>{[w.producer, w.country].filter(Boolean).join(' · ')}</small></span>
                    <I.add size={20} />
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
          {!f.wine_id && <p className="small muted" style={{ margin: '-4px 0 0' }}>Ainda não foi escaneado? Preencha produtor e nome como estão no rótulo. Quando alguém escanear, o app reconhece.</p>}
          {!f.wine_id && (
            <div className="of-2">
              <label className="field"><span>Produtor</span><div className="input"><input value={f.producer} onChange={e => set('producer', e.target.value)} placeholder="Catena Zapata" /></div></label>
              <label className="field"><span>Nome do vinho</span><div className="input"><input value={f.name} onChange={e => set('name', e.target.value)} placeholder="Catena Malbec" /></div></label>
            </div>
          )}

          <div className="field"><span>Loja</span>
            <div className="pz-seg" role="tablist">
              {STORES.map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={f.store === k} className={f.store === k ? 'on' : ''} onClick={() => { set('store', k); sfx('tap'); }}>
                  {f.store === k && <motion.i layoutId="ofstore" className="pz-seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="lbl">{l}</span>
                </button>
              ))}
            </div>
          </div>
          <label className="field"><span>Link de afiliado</span><div className="input"><I.open size={20} /><input value={f.url} onChange={e => set('url', e.target.value)} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={f.store === 'amazon' ? 'https://amzn.to/…' : 'https://mercadolivre.com/sec/…'} /></div></label>
          {f.store === 'amazon'
            ? <small className="muted">{isPlainAmazonUrl(f.url) ? PLAIN_AMAZON_MSG : 'Use o link gerado na barra do Associados da Amazon. A Amazon não deixa mostrar preço digitado, por isso o campo não aparece.'}</small>
            : <label className="field"><span>Preço (opcional)</span><div className="input"><b style={{ color: 'var(--ink-2)' }}>R$</b><input value={f.price} onChange={e => set('price', e.target.value)} inputMode="decimal" placeholder="149,90" /></div></label>}

          <div className="field"><span>Foto do produto (opcional)</span>
            <div className="of-img">
              <span className="of-img-prev">{f.image_url ? <img src={f.image_url} alt="" /> : <I.image size={26} />}</span>
              <div className="grow" style={{ display: 'grid', gap: 8, minWidth: 0 }}>
                <div className="input"><input value={f.image_url || ''} onChange={e => set('image_url', e.target.value)} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="https://… link da imagem" /></div>
                <button type="button" className="btn tonal sm" disabled={upl} onClick={() => fileRef.current?.click()}><I.image size={18} /> {upl ? 'Enviando…' : 'Enviar do aparelho'}</button>
              </div>
            </div>
            <small className="muted">Sem foto aqui, o app busca uma na internet sozinho. Use este campo para trocar uma foto errada.</small>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={onPhoto} />
          </div>

          <button className="btn" disabled={!ok || busy || (f.image_url && !/^https:\/\//.test(f.image_url) && !f.image_url.startsWith('blob:'))} onClick={submit}><I.check /> {busy ? 'Salvando…' : f.id ? 'Salvar alterações' : 'Salvar link'}</button>
          {f.id && <button className="btn tonal" onClick={() => setF(EMPTY)}>Cancelar edição</button>}
        </motion.section>

        <section style={{ marginTop: 22 }}>
          <div className="sechead"><span className="row" style={{ gap: 8 }}><I.cart size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Links cadastrados</h2></span></div>
          {rows === null && <p className="small muted">Carregando…</p>}
          {rows?.length === 0 && <p className="small muted">Nenhum link ainda. O primeiro que você salvar aparece aqui.</p>}
          <div style={{ display: 'grid', gap: 8 }}>
            {rows?.map(o => (
              <div key={o.id} className={'card white of-row' + (o.active ? '' : ' off')}>
                <span className={'of-store ' + o.store}>{o.store === 'amazon' ? 'Amazon' : 'Mercado Livre'}</span>
                <button type="button" className="grow of-main" onClick={() => o.name !== ANY_WINE && edit(o)}>
                  <b className="ell" style={{ display: 'block' }}>{o.name === ANY_WINE ? 'Busca automática (vinhos sem link)' : o.name}</b>
                  <small className="muted ell" style={{ display: 'block' }}>{[o.producer, o.store === 'amazon' ? null : brl(o.price), o.active ? null : 'pausado'].filter(Boolean).join(' · ')}</small>
                </button>
                <button type="button" className={'switch' + (o.active ? ' on' : '')} role="switch" aria-checked={o.active} aria-label={o.active ? 'Pausar' : 'Ativar'} onClick={() => toggle(o)}><i /></button>
                <button type="button" className="iconbtn" onClick={() => del(o)} aria-label="Apagar"><I.close size={18} /></button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
