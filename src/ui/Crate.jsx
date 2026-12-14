// Baú do Trovino: caixa de vinho em pastel chapado, com tampa que abre.
// Uma cor por raridade; usado nas missões, na tela de abrir o baú e no fim da lição.
import { motion } from 'motion/react';
import { useId } from 'react';

export const CRATE = {
  common: { bg: '#FFD3A1', body: '#F6C489', plank: '#E3A866', lid: '#F4A340', band: '#FFE9A8', bandD: '#C77A1C', name: 'Comum' },
  rare: { bg: '#9FDCD1', body: '#45A498', plank: '#37877D', lid: '#2F7A72', band: '#FFD36E', bandD: '#C77A1C', name: 'Raro' },
  epic: { bg: '#BDB8F8', body: '#8F86EE', plank: '#776DDF', lid: '#6C61DA', band: '#FFD36E', bandD: '#C77A1C', name: 'Épico' },
  legendary: { bg: '#F9B8C5', body: '#E06A85', plank: '#C8536F', lid: '#5B2E37', band: '#FFD36E', bandD: '#C77A1C', name: 'Lendário' }
};

/** rarity: common|rare|epic|legendary · open: tampa aberta · dim: baú ainda bloqueado (cinza) */
/* garrafa que sobe de dentro do baú: fica recortada acima da boca da caixa e atrás da frente */
const PopBottle = ({ clip }) => (
  <g clipPath={`url(#${clip})`}>
    <motion.g initial={{ y: 150 }} animate={{ y: 0 }} transition={{ delay: 0.25, duration: 0.75, ease: [0.34, 1.56, 0.64, 1] }}>
      <path d="M113 -40h14v26c0 7 9 11 9 23v74a7 7 0 01-7 7h-18a7 7 0 01-7-7V9c0-12 9-16 9-23z" fill="#3A1A24" />
      <rect x="113" y="-40" width="14" height="12" rx="2" fill="#C77A1C" />
      <rect x="107" y="30" width="26" height="36" rx="3" fill="#FBF6D9" />
      <path d="M112 40h16M112 47h16M115 54h10" stroke="#5B2E37" strokeWidth="2" strokeLinecap="round" />
      <path d="M109 12c2-8 5-11 5-20" stroke="rgba(255,255,255,.35)" strokeWidth="3" fill="none" strokeLinecap="round" />
    </motion.g>
  </g>
);

export default function Crate({ rarity = 'rare', open = false, dim = false, size = 120, glow = false, pop = false, className = '' }) {
  const c = CRATE[rarity] || CRATE.rare;
  const clip = 'crclip' + useId().replace(/:/g, '');
  const lid = (
      <motion.g
        initial={false}
        animate={open ? { y: -46, rotate: -16, x: -8 } : { y: 0, rotate: 0, x: 0 }}
        transition={open ? { type: 'spring', stiffness: 260, damping: 14 } : { duration: 0.2 }}
        style={{ originX: 0, originY: 0.76 }}>
        <path d="M24 100 V72 Q24 36 62 36 H178 Q216 36 216 72 V100 Z" fill={c.lid} />
        <path d="M40 54 Q48 44 66 44 H174" stroke="rgba(255,255,255,.32)" strokeWidth="7" strokeLinecap="round" fill="none" />
        <rect x="58" y="36" width="22" height="64" fill={c.band} />
        <rect x="160" y="36" width="22" height="64" fill={c.band} />
        {/* fecho: gota de vinho na placa */}
        <rect x="96" y="80" width="48" height="40" rx="14" fill={c.band} />
        <rect x="96" y="112" width="48" height="8" rx="4" fill={c.bandD} opacity=".55" />
        <path d="M120 88 C112 98 109 103 109 107 a11 11 0 0 0 22 0 C131 103 128 98 120 88 Z" fill="#5B2E37" />
        <circle cx="116" cy="105" r="3" fill="rgba(255,255,255,.5)" />
      </motion.g>
  );
  return (
    <svg className={'crate ' + className + (dim ? ' dim' : '')} viewBox="0 0 240 210" width={size} height={size * 0.875} aria-hidden="true" style={{ overflow: 'visible' }}>
      {glow && open && (
        <g className="crate-glow">
          <circle cx="120" cy="96" r="92" fill="#FFF6C9" opacity=".55" />
          <circle cx="120" cy="96" r="58" fill="#FFFBE6" opacity=".8" />
        </g>
      )}
      <defs><clipPath id={clip}><rect x="0" y="-300" width="240" height="404" /></clipPath></defs>
      <ellipse cx="120" cy="196" rx="92" ry="10" fill="rgba(30,26,29,.14)" />
      {open && lid}
      {open && <path d="M30 104 Q120 58 210 104 Z" fill="#2A1A22" />}
      {open && pop && <PopBottle clip={clip} />}
      {/* corpo */}
      <rect x="28" y="98" width="184" height="94" rx="16" fill={c.body} />
      <path d="M28 128h184M28 158h184" stroke={c.plank} strokeWidth="4" />
      {/* tiras verticais do corpo */}
      <rect x="58" y="98" width="22" height="94" fill={c.band} />
      <rect x="160" y="98" width="22" height="94" fill={c.band} />
      <path d="M58 188h22M160 188h22" stroke={c.bandD} strokeWidth="6" />
      {/* aro */}
      <rect x="24" y="96" width="192" height="14" rx="7" fill={c.band} />
      <rect x="24" y="106" width="192" height="4" fill={c.bandD} opacity=".55" />
      {!open && lid}
    </svg>
  );
}
