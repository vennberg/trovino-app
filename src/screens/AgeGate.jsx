import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { ageRange } from '../game/native.js';
import { setAge } from '../game/compliance.js';
import { I } from '../ui/icons.jsx';
import { EASE, sfx } from '../ui/kit.jsx';
import { LogoV } from '../ui/brand.jsx';
import { LegalLinks } from './Legal.jsx';

/* Portão de idade: aparece antes de tudo, para todos (inclusive convidados).
   No iPhone, se a Apple informar a faixa etária (Declared Age Range), ela decide sozinha. */
export default function AgeGate({ onDone, blocked: startBlocked = false }) {
  const [blocked, setBlocked] = useState(startBlocked);
  const [checking, setChecking] = useState(!startBlocked);

  useEffect(() => {
    if (startBlocked) return;
    let live = true;
    ageRange().then(r => {
      if (!live) return;
      if (r === 'minor') { setAge('minor'); setBlocked(true); }
      else if (r === 'adult') { setAge('ok'); onDone(); return; }
      setChecking(false);
    });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const yes = () => { sfx('ok'); setAge('ok'); onDone(); };
  const no = () => { sfx('no'); setAge('minor'); setBlocked(true); };

  return (
    <div className="screen agegate">
      <div className="paper rose" />
      <div className="scroll gut agegate-in">
        <LogoV width={150} animate />
        {checking ? (
          <span className="dots" style={{ marginTop: 30 }}><i /><i /><i /></span>
        ) : blocked ? (
          <motion.div className="card flat agegate-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
            <span className="token"><I.lock size={24} /></span>
            <h1 className="h1">Até breve!</h1>
            <p className="body">O Trovino fala sobre vinho e é só para maiores de 18 anos. Volte quando chegar a hora: a adega vai estar esperando.</p>
          </motion.div>
        ) : (
          <motion.div className="card flat agegate-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
            <span className="chip line"><span className="age18">+18</span> Conteúdo sobre bebida alcoólica</span>
            <h1 className="h1">Você tem 18 anos ou mais?</h1>
            <p className="body">O Trovino ensina sobre vinho e é destinado apenas a maiores de idade.</p>
            <button className="btn" onClick={yes}><I.check /> Sim, tenho 18 anos ou mais</button>
            <button className="btn tonal" onClick={no}>Não</button>
          </motion.div>
        )}
        <p className="moderation">Aprecie com moderação. Se beber, não dirija. Venda e consumo de bebidas alcoólicas proibidos para menores de 18 anos.</p>
        <LegalLinks />
      </div>
    </div>
  );
}
