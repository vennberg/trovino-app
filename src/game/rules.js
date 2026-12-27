// Regras do jogo: XP, níveis, títulos, desbloqueios, vistos, carimbos e selos.
import { SCHOOL, game, units, unitsOf, unitByCode, lessonIndex, regionBySlug } from './content.js';

export const PASS = 80;
export const XP = { correct: 10, challenge: 5, combo: 2, perfect: 20, unit: 50, firstUnitFloor: 300 };

// XP acumulado para chegar ao nível n: 5n² + 45n − 50 (nível 1 = 0)
export const xpForLevel = n => 5 * n * n + 45 * n - 50;
export const levelOf = xp => {
  let n = 1;
  while (xpForLevel(n + 1) <= xp) n++;
  return n;
};
export const levelProgress = xp => {
  const n = levelOf(xp), a = xpForLevel(n), b = xpForLevel(n + 1);
  return { level: n, into: xp - a, span: b - a, pct: (xp - a) / (b - a) };
};

export const TITLES = [
  { xp: 0, m: 'Viajante', f: 'Viajante', line: 'Mochila nas costas, taça vazia e curiosidade.' },
  { xp: 300, m: 'Curioso', f: 'Curiosa', line: 'Já pergunta o que tem na garrafa.' },
  { xp: 1500, m: 'Apreciador', f: 'Apreciadora', line: 'Reconhece um bom vinho pelo nariz.' },
  { xp: 5000, m: 'Conhecedor', f: 'Conhecedora', line: 'Lê um rótulo como quem lê um mapa.' },
  { xp: 15000, m: 'Sommelier', f: 'Sommelière', line: 'Serve, explica e harmoniza de olhos fechados.' },
  { xp: 40000, m: 'Grand Cru', f: 'Grand Cru', line: 'O topo da adega. Traje de gala.' }
];
export const titleOf = xp => {
  let i = 0;
  TITLES.forEach((t, k) => { if (xp >= t.xp) i = k; });
  const next = TITLES[i + 1] || null;
  return { index: i, stage: i + 1, title: TITLES[i], next, pct: next ? (xp - TITLES[i].xp) / (next.xp - TITLES[i].xp) : 1 };
};
export const titleName = (xp, g) => titleOf(xp).title[g === 'f' ? 'f' : 'm'];

