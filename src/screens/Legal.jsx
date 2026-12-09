import { AnimatePresence, motion } from 'motion/react';
import { createContext, useContext, useState } from 'react';
import { CONTACT_EMAIL, DOCS, docUrl, mailto } from '../game/compliance.js';
import { openExternal } from '../game/native.js';
import { I } from '../ui/icons.jsx';
import { EASE, sfx } from '../ui/kit.jsx';

/* Leitor dos documentos legais (política de privacidade e termos), em tela cheia por cima de tudo.
   Os textos ficam em public/*.html: os mesmos arquivos vão para o site público (link na App Store). */
const Ctx = createContext(() => {});
export const useLegal = () => useContext(Ctx);

export function LegalHost({ children }) {
  const [doc, setDoc] = useState(null);
  const open = k => { sfx('sheet'); setDoc(k); };
  return (
    <Ctx.Provider value={open}>
      {children}
      <AnimatePresence>
        {doc && (
          <motion.div className="legal" role="dialog" aria-modal="true" aria-label={DOCS[doc].title}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.4, ease: EASE }}>
            <header className="appbar centered">
              <button className="iconbtn" onClick={() => { sfx('back'); setDoc(null); }} aria-label="Fechar"><I.close /></button>
              <div className="ttl"><small>Trovino</small><b>{DOCS[doc].title}</b></div>
              <span style={{ width: 44 }} />
            </header>
            <iframe title={DOCS[doc].title} src={docUrl(doc)} />
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}

/** Linha discreta com os links: Privacidade · Termos · Contato */
export function LegalLinks({ style }) {
  const open = useLegal();
  return (
    <p className="legal-links" style={style}>
      <button type="button" onClick={() => open('privacidade')}>Privacidade</button>
      <span>·</span>
      <button type="button" onClick={() => open('termos')}>Termos de uso</button>
      <span>·</span>
      <button type="button" onClick={() => openExternal(mailto('Contato pelo app'))}>{CONTACT_EMAIL}</button>
    </p>
  );
}
