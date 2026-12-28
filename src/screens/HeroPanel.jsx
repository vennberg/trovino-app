import { motion } from 'motion/react';
import { usePersona } from '../avatar/persona.jsx';
import { game } from '../game/content.js';
import { levelProgress, markEarned, titleOf } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { LogoH, LogoV } from '../ui/brand.jsx';
import { EASE, Tube } from '../ui/kit.jsx';

/* Painel lateral do explorador: aparece só em telas largas na horizontal
   (tela interna do iPhone Duo aberta, iPad). O personagem fica sempre em cena. */
export default function HeroPanel() {
  const s = useGame();
  const src = usePersona(s.profile || {}, titleOf(s.xp).stage, 'inteiro');
  if (!s.profile) return <aside className="hero-panel hero-empty" aria-hidden="true"><LogoV width={220} light /></aside>;
  const t = titleOf(s.xp), lv = levelProgress(s.xp), g = s.profile.g;
  const marks = game.marks.filter(m => markEarned(s, m)).length;
  return (
    <aside className="hero-panel">
      <span className="hero-rays" />
      <div className="hero-top">
        <LogoH height={30} light />
        <span className="chip amber"><I.seal /> Nív. {lv.level}</span>
      </div>
      <motion.img key={src || 'montando'} className="hero-char" src={src} alt="" draggable={false} initial={{ opacity: 0, y: 30, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease: EASE }} />
      <div className="hero-card">
        <small>{t.title[g]} · título {t.stage} de 6</small>
        <b>{s.profile.name}</b>
        <Tube pct={t.pct} gold style={{ marginTop: 8 }} />
        <span className="hero-xp">{s.xp.toLocaleString('pt-BR')} XP{t.next ? ` · faltam ${(t.next.xp - s.xp).toLocaleString('pt-BR')} para ${t.next[g]}` : ''}</span>
        <div className="hero-stats">
          <span><I.flame size={18} fill /><b>{s.streak.count || 0}</b><small>dias</small></span>
          <span><I.passport size={18} /><b>{marks}</b><small>vistos</small></span>
          <span><I.medal size={18} /><b>{Object.keys(s.badges).length}</b><small>selos</small></span>
          <span><I.gift size={18} /><b>{s.chests}</b><small>baús</small></span>
        </div>
      </div>
    </aside>
  );
}
