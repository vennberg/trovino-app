import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { FLAG } from '../game/content.js';
import { learnFor, prepareImage, rateScan, scanAvailable, scanLabel } from '../game/scan.js';
import { actions, useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { BOUNCE, Confetti, EASE, buzz, sfx, useToast } from '../ui/kit.jsx';

const TYPE_COLOR = { tinto: '#5b132b', branco: '#c9a23a', 'rosé': '#d8778d', espumante: '#c9a23a', fortificado: '#6f2c1a', sobremesa: '#b7791f' };
const fmtDate = t => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');

export function Stars({ value = 0, onChange, size = 34 }) {
  return (
    <div className="stars" role="radiogroup" aria-label="Sua nota">
      {[1, 2, 3, 4, 5].map(n => (
        <motion.button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`} className={n <= value ? 'on' : ''} disabled={!onChange}
          onClick={() => onChange?.(n)} whileTap={{ scale: 0.8 }} animate={n <= value ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.3, delay: n <= value ? n * 0.04 : 0 }}>
          <I.star size={size} fill={n <= value} />
        </motion.button>
      ))}
    </div>
  );
}

/* Ficha do vinho: usada no resultado da leitura e ao reabrir um rótulo do histórico. */
function WineSheet({ nav, wine, vintage, scanId, isNew, xp, initialRating, photo }) {
  const s = useGame();
  const toast = useToast();
  const [rating, setRating] = useState(initialRating || 0);
  const [saving, setSaving] = useState(false);
  const learn = learnFor(s, wine);
  const color = TYPE_COLOR[wine.wine_type] || '#5b132b';
  const rate = async n => {
    if (saving) return;
    const prev = rating;
    setRating(n); sfx('star', n - 1); buzz(10);
    if (!scanId) return;
    setSaving(true);
    try { await rateScan(scanId, n); actions.rateScan(scanId, n); }
    catch (e) { setRating(prev); toast({ kicker: 'Nota não salva', text: e.message }); }
    setSaving(false);
  };
  return (
    <motion.div className="wsheet" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="card white wsheet-top" style={{ '--wc': color }}>
        {photo ? <span className="wsheet-photo"><img src={photo} alt="Foto do rótulo" /></span> : <span className="wsheet-photo ph"><I.wine size={40} /></span>}
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="chips">
            {wine.wine_type && <span className="chip wsheet-type">{wine.wine_type}</span>}
            {isNew && <span className="chip amber t-pop"><I.sparkle /> Novo no catálogo</span>}
            {xp > 0 && <span className="chip gold t-pop">+{xp} XP</span>}
          </div>
          {wine.producer && <small className="eyebrow" style={{ display: 'block', marginTop: 8 }}>{wine.producer}</small>}
          <h1 className="h1">{wine.name}{vintage ? <em> {vintage}</em> : null}</h1>
          <p className="small muted" style={{ marginTop: 4 }}>{[wine.region, wine.country].filter(Boolean).join(' · ') || 'Origem não identificada no rótulo'}</p>
        </div>
      </div>

      <div className="card flat wsheet-rate">
        <span className="eyebrow">{rating ? 'Sua nota' : 'O que você achou?'}</span>
        <Stars value={rating} onChange={rate} />
        <span className="small muted">{wine.rating_count > 0 ? `Média no Trovino: ${String(wine.rating_avg).replace('.', ',')} em ${wine.rating_count} ${wine.rating_count === 1 ? 'nota' : 'notas'}` : 'Seja a primeira nota deste vinho no Trovino.'}</span>
      </div>

      <div className="wsheet-facts">
        {wine.grapes?.length > 0 && <div className="card flat"><span className="token"><I.grape size={20} /></span><div><small className="label">Uvas</small><b>{wine.grapes.join(', ')}</b></div></div>}
        {wine.appellation && <div className="card flat"><span className="token"><I.pin size={20} /></span><div><small className="label">Denominação</small><b>{wine.appellation}</b></div></div>}
        {wine.alcohol != null && <div className="card flat"><span className="token"><I.drop size={20} /></span><div><small className="label">Álcool</small><b>{String(wine.alcohol).replace('.', ',')}%</b></div></div>}
      </div>
      {wine.description && <p className="body wsheet-desc">{wine.description}</p>}
      {wine.pairings?.length > 0 && <div className="chips">{wine.pairings.map(p => <span key={p} className="chip line plain"><I.restaurant /> {p}</span>)}</div>}

      {/* a ponte com o jogo */}
      <div className="card wine wsheet-learn">
        <span className="eyebrow" style={{ color: 'var(--gold-soft)' }}><I.school size={16} style={{ verticalAlign: -3 }} /> Aprenda com esta garrafa</span>
        {learn.grape && <><b className="h2" style={{ color: '#fdf9f0' }}>{learn.grape.name}</b>{learn.grape.summary && <p className="small" style={{ opacity: 0.92 }}>{learn.grape.summary}</p>}</>}
        {!learn.grape && learn.region && <><b className="h2" style={{ color: '#fdf9f0' }}>{learn.region.name}</b>{learn.region.summary && <p className="small" style={{ opacity: 0.92 }}>{learn.region.summary}</p>}</>}
        {!learn.inGame && <p className="small" style={{ opacity: 0.92 }}>Este vinho vem de uma uva ou região que a jornada ainda não cobre. Ele já está no catálogo e entra na fila de novos conteúdos.</p>}
        {learn.lesson && (
          <button className="btn white" onClick={() => nav.push('lesson', { lessonId: learn.lesson.lesson.id }, { kind: 'pour' })}>
            <I.playc /> {learn.lesson.done ? 'Rever' : 'Jogar'}: {learn.lesson.lesson.title}
          </button>
        )}
        {!learn.lesson && learn.locked && <p className="note" style={{ color: 'rgba(253,249,240,.85)', marginTop: 4 }}><I.lock size={18} /><span>A lição "{learn.locked.lesson.title}" trata disso e abre mais adiante na jornada{learn.country ? ` ${FLAG[learn.country] || ''}` : ''}.</span></p>}
        {!learn.lesson && !learn.locked && learn.inGame && <button className="btn white" onClick={() => nav.home('jornada')}><I.compass /> Continuar a jornada</button>}
      </div>
      {wine.status === 'pending' && <p className="small muted" style={{ textAlign: 'center' }}>Ficha gerada pela leitura do rótulo, ainda sem revisão. Pode conter erros.</p>}
    </motion.div>
  );
}

export default function Scan({ nav, open }) {
  const s = useGame();
  const input = useRef(null);
  const gallery = useRef(null);
  const [phase, setPhase] = useState(open ? 'result' : 'idle'); // idle | reading | result | miss | error
  const [photo, setPhoto] = useState(null);
  const [res, setRes] = useState(open ? { wine: open, vintage: open.vintage, scan_id: open.scan, rating: open.rating } : null);
  const [msg, setMsg] = useState('');
  const [boom, setBoom] = useState(0);
  const scans = s.scans || [];

  const onFile = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhase('reading'); setMsg(''); sfx('iris');
    try {
      const im = await prepareImage(file);
      setPhoto(im.preview);
      const r = await scanLabel(im.base64);
      if (!r?.found) { setMsg(r?.reason || 'Não achei um rótulo de vinho nessa foto.'); setPhase('miss'); sfx('no'); return; }
      const w = r.wine;
      const got = actions.addScan({ id: w.id, scan: r.scan_id, name: w.name, producer: w.producer, wine_type: w.wine_type, grapes: w.grapes, country: w.country, region: w.region, appellation: w.appellation, alcohol: w.alcohol, description: w.description, pairings: w.pairings, status: w.status, vintage: r.vintage, rating: null });
      setRes({ ...r, xp: got.xp });
      setPhase('result'); sfx('unlock'); buzz([15, 30, 40]);
      if (r.is_new || got.xp) setTimeout(() => { setBoom(b => b + 1); sfx('win'); }, 350);
    } catch (err) { setMsg(err.message || 'Algo deu errado.'); setPhase('error'); sfx('no'); }
  };
  const pick = cam => { sfx('tap'); (cam ? input : gallery).current?.click(); };
  const reset = () => { setPhase('idle'); setRes(null); setPhoto(null); setMsg(''); };

  return (
    <div className="screen scan">
      <div className="paper" />
      <Confetti fire={boom} />
      <header className="appbar centered">
        <button className="iconbtn" onClick={() => (phase === 'result' && !open ? reset() : nav.pop())} aria-label={phase === 'result' && !open ? 'Nova leitura' : 'Fechar'}>{phase === 'result' && !open ? <I.back /> : <I.close />}</button>
        <div className="ttl"><small>Trovino</small><b>{phase === 'result' ? 'Ficha do vinho' : 'Ler um rótulo'}</b></div>
        <span className="statchip"><I.wine size={16} style={{ color: 'var(--wine)' }} /><b className="num">{scans.length}</b></span>
      </header>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={onFile} />

      <div className="scroll gut" style={{ paddingBottom: 30 }}>
        <AnimatePresence mode="wait">
          {phase === 'idle' && (
            <motion.div key="idle" className="scan-idle" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease: EASE }}>
              <div className="t-reveal" style={{ textAlign: 'center', display: 'grid', gap: 6, justifyItems: 'center' }}>
                <span className="chip amber"><I.scan /> Scanner de rótulos</span>
                <h1 className="display">Que vinho é <em>esse</em>?</h1>
                <p className="body">Fotografe o rótulo. O Trovino identifica o vinho, guarda a sua nota e mostra o que aprender com ele.</p>
              </div>
              <motion.button className="scan-target" onClick={() => pick(true)} disabled={!scanAvailable} whileTap={{ scale: 0.95 }} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease: BOUNCE, delay: 0.1 }} aria-label="Abrir a câmera">
                <span className="scan-corners" /><span className="scan-pulse" />
                <I.camera size={46} fill />
                <b>Abrir a câmera</b>
              </motion.button>
              {scanAvailable
                ? <button className="btn tonal" onClick={() => pick(false)}><I.image /> Escolher uma foto</button>
                : <p className="note"><I.lock size={20} /><span>O scanner precisa falar com o servidor do Trovino, e esta prévia não tem acesso à internet. Ele funciona no app do iPhone e no site publicado.</span></p>}
              {scans.length > 0 && (
                <section style={{ marginTop: 10 }}>
                  <div className="sechead"><span className="row" style={{ gap: 8 }}><I.history size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Seus rótulos</h2></span><span className="label" style={{ color: 'var(--outline)' }}>{scans.length}</span></div>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {scans.slice(0, 30).map(w => (
                      <button key={w.scan || w.id} className="card white scanrow" onClick={() => { sfx('tap'); nav.push('scan', { open: w }, { kind: 'push' }); }}>
                        <span className="scanrow-dot" style={{ background: TYPE_COLOR[w.wine_type] || '#5b132b' }}><I.wine size={18} /></span>
                        <span className="grow" style={{ minWidth: 0 }}><b className="ell" style={{ display: 'block' }}>{w.name}{w.vintage ? ` ${w.vintage}` : ''}</b><span className="small muted ell" style={{ display: 'block' }}>{[w.producer, w.country].filter(Boolean).join(' · ')}</span></span>
                        <span className="scanrow-meta">{w.rating ? <b className="num"><I.star size={14} fill /> {w.rating}</b> : <small>sem nota</small>}<small>{fmtDate(w.at)}</small></span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </motion.div>
          )}

          {phase === 'reading' && (
            <motion.div key="reading" className="scan-reading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="scan-frame">{photo && <img src={photo} alt="" />}<span className="scan-line" /><span className="scan-corners" /></div>
              <h2 className="h1" style={{ textAlign: 'center' }}>Lendo o rótulo…</h2>
              <p className="body muted" style={{ textAlign: 'center' }}>Produtor, uva, região e safra.</p>
            </motion.div>
          )}

          {(phase === 'miss' || phase === 'error') && (
            <motion.div key="miss" className="scan-reading" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {photo && <div className="scan-frame dim"><img src={photo} alt="" /></div>}
              <h2 className="h1" style={{ textAlign: 'center' }}>{phase === 'miss' ? 'Não consegui ler' : 'Algo deu errado'}</h2>
              <p className="body" style={{ textAlign: 'center' }}>{msg}</p>
              <p className="small muted" style={{ textAlign: 'center' }}>Dica: chegue perto, com o rótulo da frente inteiro e sem reflexo.</p>
              <button className="btn" onClick={() => pick(true)}><I.camera /> Tentar de novo</button>
              <button className="btn tonal" onClick={reset}>Voltar</button>
            </motion.div>
          )}

          {phase === 'result' && res && (
            <div key="result">
              <WineSheet nav={nav} wine={res.wine} vintage={res.vintage} scanId={res.scan_id} isNew={res.is_new} xp={res.xp} initialRating={res.rating} photo={photo} />
              {!open && <button className="btn tonal" style={{ marginTop: 14 }} onClick={() => pick(true)}><I.camera /> Ler outro rótulo</button>}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
