// Peças da ficha do vinho: "É este vinho?", "Combina com você", "Como é na boca" e "Pergunte ao Barrica".
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { img, nameOf } from '../game/content.js';
import { barricaConsent, setBarricaConsent } from '../game/compliance.js';
import { MIN_NOTES, forYou, profileOf } from '../game/gosto.js';
import { askBarrica, canAsk } from '../game/prato.js';
import { fixScan } from '../game/scan.js';
import { I } from '../ui/icons.jsx';
import { BOUNCE, EASE, Img, Sheet, buzz, sfx, useToast } from '../ui/kit.jsx';
import { useLegal } from './Legal.jsx';
import '../styles/ficha.css';

const FACE = { think: 'img/mascots/barril-think.webp', hello: 'img/mascots/barril-hello.webp', jump: 'img/mascots/barril-jump.webp', robo: 'img/mascots/barril-robo.webp' };

/** Pedido de autorização do Barrica (foto do prato e perguntas). Chama onOk depois do "Concordo". */
export function useBarricaConsent() {
  const [next, setNext] = useState(null);
  const legal = useLegal();
  const guard = fn => { if (barricaConsent()) fn(); else setNext(() => fn); };
  const sheet = (
    <Sheet open={!!next} onClose={() => setNext(null)}>
      <div className="t-reveal">
        <span className="chip amber"><I.sparkle /> Resposta por inteligência artificial</span>
        <h2 className="h1" style={{ marginTop: 10 }}>Antes de falar com o Barrica</h2>
        <ul className="consent-list">
          <li><I.restaurant size={20} /><span>A foto do prato ou o texto que você escrever vai para o servidor do Trovino e é enviado à <b>Anthropic</b> (modelo Claude), que monta a resposta.</span></li>
          <li><I.shield size={20} /><span>Seu nome, sua conta e sua localização não vão junto. Evite escrever dados pessoais ou fotografar pessoas.</span></li>
          <li><I.image size={20} /><span>O Trovino não guarda a foto do prato nem a pergunta. Só conta quantas você fez no dia.</span></li>
          <li><I.tune size={20} /><span>Você pode desligar isto quando quiser em Perfil &gt; Preferências.</span></li>
        </ul>
        <button className="btn" style={{ marginTop: 16 }} onClick={() => { setBarricaConsent(true); const f = next; setNext(null); sfx('ok'); f?.(); }}><I.check /> Concordo, continuar</button>
        <button className="btn tonal" style={{ marginTop: 10 }} onClick={() => setNext(null)}>Agora não</button>
        <p className="legal-links" style={{ marginTop: 10 }}><button type="button" onClick={() => legal('privacidade')}>Ler a política de privacidade</button></p>
      </div>
    </Sheet>
  );
  return [guard, sheet];
}

/** "É este vinho?" quando a leitura ficou em dúvida; e o caminho para corrigir em qualquer leitura. */
export function ConfirmWine({ wine, scanId, doubt, read, onFixed }) {
  const toast = useToast();
  const [ok, setOk] = useState(!doubt);
  const [edit, setEdit] = useState(false);
  const [producer, setProducer] = useState(read?.producer || wine.producer || '');
  const [name, setName] = useState(read?.name || wine.name || '');
  const [busy, setBusy] = useState(false);
  const save = async e => {
    e.preventDefault();
    if (name.trim().length < 2 || busy) return;
    setBusy(true);
    try {
      const r = await fixScan(scanId, producer.trim(), name.trim());
      setEdit(false); setOk(true); sfx('ok'); buzz([10, 30]);
      toast({ kicker: 'Vinho corrigido', text: 'Obrigado! A ficha e o seu histórico já mudaram.' });
      onFixed?.(r.wine);
    } catch (err) { toast({ kicker: 'Não corrigido', text: err.message }); sfx('no'); }
    setBusy(false);
  };
  return (
    <>
      <AnimatePresence initial={false}>
        {!ok && (
          <motion.div className="fk-doubt" role="status" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0 }} transition={{ duration: 0.3, ease: EASE }}>
            <b>É este vinho?</b>
            <p>{read?.name ? <>No rótulo eu li “{[read.producer, read.name].filter(Boolean).join(' ')}”.</> : 'O rótulo ficou difícil de ler.'} Confirme para a sua nota ir para o vinho certo.</p>
            <div><button type="button" className="btn" onClick={() => { setOk(true); sfx('ok'); buzz(10); }}><I.check /> É este</button><button type="button" className="btn white" onClick={() => { setEdit(true); sfx('tap'); }}>Não, corrigir</button></div>
          </motion.div>
        )}
      </AnimatePresence>
      {ok && <button type="button" className="fk-fix" onClick={() => { setEdit(true); sfx('tap'); }}>Não é este vinho? Corrigir</button>}
      <Sheet open={edit} onClose={() => setEdit(false)}>
        <form className="t-reveal fk-form" onSubmit={save}>
          <h2 className="h1">Qual é o vinho?</h2>
          <p className="body">Escreva como está no rótulo.</p>
          <label><span>Vinícola ou produtor</span><input value={producer} onChange={e => setProducer(e.target.value.slice(0, 120))} placeholder="Ex.: Esporão" autoComplete="off" /></label>
          <label><span>Nome do vinho</span><input value={name} onChange={e => setName(e.target.value.slice(0, 160))} placeholder="Ex.: Bico Amarelo" autoComplete="off" required /></label>
          <button className="btn" disabled={busy || name.trim().length < 2}>{busy ? 'Corrigindo…' : 'Salvar'}</button>
        </form>
      </Sheet>
    </>
  );
}

