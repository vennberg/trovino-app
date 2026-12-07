import { CAT_PT, RARITY_PT, img, wineBySlug, wineryBySlug } from '../game/content.js';

/* Cartas para o pacote de recompensas (Bonbon): selos, carimbos/vistos e vinhos. */
const RAR = { common: 'common', rare: 'rare', epic: 'holo', legendary: 'legend' };
const FRAME = {
  common: { bg: 'linear-gradient(160deg, #fff1f3 0%, #ffdfe6 100%)', ink: '#3a1d24', soft: '#3a1d2470' },
  rare: { bg: 'linear-gradient(160deg, #f1efff 0%, #dcd8ff 100%)', ink: '#2a2160', soft: '#2a216070' },
  epic: { bg: 'linear-gradient(155deg, #4a2296 0%, #321566 60%, #4b1f7d 100%)', ink: '#fbf6ff', soft: '#fbf6ff80' },
  legendary: { bg: 'linear-gradient(150deg, #ffe066 0%, #ffb020 38%, #ff6a3d 70%, #ff3d8b 100%)', ink: '#3b1200', soft: '#3b120080' },
  passport: { bg: 'linear-gradient(160deg, #fbf6d9 0%, #f2e4b0 100%)', ink: '#3a2a12', soft: '#3a2a1270' },
  wine: { bg: 'linear-gradient(155deg, #5b2e37 0%, #3f1d26 100%)', ink: '#fdf3f5', soft: '#fdf3f580' }
};

export const EDITION = {
  reward: { name: 'Conquistas', foil: '#6c61da', deep: '#45399e', hi: '#c9c4ff' },
  chest: { name: 'Baú da adega', foil: '#b44357', deep: '#5b2e37', hi: '#f7a8b8' }
};

export const markCard = (m, Fallback) => ({
  key: 'm-' + m.id,
  name: m.name.replace(/^Visto\s*(de|da|do)?\s*/i, ''),
  chip: m.kind === 'stamp' ? 'Carimbo' : 'Visto',
  no: 'Passaporte',
  rarity: m.kind === 'stamp' ? 'holo' : 'rare',
  rarityLabel: m.kind === 'stamp' ? 'País' : 'Região',
  frame: FRAME.passport,
  art: m.artInk ? <img src={m.artInk} alt="" draggable={false} /> : Fallback ? <Fallback name={m.name} /> : <span className="bb-emoji">🛂</span>
});

export const badgeCard = b => ({
  key: 'b-' + b.id,
  name: b.name,
  chip: `+${b.xp || 0} XP`,
  no: CAT_PT[b.cat] || 'Selo',
  rarity: RAR[b.rarity] || 'common',
  rarityLabel: RARITY_PT[b.rarity] || 'Comum',
  frame: FRAME[b.rarity] || FRAME.common,
  art: <img src={img.seal(b.cat, b.rarity)} alt="" draggable={false} />
});

export const wineCard = (slug, Bottle) => {
  const w = wineBySlug[slug];
  return {
    key: 'w-' + (slug || 'x'),
    name: w ? w.name : '?',
    chip: w ? 'Vinho' : '',
    no: w ? wineryBySlug[w.winery]?.name || '' : '',
    rarity: w ? RAR[w.rarity] || 'common' : 'common',
    rarityLabel: w ? RARITY_PT[w.rarity] : '',
    frame: FRAME.wine,
    art: Bottle ? <Bottle className="bb-bottle" /> : <span className="bb-emoji">🍷</span>
  };
};