/* ---------- progresso ---------- */
export const lessonDone = (s, id) => {
  const r = s.lessons[id];
  if (!r) return false;
  return lessonIndex[id]?.lesson.kind === 'checkpoint' ? r.best >= PASS : true;
};
export const unitProgress = (s, u) => {
  const done = u.lessons.filter(l => lessonDone(s, l.id)).length;
  return { done, total: u.lessons.length, pct: done / u.lessons.length, complete: done === u.lessons.length };
};
export const countryProgress = (s, c) => {
  const us = unitsOf(c);
  const ls = us.flatMap(u => u.lessons);
  const done = ls.filter(l => lessonDone(s, l.id)).length;
  return { done, total: ls.length, pct: ls.length ? done / ls.length : 0, complete: ls.length > 0 && done === ls.length, units: us.filter(u => unitProgress(s, u).complete).length, unitTotal: us.length };
};
// A Escola do Vinho é o caminho principal, em etapas (school.stages). Os países são Desafios à parte: opcionais,
// abrem todos juntos quando a pessoa passa na prova do básico (school.gate) e valem mais pontos. Sem gate, vale o antigo: terminar a unidade 1 da escola.
export const CHAIN = ['ar', 'br', 'cl'];
export const TRACKS = [SCHOOL, ...CHAIN];
export const atlasOpen = s => {
  const gate = game.school?.gate;
  if (gate?.lesson) return (s.lessons[gate.lesson]?.best || 0) >= (gate.passThreshold || PASS);
  const u = unitsOf(SCHOOL)[0];
  return !u || unitProgress(s, u).complete;
};
export const countryUnlocked = (s, c) => (c === SCHOOL ? true : CHAIN.includes(c) && atlasOpen(s));
/** desafio final do país: a unidade que traz a prova do passaporte */
export const isFinal = u => u.country !== SCHOOL && u.lessons.some(l => l.kind === 'checkpoint');
/** pontos por acerto: os Desafios pagam mais que o caminho principal */
export const xpPerHit = u => XP.correct + (u && u.country !== SCHOOL ? XP.challenge : 0);
export const LEVELS = {
  1: { name: 'Leve', tip: 'Dá para encarar assim que passar na Prova do básico.' },
  2: { name: 'Médio', tip: 'Fica mais fácil depois da etapa 3 da Escola.' },
  3: { name: 'Expert', tip: 'Fica mais fácil depois da etapa 5 da Escola, a do vinhedo.' }
};
// na Escola, uma unidade abre a outra; nos países, a ordem é livre e só o desafio final espera os demais
export const unitUnlocked = (s, u) => {
  if (!countryUnlocked(s, u.country)) return false;
  const us = unitsOf(u.country);
  if (u.country !== SCHOOL) return !isFinal(u) || us.every(x => x === u || unitProgress(s, x).complete);
  const i = us.indexOf(u);
  // lição extra (extra: true) não trava: quem já tinha passado da unidade continua de onde estava
  return i === 0 || us[i - 1].lessons.every(l => l.extra || lessonDone(s, l.id));
};
export const lessonUnlocked = (s, u, i) => unitUnlocked(s, u) && u.lessons.slice(0, i).every(l => l.extra || lessonDone(s, l.id));
/** primeira lição por fazer de uma unidade aberta */
export const nextInUnit = (s, u) => {
  if (!unitUnlocked(s, u)) return null;
  const index = u.lessons.findIndex(l => !lessonDone(s, l.id));
  return index < 0 ? null : { unit: u, lesson: u.lessons[index], index };
};
const firstOpenIn = (s, c) => {
  for (const u of unitsOf(c)) { const n = nextInUnit(s, u); if (n) return n; }
  return null;
};
/** próxima lição do jogador: segue a Escola, a não ser que a pessoa tenha escolhido um país (s.focus) */
export const nextLesson = (s, track) => {
  const order = [...new Set([track || s.focus, SCHOOL, ...CHAIN].filter(Boolean))];
  for (const c of order) if (countryUnlocked(s, c)) { const n = firstOpenIn(s, c); if (n) return n; }
  return null;
};
export const totals = s => {
  const ls = units.flatMap(u => u.lessons);
  return { lessons: ls.filter(l => lessonDone(s, l.id)).length, lessonTotal: ls.length };
};

/* ---------- domínio ---------- */
export const mastered = (s, slug) => (s.mastery[slug]?.c || 0) >= 2;
export const strength = (s, slug) => Math.min(1, (s.mastery[slug]?.c || 0) / 3);

/* ---------- passaporte ---------- */
export const markEarned = (s, m) => {
  if (m.kind === 'visa') return !!(m.unit && unitByCode[m.unit] && unitProgress(s, unitByCode[m.unit]).complete);
  return countryProgress(s, m.country).complete;
};