/** Combina com você: nível + motivo em uma frase, a partir das notas da pessoa. */
const LOOK = { love: ['jump', '#DDEFE9', '#24635C'], good: ['hello', '#E8EBC6', '#5A5F1C'], new: ['think', '#E4E1FD', '#4A41A8'], meh: ['think', '#FFE3C7', '#8A4B00'], need: ['hello', '#F5EFE7', '#5E5459'] };
export function ForYou({ wine, scans }) {
  const f = useMemo(() => forYou(wine, scans), [wine, scans]);
  const [face, bg, ink] = LOOK[f.level];
  return (
    <motion.section className="fk-you" style={{ '--bg': bg, '--ik': ink }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.45, ease: EASE }}>
      <img src={FACE[face]} alt="" />
      <div>
        <small>Combina com você?</small>
        {f.level === 'need'
          ? <><b>Ainda estou te conhecendo</b><p>Dê nota a mais {f.left} {f.left === 1 ? 'vinho' : 'vinhos'} e eu digo se uma garrafa tem a sua cara.</p>
              <span className="fk-dots" role="img" aria-label={`${f.n} de ${MIN_NOTES} notas`}>{Array.from({ length: MIN_NOTES }, (_, k) => <I.star key={k} size={20} fill={k < f.n} />)}</span></>
          : <><b>{f.title}</b><p>{f.text}</p></>}
      </div>
    </motion.section>
  );
}

/** Como é na boca: corpo, tanino e acidez com palavras nas pontas, aromas ilustrados e temperatura. */
const WORDS = {
  corpo: ['Corpo', 'leve', 'encorpado', '#7A3E4A', ['Bem leve', 'Leve', 'Médio', 'Encorpado', 'Bem encorpado']],
  tanino: ['Tanino', 'macio', 'seca a boca', '#6C61DA', ['Quase nada', 'Macio', 'Médio', 'Firme', 'Bem firme']],
  acidez: ['Acidez', 'suave', 'dá água na boca', '#2F7A72', ['Bem suave', 'Suave', 'Média', 'Fresca', 'Bem fresca']]
};
const FROM = { leitura: 'Estimativa para este vinho, feita a partir do rótulo.', estilo: 'Perfil típico deste estilo de vinho. A garrafa pode variar.' };
export function Taste({ wine }) {
  const p = useMemo(() => profileOf(wine), [wine]);
  const keys = p.fam === 'tinto' ? ['corpo', 'tanino', 'acidez'] : ['corpo', 'acidez'];
  return (
    <section className="wsh-sec fk-taste">
      <div className="fk-head"><h2 className="wsh-h">Como é na boca</h2><span className="fk-temp">Sirva a {p.temp}</span></div>
      <div className="fk-bars">
        {keys.map((k, i) => {
          const [t, lo, hi, c, w] = WORDS[k], v = p[k];
          return (
            <div key={k} style={{ '--c': c }}>
              <span className="fk-lab"><b>{t}</b><em>{w[Math.round(v) - 1]}</em></span>
              <span className="fk-rail" role="img" aria-label={`${t}: ${String(v).replace('.', ',')} de 5`}><motion.i initial={{ left: '0%' }} animate={{ left: `${((v - 1) / 4) * 100}%` }} transition={{ delay: 0.25 + i * 0.1, duration: 0.7, ease: BOUNCE }} /></span>
              <span className="fk-ends" aria-hidden="true"><small>{lo}</small><small>{hi}</small></span>
            </div>
          );
        })}
      </div>
      <h3 className="fk-sub">Cheiros para procurar na taça</h3>
      <div className="fk-aromas">
        {p.aromas.map((a, k) => (
          <motion.figure key={a} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + k * 0.06, duration: 0.35, ease: BOUNCE }}><Img src={img.aroma(a)} alt="" /><figcaption>{nameOf(a)}</figcaption></motion.figure>
        ))}
      </div>
      {p.guess.length > 0 && <p className="small muted fk-src">Uvas prováveis: {p.guess.join(', ')}. O rótulo não diz.</p>}
      <p className="small muted fk-src">{p.from === 'uva' ? `Perfil típico de ${p.grapes.map(g => g.name).join(' e ')}. A garrafa pode variar.` : FROM[p.from]}</p>
    </section>
  );
}

