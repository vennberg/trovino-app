// Baú do Trovino: caixa de vinho em pastel chapado, com tampa que abre.
// Uma cor por raridade; usado nas missões, na tela de abrir o baú e no fim da lição.
import { motion } from 'motion/react';

export const CRATE = {
  common: { bg: '#FFD3A1', body: '#F6C489', plank: '#E3A866', lid: '#F4A340', band: '#FFE9A8', bandD: '#C77A1C', name: 'Comum' },
  rare: { bg: '#9FDCD1', body: '#45A498', plank: '#37877D', lid: '#2F7A72', band: '#FFD36E', bandD: '#C77A1C', name: 'Raro' },
  epic: { bg: '#BDB8F8', body: '#8F86EE', plank: '#776DDF', lid: '#6C61DA', band: '#FFD36E', bandD: '#C77A1C', name: 'Épico' },
  legendary: { bg: '#F9B8C5', body: '#E06A85', plank: '#C8536F', lid: '#5B2E37', band: '#FFD36E', bandD: '#C77A1C', name: 'Lendário' }
};

/** rarity: common|rare|epic|legendary · open: tampa aberta · dim: baú ainda bloqueado (cinza) */
export default function Crate({ rarity = 'rare', open = false, dim = false, size = 120, glow = false, className = '' }) {
  const c = CRATE[rarity] || CRATE.rare;
  return (
    <svg className={'crate ' + className + (dim ? ' dim' : '')} viewBox="0 0 240 210" width={size} height={size * 0.875} aria-hidden="true" style={{ overflow: 'visible' }}>
      {glow && open && (
        <g className="crate-glow">
          <circle cx="120" cy="96" r="92" fill="#FFF6C9" opacity=".55" />
          <circle cx="120" cy="96" r="58" fill="#FFFBE6" opacity=".8" />
        </g>
      )}
      <ellipse cx="120" cy="196" rx="92" ry="10" fill="rgba(30,26,29,.14)" />
      {/* corpo */}
      <rect x="28" y="98" width="184" height="94" rx="16" fill={c.body} />
      <path d="M28 128h184M28 158h184" stroke={c.plank} strokeWidth="4" />
      {/* interior quando aberto */}
      {open && <path d="M36 100 Q120 84 204 100 L204 108 L36 108 Z" fill="#2A1A22" />}
      {/* tiras verticais do corpo */}
      <rect x="58" y="98" width="22" height="94" fill={c.band} />
      <rect x="160" y="98" width="22" height="94" fill={c.band} />
      <path d="M58 188h22M160 188h22" stroke={c.bandD} strokeWidth="6" />
      {/* aro */}
      <rect x="24" y="96" width="192" height="14" rx="7" fill={c.band} />
      <rect x="24" y="106" width="192" height="4" fill={c.bandD} opacity=".55" />
      {/* tampa */}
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
    </svg>
  );
}