/* ---------- selos: avaliador da DSL de regras ---------- */
const descendants = slug => {
  const out = new Set([slug]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const r of game.regions) if (r.parent && out.has(r.parent) && !out.has(r.slug)) { out.add(r.slug); grew = true; }
  }
  return out;
};
const scopeUnits = sc => {
  if (!sc) return units;
  if (sc.unit) return unitByCode[sc.unit] ? [unitByCode[sc.unit]] : [];
  if (sc.country) return unitsOf(sc.country);
  if (sc.region) { const d = descendants(sc.region); return units.filter(u => d.has(u.region)); }
  return units;
};
const scopeEntities = sc => {
  const set = new Set();
  for (const u of scopeUnits(sc)) for (const l of u.lessons) for (const e of l.exercises) for (const r of e.refs) set.add(r);
  if (sc?.region) { const d = descendants(sc.region); for (const x of [...set]) if (regionBySlug[x] && !d.has(x)) set.delete(x); }
  return [...set];
};
const metric = (s, r) => {
  const sc = r.scope, f = r.filter || {};
  switch (r.metric) {
    case 'lesson_completion_pct': {
      const ls = scopeUnits(sc).flatMap(u => u.lessons);
      return ls.length ? (100 * ls.filter(l => lessonDone(s, l.id)).length) / ls.length : 0;
    }
    case 'units_completed_pct': {
      const us = scopeUnits(sc);
      return us.length ? (100 * us.filter(u => unitProgress(s, u).complete).length) / us.length : 0;
    }
    case 'entity_mastered': return mastered(s, f.slug) ? 1 : 0;
    case 'entities_mastered': return (f.slugs || []).filter(x => mastered(s, x)).length;
    case 'entities_mastered_pct': {
      const es = scopeEntities(sc);
      return es.length ? (100 * es.filter(x => mastered(s, x)).length) / es.length : 0;
    }
    case 'concepts_mastered_pct': {
      const cs = game.concepts.filter(c => (sc?.unit ? c.unit === sc.unit : true));
      return cs.length ? (100 * cs.filter(c => mastered(s, c.slug)).length) / cs.length : 0;
    }
    case 'perfect_lessons': return scopeUnits(sc).flatMap(u => u.lessons).filter(l => s.lessons[l.id]?.perfect).length;
    case 'exercises_correct': return f.exercise_type ? s.typed[`${f.entity_slug}|${f.exercise_type}`] || 0 : s.mastery[f.entity_slug]?.c || 0;
    case 'passport_mark_earned': { const m = game.marks.find(x => x.id === f.slug); return m && markEarned(s, m) ? 1 : 0; }
    case 'visas_earned': {
      const c = sc?.country || f.country, reg = f.region;
      return game.marks.filter(m => m.kind === 'visa' && (!c || m.country === c) && (!reg || m.region === reg) && markEarned(s, m)).length;
    }
    case 'streak_days': return s.streak.best || 0;
    case 'passport_challenge_score': return s.lessons[game.countries.find(c => c.slug === sc?.country)?.challenge?.lesson]?.best || 0;
    case 'passport_challenge_passed': return (s.lessons[game.countries.find(c => c.slug === sc?.country)?.challenge?.lesson]?.best || 0) >= PASS ? 1 : 0;
    default: return -1;
  }
};
export const ruleProgress = (s, rule) => {
  if (!rule) return { ok: false, pct: 0 };
  if (rule.all) {
    const parts = rule.all.map(r => ruleProgress(s, r));
    return { ok: parts.every(p => p.ok), pct: parts.reduce((a, p) => a + p.pct, 0) / parts.length };
  }
  const v = metric(s, rule);
  if (v < 0) return { ok: false, pct: 0 };
  return { ok: v >= rule.value, pct: Math.max(0, Math.min(1, rule.value ? v / rule.value : 0)) };
};
export const badgeEarned = (s, b) => !!s.badges[b.id];
export const newlyEarnedBadges = s => game.badges.filter(b => !s.badges[b.id] && ruleProgress(s, b.rule).ok);
export const newlyEarnedMarks = s => game.marks.filter(m => !s.marks[m.id] && markEarned(s, m));

/* ---------- baús ---------- */
const RARITY_W = [['common', 46], ['rare', 34], ['epic', 15], ['legendary', 5]];
const RANK = ['common', 'rare', 'epic', 'legendary'];
/** floor: raridade mínima (baú de missão rara nunca dá carta comum) */
export const rollChest = (s, rnd = Math.random, floor = 'common') => {
  let t = rnd() * 100, rarity = 'common';
  for (const [r, w] of RARITY_W) { if (t < w) { rarity = r; break; } t -= w; }
  if (RANK.indexOf(rarity) < RANK.indexOf(floor)) rarity = floor;
  const unlockedCountries = CHAIN.filter(c => countryUnlocked(s, c));
  const inScope = w => unlockedCountries.includes(regionBySlug[w.region]?.country);
  let pool = game.wines.filter(w => w.rarity === rarity && inScope(w));
  if (!pool.length) pool = game.wines.filter(inScope);
  if (!pool.length) pool = game.wines;
  const wine = pool[Math.floor(rnd() * pool.length)];
  const xp = { common: 20, rare: 30, epic: 45, legendary: 80 }[wine.rarity] + Math.floor(rnd() * 15);
  return { wine: wine.slug, rarity: wine.rarity, xp, isNew: !s.cards[wine.slug] };
};

