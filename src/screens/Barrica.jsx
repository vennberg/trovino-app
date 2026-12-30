// Pergunte ao Barrica, de qualquer tela principal: botão do topo (BarricaBtn) e a conversa em tela cheia.
// A conversa fica só na memória enquanto o app está aberto; nada é gravado no aparelho nem no servidor.
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { currentUser } from '../game/auth.js';
import { canAsk } from '../game/prato.js';
import { I } from '../ui/icons.jsx';
import { EASE, buzz, sfx } from '../ui/kit.jsx';
import { ChatForm, ChatLog, useBarricaChat } from './FichaKit.jsx';

/** Botão do Barrica no topo. from: de onde a pessoa veio, para as perguntas sugeridas combinarem com a tela. */
export const BarricaBtn = ({ nav, from }) => (
  <button type="button" className="bq-btn" aria-label="Pergunte ao Barrica" onClick={e => { sfx('tap'); buzz(8); nav.push('barrica', { from }, { kind: 'iris', event: e }); }}>
    <span><img src="img/mascots/barril-robo.webp" alt="" draggable={false} /></span><i aria-hidden="true">?</i>
  </button>
);

const IDEAS = {
  geral: ['Como escolher um vinho no mercado?', 'O que quer dizer vinho seco?', 'Qual vinho para quem está começando?', 'Que vinho levar para um churrasco?'],
  adega: ['Quais vinhos vale a pena guardar?', 'Onde guardar vinho sem ter adega?', 'Vinho aberto dura quanto tempo?', 'Qual a temperatura certa para servir?'],
  estudo: ['O que é tanino?', 'O que muda de uma uva para outra?', 'O que é terroir?', 'Por que alguns vinhos passam em barril?']
};
let kept = { who: null, log: [] }; // troca de conta começa outra conversa

/* teclado do iPhone aberto: a tela encolhe para a parte visível, e o campo de texto fica logo acima do teclado */
function useKeyboardFit(ref) {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const fit = () => {
      const el = ref.current;
      if (!el) return;
      const open = window.innerHeight - vv.height > 120 && vv.scale === 1;
      el.style.top = open ? `${vv.offsetTop}px` : '';
      el.style.height = open ? `${vv.height}px` : '';
      el.style.bottom = open ? 'auto' : '';
      el.classList.toggle('kb', open);
    };
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); };
  }, [ref]);
}

export default function Barrica({ nav, from }) {
  const who = currentUser();
  if (kept.who !== who) kept = { who, log: [] };
  const chat = useBarricaChat({ start: kept.log });
  const { log } = chat;
  const [text, setText] = useState('');
  const page = useRef(null);
  useKeyboardFit(page);
  useEffect(() => { kept.log = log.filter(l => l.a); }, [log]);
  const ideas = (IDEAS[from] || IDEAS.geral).filter(i => !log.some(l => l.q === i));
  const go = to => { sfx('tap'); nav.push(to, {}, { kind: 'push' }); };
  return (
    <div className="screen bq" ref={page}>
      <div className="paper pz-bg" />
      <header className="appbar centered">
        <button className="iconbtn" onClick={() => nav.pop()} aria-label="Fechar"><I.close /></button>
        <div className="ttl"><small>Seu especialista em vinhos</small><b>Pergunte ao Barrica</b></div>
        <span style={{ width: 46 }} />
      </header>
      <div className="scroll gut bq-body">
        <motion.div className="dn-say" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>
          <img src="img/mascots/barril-robo.webp" alt="" /><p>Oi! O que você quer saber sobre vinho? Aqui não existe pergunta boba.</p>
        </motion.div>
        {canAsk() ? <>
          <ChatLog log={log} />
          {!log.length && (
            <div className="bq-doors">
              <button type="button" onClick={() => go('jantar')}><img src="img/pratos/picanha.webp" alt="" /><b>Vinho para o jantar</b></button>
              <button type="button" onClick={() => go('scan')}><I.camera size={30} fill /><b>Ler um rótulo</b></button>
            </div>
          )}
          <div className="fk-ideas">{ideas.slice(0, log.length ? 2 : 4).map(i => <button key={i} type="button" disabled={chat.busy} onClick={() => chat.send(i)}>{i}</button>)}</div>
        </> : (
          <div className="bq-login">
            <p>Para conversar comigo, entre com uma conta. Seu progresso vai junto.</p>
            <button type="button" className="btn" onClick={() => nav.home('perfil')}>Ir para o Perfil</button>
          </div>
        )}
      </div>
      {canAsk() && (
        <div className="bq-foot">
          <ChatForm text={text} setText={setText} busy={chat.busy} onSend={q => chat.send(q, () => setText(''))} label="Sua pergunta sobre vinho" />
          <p className="small muted">Resposta feita por IA. Pode conter erros.</p>
        </div>
      )}
      {chat.consent}
    </div>
  );
}