/** Porta para "Vai com o meu jantar?" */
export const DinnerDoor = ({ onClick }) => (
  <motion.button type="button" className="fk-dinner" onClick={onClick} whileTap={{ scale: 0.97 }}>
    <span className="fk-plates" aria-hidden="true"><img src={img.prato('picanha')} alt="" /><img src={img.prato('brie')} alt="" /></span>
    <span><b>Vai com o meu jantar?</b><small>Conte o prato e o Barrica responde</small></span><I.chevron />
  </motion.button>
);

/** Conversa com o Barrica: pedido de autorização, envio e respostas. Nada fica guardado. */
export function useBarricaChat({ wine = null, start = [] } = {}) {
  const [log, setLog] = useState(start); // { q, a, err }
  const [busy, setBusy] = useState(false);
  const [guard, consent] = useBarricaConsent();
  const talk = useRef(0); // conversa atual: a resposta de uma conversa já trocada é descartada
  const reset = () => { talk.current++; setLog([]); setBusy(false); };
  const send = (q, onSent) => {
    q = q.trim();
    if (q.length < 3 || busy) return;
    guard(async () => {
      const id = talk.current;
      setBusy(true); onSent?.(); sfx('tap');
      const past = log.filter(x => x.a).map(({ q, a }) => ({ q, a }));
      setLog(l => [...l, { q }]);
      const put = v => id === talk.current && setLog(l => l.map((x, i) => (i === l.length - 1 ? { ...x, ...v } : x)));
      try { const r = await askBarrica(q, wine, past); put({ a: r.answer }); sfx('unlock'); }
      catch (e) { put({ err: e.message }); sfx('no'); }
      if (id === talk.current) setBusy(false);
    });
  };
  return { log, busy, send, reset, consent };
}

export function ChatLog({ log }) {
  const end = useRef(null);
  useEffect(() => { if (log.length) end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [log]);
  return (
    <div className="fk-log" aria-live="polite">
      {log.map((l, i) => (
        <div key={i}><p className="q">{l.q}</p>{l.a ? <p className="a">{l.a}</p> : l.err ? <p className="a err">{l.err}</p> : <p className="a wait" aria-label="Barrica está pensando"><i /><i /><i /></p>}</div>
      ))}
      <span ref={end} />
    </div>
  );
}

export const ChatForm = ({ text, setText, busy, onSend, label }) => (
  <form className="fk-form-ask" onSubmit={e => { e.preventDefault(); onSend(text); }}>
    <input value={text} onChange={e => setText(e.target.value.slice(0, 300))} placeholder="Escreva sua pergunta" aria-label={label} enterKeyHint="send" />
    <button type="submit" disabled={busy || text.trim().length < 3} aria-label="Enviar pergunta"><I.up /></button>
  </form>
);

/** Pergunte ao Barrica: conversa curta sobre este vinho. */
export function AskBarrica({ wine, vintage }) {
  const [text, setText] = useState('');
  const { log, busy, send, reset, consent } = useBarricaChat({ wine: { ...wine, vintage } });
  useEffect(() => { reset(); setText(''); }, [wine.id, wine.name]); // eslint-disable-line react-hooks/exhaustive-deps
  const ideas = ['Preciso decantar?', 'Quanto tempo dura depois de aberto?', 'Que taça eu uso?'].filter(i => !log.some(l => l.q === i));
  return (
    <section className="fk-ask">
      <div className="fk-ask-top"><img src={FACE.robo} alt="" /><div><h2 className="wsh-h">Pergunte ao Barrica</h2><p>Sobre este vinho, sem vergonha de perguntar.</p></div></div>
      {!canAsk() ? <p className="small muted">Entre com uma conta para conversar com o Barrica.</p> : <>
        <ChatLog log={log} />
        <div className="fk-ideas">{ideas.map(i => <button key={i} type="button" disabled={busy} onClick={() => send(i)}>{i}</button>)}</div>
        <ChatForm text={text} setText={setText} busy={busy} onSend={q => send(q, () => setText(''))} label="Sua pergunta sobre este vinho" />
        <p className="small muted">Resposta feita por IA. Pode conter erros.</p>
      </>}
      {consent}
    </section>
  );
}