export const today = () => {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/* ---------- XP por período (gráfico e ranking) ---------- */
const iso = d => { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
export const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
export const monthStart = () => { const d = new Date(); return iso(new Date(d.getFullYear(), d.getMonth(), 1)); };
export const xpSince = (s, from) => Object.entries(s.xplog || {}).reduce((n, [k, v]) => (k >= from ? n + v : n), 0);
/** últimos 7 dias: [{ day: 'seg', xp, today }] */
export const lastDays = (s, n = 7) => {
  const out = [], names = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push({ day: names[d.getDay()], xp: s.xplog?.[iso(d)] || 0, today: i === 0 }); }
  return out;
};

/* ---------- taça cheia: dias seguidos jogando (a "sequência") ----------
   As metas seguem os tamanhos de garrafa: cada uma é um degrau de compromisso. */
export const BOTTLES = [
  { d: 3, name: 'Taça', line: 'A primeira taça cheia.' },
  { d: 7, name: 'Garrafa', line: 'Uma semana inteira: a garrafa está completa.' },
  { d: 14, name: 'Magnum', line: 'Duas garrafas numa só. Duas semanas sem falhar.' },
  { d: 30, name: 'Jeroboão', line: 'Um mês de taça cheia. Isso já é hábito.' },
  { d: 60, name: 'Matusalém', line: 'Dois meses. A adega está ficando séria.' },
  { d: 100, name: 'Nabucodonosor', line: 'Cem dias. Lenda da Sociedade Trovino.' },
  { d: 365, name: 'Melquior', line: 'Um ano inteiro. Grand Cru da constância.' }
];
/** a taça segue cheia se a última lição foi hoje ou ontem */
export const streakNow = s => (s.streak?.last && daysBetween(s.streak.last, today()) <= 1 ? s.streak.count : 0);
/** garrafa atual, próxima meta e quanto falta */
export const bottleOf = n => {
  let cur = null, next = null;
  for (const b of BOTTLES) { if (n >= b.d) cur = b; else { next = b; break; } }
  const from = cur ? cur.d : 0;
  return { cur, next, left: next ? next.d - n : 0, pct: next ? (n - from) / (next.d - from) : 1, hit: !!cur && cur.d === n };
};
/** semana de segunda a domingo: dias com XP ganho */
export const weekDays = s => {
  const names = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'], start = new Date(), t = today();
  start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return names.map((day, i) => { const d = new Date(start); d.setDate(start.getDate() + i); const k = iso(d); return { day, done: (s.xplog?.[k] || 0) > 0, today: k === t, future: k > t }; });
};

/* ---------- meta diária (escolhida no começo) ---------- */
export const GOALS = [
  { min: 3, xp: 20, label: 'Leve' },
  { min: 5, xp: 30, label: 'Regular' },
  { min: 10, xp: 50, label: 'Sério' },
  { min: 15, xp: 80, label: 'Sommelier' }
];
export const goalOf = s => GOALS.find(g => g.min === s.profile?.goal) || GOALS[1];
export const xpToday = s => s.xplog?.[today()] || 0;

/* ---------- liga semanal com divisões ---------- */
export const LEAGUES = [
  { name: 'Rosé', color: '#F7A8B8' },
  { name: 'Branco', color: '#F3E3A4' },
  { name: 'Tinto', color: '#8E2F45' },
  { name: 'Reserva', color: '#6C61DA' },
  { name: 'Gran Reserva', color: '#2F7A72' },
  { name: 'Grand Cru', color: '#C98A2C' }
];
/** quantos sobem e quantos descem num grupo de n pessoas */
export const leagueZones = (n, div) => ({
  up: div >= LEAGUES.length - 1 ? 0 : n >= 10 ? 7 : Math.max(1, Math.ceil(n / 3)),
  down: div > 0 && n >= 10 ? 5 : 0
});
