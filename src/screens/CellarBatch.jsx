// Adicionar lote: uma foto com várias garrafas → a IA lê os rótulos e conta → a pessoa confere e guarda na adega.
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { askAlerts, cellarKey, styleOf, windowOf } from '../game/cellar.js';
import { aiConsent, setAiConsent } from '../game/compliance.js';
import { premiumActive, scansLeft } from '../game/premium.js';
import { prepareImage, scanAvailable, scanBatch } from '../game/scan.js';
import { actions, useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { EASE, Sheet, buzz, sfx, useToast } from '../ui/kit.jsx';
import { BottlePic } from './CellarKit.jsx';

const THIS_YEAR = new Date().getFullYear();
const BARRICA = 'img/mascots/barril-think.webp';
const LOW = 0.6; // abaixo disto a linha pede conferência

const Step = ({ value, onChange, min, max, label, wide }) => (
  <div className={'cl-step sm' + (wide ? ' wide' : '')} role="group" aria-label={label}>
    <button type="button" onClick={() => { onChange(Math.max(min, value - 1)); sfx('tap'); }} disabled={value <= min} aria-label="Menos">−</button>
    <b className="num">{value}</b>
    <button type="button" onClick={() => { onChange(Math.min(max, value + 1)); sfx('tap'); }} disabled={value >= max} aria-label="Mais">+</button>
  </div>
);

/** Dicas de foto: a leitura em lote só é confiável com rótulos legíveis. */
const Tips = () => (
  <div className="bt-warn">
    <b><I.bulb size={18} /> A foto precisa ser boa para a leitura ser confiável</b>
    <ul>
      <li>Rótulos virados para a câmera, uma garrafa ao lado da outra, sem esconder nenhuma.</li>
      <li>Boa luz e sem reflexo forte em cima do rótulo.</li>
      <li>Perto o bastante para ler o nome do vinho. Até 8 garrafas por foto funciona melhor.</li>
      <li>Celular parado: foto tremida derruba a leitura.</li>
    </ul>
    <small>Você confere a lista e ajusta as quantidades antes de guardar.</small>
  </div>
);

export function BatchSheet({ open, onClose, nav }) {
  const s = useGame();
  const toast = useToast();
  const cam = useRef(null), gallery = useRef(null);
  const [phase, setPhase] = useState('intro'); // intro | reading | review | error
  const [photo, setPhoto] = useState(null);
  const [res, setRes] = useState(null);
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState('');
  const [notify, setNotify] = useState(true);

  const reset = () => { setPhase('intro'); setPhoto(null); setRes(null); setRows([]); setMsg(''); };
  const close = () => { onClose(); setTimeout(reset, 400); };

  const pick = which => {
    sfx('tap');
    if (!scanAvailable) { setMsg('O leitor precisa falar com o servidor do Trovino, e esta prévia não tem acesso à internet.'); setPhase('error'); return; }
    if (scansLeft(s) <= 0) {
      if (premiumActive()) { toast({ kicker: 'Leitor de rótulos', text: 'Você chegou ao limite de leituras deste mês. Ele renova no dia 1º.' }); return; }
      close(); nav?.push('premium', { reason: 'scan' }); return;
    }
    if (!aiConsent()) setAiConsent(true); // o aviso de consentimento está logo acima do botão
    (which === 'cam' ? cam : gallery).current?.click();
  };
  const onFile = e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) run(f); };
  const run = async file => {
    setPhase('reading'); setMsg(''); sfx('iris');
    try {
      // lote: rótulos pequenos numa foto grande, então vai com mais resolução que a leitura de um rótulo
      const im = await prepareImage(file, 2000, 0.85);
      setPhoto(im.preview);
      const r = await scanBatch(im.base64);
      if (!r?.items?.length) {
        setMsg(r?.tip || 'Não consegui identificar nenhum vinho nessa foto. Chegue mais perto, com os rótulos virados para a câmera.');
        setPhase('error'); sfx('no'); return;
      }
      setRes(r);
      setRows(r.items.map((it, i) => {
        const sparkling = /espum/i.test(it.wine?.wine_type || '') || it.wine?.style === 'espumante';
        return { i, on: true, wine: it.wine, qty: it.count || 1, vintage: it.vintage || THIS_YEAR - 2, nv: !it.vintage && sparkling, read: !!it.vintage, low: (it.confidence ?? 0) < LOW };
      }));
      setPhase('review'); sfx('unlock'); buzz([15, 30, 40]);
    } catch (err) { setMsg(err.message || 'Algo deu errado.'); setPhase('error'); sfx('no'); }
  };

  const patch = (i, p) => setRows(rs => rs.map(r => (r.i === i ? { ...r, ...p } : r)));
  const chosen = rows.filter(r => r.on && r.qty > 0);
  const total = chosen.reduce((n, r) => n + r.qty, 0);

  const save = () => {
    for (const r of chosen) {
      const w = r.wine, v = r.nv ? null : r.vintage;
      const win = windowOf(w, v);
      const wineKey = w.id;
      actions.cellarAdd({ key: cellarKey(wineKey, v), wineKey, id: w.id, name: w.name, producer: w.producer, wine_type: w.wine_type, grapes: w.grapes, country: w.country, region: w.region, appellation: w.appellation, style: styleOf(w), drink_from: w.drink_from, drink_to: w.drink_to, description: w.description, pairings: w.pairings, vintage: v, qty: r.qty, from: win.from, to: win.to, notify });
    }
    sfx('unlock'); buzz([10, 30, 20]);
    toast({ kicker: 'Gestão de Adega', text: `${total} ${total === 1 ? 'garrafa guardada' : 'garrafas guardadas'} de ${chosen.length} ${chosen.length === 1 ? 'vinho' : 'vinhos'}. Eu aviso na hora certa de abrir cada uma.` });
    if (notify) askAlerts();
    close();
  };

  const warn = res && (res.quality !== 'boa' || res.unidentified > 0);

  return (
    <Sheet open={open} onClose={close}>
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={onFile} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={phase} className="cl-keep bt" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: EASE }}>
          {phase === 'intro' && <>
            <span className="chip amber" style={{ justifySelf: 'start' }}><I.sparkle /> Novo</span>
            <h2 className="h1">Adicionar lote</h2>
            <p className="small muted">Tire uma foto com várias garrafas. Eu leio os rótulos, conto quantas tem de cada vinho e você confere antes de guardar.</p>
            <Tips />
            {!aiConsent() && <p className="bt-consent">A foto vai para o servidor do Trovino e é lida pela Anthropic (modelo Claude). Só a foto é enviada. Ao continuar, você concorda com essa leitura.</p>}
            <button className="btn" onClick={() => pick('cam')}><I.camera /> Tirar foto do lote</button>
            <button className="btn tonal" onClick={() => pick('gallery')}><I.image /> Escolher da galeria</button>
          </>}

          {phase === 'reading' && <>
            <h2 className="h1">Lendo as garrafas…</h2>
            <div className="bt-photo reading">{photo && <img src={photo} alt="" />}<i /></div>
            <p className="small muted" style={{ textAlign: 'center' }}>Leio cada rótulo e conto as garrafas iguais. Leva uns segundos.</p>
          </>}

          {phase === 'error' && <>
            <img src={BARRICA} alt="" style={{ width: 84, justifySelf: 'center' }} />
            <h2 className="h1" style={{ textAlign: 'center' }}>Não deu desta vez</h2>
            <p className="small" style={{ textAlign: 'center' }}>{msg}</p>
            <Tips />
            <button className="btn" onClick={reset}><I.camera /> Tentar outra foto</button>
          </>}

          {phase === 'review' && res && <>
            <h2 className="h1">Confira o lote</h2>
            <p className="small muted">Achei {res.items.reduce((n, it) => n + it.count, 0)} garrafas de {res.items.length} {res.items.length === 1 ? 'vinho' : 'vinhos'}. Ajuste o que estiver errado e desmarque o que não quer guardar.</p>
            {photo && <div className="bt-photo"><img src={photo} alt="Foto do lote" /></div>}
            {warn && (
              <div className="bt-warn soft">
                <b><I.bulb size={18} /> {res.quality === 'ruim' ? 'A foto dificultou a leitura' : res.quality === 'regular' ? 'Parte da foto ficou difícil de ler' : 'Nem tudo deu para identificar'}</b>
                {res.tip && <span>{res.tip}</span>}
                {res.unidentified > 0 && <span>{res.unidentified} {res.unidentified === 1 ? 'garrafa ficou' : 'garrafas ficaram'} sem identificação. Adicione pelo leitor de rótulos, uma por vez.</span>}
              </div>
            )}
            <div className="bt-list">
              {rows.map(r => (
                <div key={r.i} className={'bt-row' + (r.on ? '' : ' off')}>
                  <button type="button" className="bt-check" aria-pressed={r.on} aria-label={r.on ? 'Não guardar este' : 'Guardar este'} onClick={() => { patch(r.i, { on: !r.on }); sfx('tap'); }}>{r.on && <I.check size={18} />}</button>
                  <span className="bt-pic"><BottlePic b={{ ...r.wine, style: styleOf(r.wine), id: r.wine.id, wineKey: r.wine.id }} h={64} /></span>
                  <div className="bt-info">
                    <b className="ell">{r.wine.name}</b>
                    <small className="ell">{[r.wine.producer, r.wine.region || r.wine.country].filter(Boolean).join(' · ')}</small>
                    {r.low && <span className="bt-low">Confira: leitura incerta</span>}
                    <div className="bt-ctl">
                      <span className="bt-lbl">{r.nv ? 'Sem safra' : r.read ? 'Safra lida' : 'Safra?'}</span>
                      {r.nv
                        ? <button type="button" className="chip line sm" onClick={() => patch(r.i, { nv: false })}>Tem safra</button>
                        : <Step value={r.vintage} onChange={v => patch(r.i, { vintage: v, read: true })} min={1950} max={THIS_YEAR} label="Safra" wide />}
                    </div>
                    {!r.nv && <button type="button" className="cl-link bt-nv" onClick={() => patch(r.i, { nv: true })}>Não tem safra</button>}
                    <div className="bt-ctl">
                      <span className="bt-lbl">Garrafas</span>
                      <Step value={r.qty} onChange={q => patch(r.i, { qty: q })} min={1} max={48} label="Quantidade" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <label className="cl-tog">
              <span><b>Me avisar</b><small>quando cada vinho entrar no ponto e na última chamada</small></span>
              <input type="checkbox" checked={notify} onChange={e => { setNotify(e.target.checked); sfx('tap'); }} />
              <i aria-hidden="true" />
            </label>
            <button className="btn" disabled={!total} onClick={save}><I.cellar /> Guardar {total} {total === 1 ? 'garrafa' : 'garrafas'}</button>
            <button className="btn tonal" onClick={reset}><I.camera /> Tirar outra foto</button>
          </>}
        </motion.div>
      </AnimatePresence>
    </Sheet>
  );
}
