// Estado do jogador: memória + localStorage + sincronização opcional com o Supabase.
import { useSyncExternalStore } from 'react';
import { SCHOOL, exerciseIndex, lessonIndex, unitsOf } from './content.js';
import { XP, PASS, levelOf, titleOf, unitProgress, lessonDone, newlyEarnedBadges, newlyEarnedMarks, rollChest, today, daysBetween } from './rules.js';

const KEY = 'trovino3';
const fresh = () => ({
  v: 3,
  profile: null, // { name, g: 'm' | 'f', gala: 'm' | 'f' }
  xp: 0,
  streak: { count: 0, best: 0, last: null },
  lessons: {}, // id -> { best, perfect, times }
  mastery: {}, // slug -> { c, w }
  typed: {}, // `${slug}|${tipo}` -> acertos
  wrong: [], // ids de exercícios errados (fila de revisão)
  marks: {}, // id -> data
  badges: {}, // id -> data
  cards: {}, // slug do vinho -> quantidade
  chests: 0,
  daily: null, // data do último baú diário
  read: {}, // páginas do caderno lidas
  scans: [], // rótulos escaneados: { id, scan, name, producer, type, grapes, country, region, vintage, rating, at }
  stats: { correct: 0, total: 0 },
  xplog: {}, // 'AAAA-MM-DD' -> XP ganho no dia (gráfico e ranking)
  focus: null, // país escolhido como trilha principal; sem escolha, vale a Escola
  updated: 0
});

// perguntas que saíram do app não ficam presas na fila de revisão
const clean = s => ({ ...s, wrong: (s.wrong || []).filter(id => exerciseIndex[id]) });

let state = fresh();
try {
  const raw = localStorage.getItem(KEY);
  if (raw) state = clean({ ...fresh(), ...JSON.parse(raw) });
} catch {}

const subs = new Set();
let remoteSave = null;
let saveTimer = 0;
const emit = () => subs.forEach(f => f());
const persist = () => {
  state.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  if (remoteSave) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => remoteSave(state), 1200);
  }
};
const set = next => {
  const gained = (next.xp || 0) - (state.xp || 0);
  if (gained > 0) {
    const d = today(), log = { ...(next.xplog || {}) };
    log[d] = (log[d] || 0) + gained;
    const keys = Object.keys(log).sort();
    while (keys.length > 70) delete log[keys.shift()];
    next = { ...next, xplog: log };
  }
  state = { ...next }; persist(); emit();
};

export const getState = () => state;
export const useGame = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => state);
export const setRemoteSave = fn => { remoteSave = fn; };
export const flushRemote = () => { if (remoteSave) { clearTimeout(saveTimer); return remoteSave(state); } };

/** Adota o progresso da conta. Fica com o mais recente entre o local e o remoto. */
export const hydrate = (remote, { replace = false } = {}) => {
  if (remote && remote.v === 3 && (replace || (remote.updated || 0) >= (state.updated || 0) || !state.profile)) {
    state = clean({ ...fresh(), ...remote });
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
    emit();
  }
};
export const resetLocal = () => { state = fresh(); try { localStorage.removeItem(KEY); } catch {} emit(); };

export const actions = {
  setProfile(profile) { set({ ...state, profile: { ...state.profile, ...profile } }); },
  markRead(id) { if (!state.read[id]) set({ ...state, read: { ...state.read, [id]: 1 } }); },

  /** Fecha uma lição. results = [{ id, ok }] na ordem respondida (cada exercício conta uma vez: o 1º resultado). */
  completeLesson(lessonId, results, { review = false } = {}) {
    const s = structuredClone(state);
    const before = { xp: s.xp, level: levelOf(s.xp), title: titleOf(s.xp).index };
    const first = {};
    for (const r of results) if (!(r.id in first)) first[r.id] = r.ok;
    const ids = Object.keys(first);
    const correct = ids.filter(id => first[id]).length;
    const pct = ids.length ? Math.round((100 * correct) / ids.length) : 0;
    const perfect = correct === ids.length;

    // domínio + fila de revisão
    let combo = 0, bestCombo = 0;
    for (const r of results) { combo = r.ok ? combo + 1 : 0; bestCombo = Math.max(bestCombo, combo); }
    for (const id of ids) {
      const ex = exerciseIndex[id]?.ex;
      if (!ex) continue;
      for (const slug of ex.refs) {
        const m = (s.mastery[slug] ||= { c: 0, w: 0 });
        first[id] ? m.c++ : m.w++;
        if (first[id]) s.typed[`${slug}|${ex.type}`] = (s.typed[`${slug}|${ex.type}`] || 0) + 1;
      }
      const at = s.wrong.indexOf(id);
      if (!first[id] && at < 0) s.wrong.push(id);
      if (first[id] && at >= 0 && review) s.wrong.splice(at, 1);
    }
    s.stats.correct += correct;
    s.stats.total += ids.length;

    const lines = [];
    const add = (label, xp, kind) => { if (xp > 0) { lines.push({ label, xp, kind }); s.xp += xp; } };
    add(`${correct} ${correct === 1 ? 'acerto' : 'acertos'}`, correct * (review ? 5 : XP.correct));
    const info = lessonIndex[lessonId];
    const challenge = !review && !!info && info.unit.country !== SCHOOL;
    if (challenge) add('Bônus de desafio', correct * XP.challenge, 'bonus');
    if (bestCombo >= 3) add(`Sequência de ${bestCombo}`, bestCombo * XP.combo, 'bonus');

    let passed = true, unitCompleted = null, chest = 0, firstTime = false;
    if (info && !review) {
      const { lesson, unit } = info;
      const isCheckpoint = lesson.kind === 'checkpoint';
      passed = isCheckpoint ? pct >= PASS : true;
      const wasDone = lessonDone(state, lessonId);
      const unitWasDone = unitProgress(state, unit).complete;
      const rec = (s.lessons[lessonId] ||= { best: 0, perfect: false, times: 0 });
      rec.times++;
      rec.best = Math.max(rec.best, pct);
      rec.perfect ||= perfect;
      firstTime = !wasDone && passed;
      if (passed) add(isCheckpoint ? (unit.country === SCHOOL ? 'Prova da Escola' : 'Desafio do Passaporte') : 'Lição concluída', wasDone ? Math.round(lesson.xp / 2) : lesson.xp);
      if (perfect) add('Sem nenhum erro', XP.perfect, 'bonus');
      if (!unitWasDone && unitProgress(s, unit).complete) {
        unitCompleted = unit;
        const isFirstUnit = !unitsOf(unit.country).concat().some(u => u !== unit && unitProgress(state, u).complete) && unit.country === SCHOOL;
        if (isFirstUnit && s.xp < XP.firstUnitFloor) add('Primeira unidade: bem-vindo ao clube', XP.firstUnitFloor - s.xp, 'bonus');
        else add('Unidade completa', XP.unit, 'bonus');
        s.chests++;
        chest++;
      }
    } else if (perfect && ids.length) add('Revisão sem erros', 10, 'bonus');

    // sequência de dias
    const t = today();
    let streakUp = false;
    if (s.streak.last !== t) {
      const gap = s.streak.last ? daysBetween(s.streak.last, t) : 99;
      s.streak.count = gap === 1 ? s.streak.count + 1 : 1;
      s.streak.best = Math.max(s.streak.best || 0, s.streak.count);
      s.streak.last = t;
      streakUp = true;
    }
    if (s.daily !== t) { s.daily = t; s.chests++; chest++; }

    // vistos, carimbos e selos (os selos podem depender uns dos outros: duas passadas)
    const marks = newlyEarnedMarks(s);
    for (const m of marks) s.marks[m.id] = t;
    const badges = [];
    for (let pass = 0; pass < 2; pass++) for (const b of newlyEarnedBadges(s)) { s.badges[b.id] = t; s.xp += b.xp || 0; badges.push(b); }
    const badgeXp = badges.reduce((n, b) => n + (b.xp || 0), 0);
    if (badgeXp) lines.push({ label: `${badges.length} ${badges.length === 1 ? 'selo novo' : 'selos novos'}`, xp: badgeXp, kind: 'bonus' });

    set(s);
    const after = { xp: s.xp, level: levelOf(s.xp), title: titleOf(s.xp).index };
    return { lessonId, review, pct, correct, total: ids.length, perfect, passed, firstTime, bestCombo, lines, gained: s.xp - before.xp, before, after, unitCompleted, chest, marks, badges, streakUp, streak: s.streak.count };
  },

  /** Registra um rótulo escaneado. Vinho novo na sua lista rende XP. */
  addScan(entry) {
    const s = structuredClone(state);
    s.scans ||= [];
    const first = !s.scans.some(x => x.id === entry.id);
    s.scans = [{ ...entry, at: Date.now() }, ...s.scans.filter(x => x.scan !== entry.scan)].slice(0, 200);
    const xp = first ? 15 : 0;
    s.xp += xp;
    const badges = newlyEarnedBadges(s);
    for (const b of badges) s.badges[b.id] = today();
    set(s);
    return { xp, first };
  },
  /** Favorita (ou desfavorita) um vinho escaneado: guarda quando e a ficha mínima para a lista. */
  toggleFav(entry) {
    const s = structuredClone(state);
    s.favs ||= {};
    if (s.favs[entry.id]) delete s.favs[entry.id];
    else s.favs[entry.id] = { ...entry, favAt: Date.now() };
    set(s);
    return !!s.favs[entry.id];
  },
  /** escolhe a trilha principal (a Escola ou um país) para a Trilha e o Início */
  setTrack(slug) {
    const focus = slug === SCHOOL ? null : slug;
    if (state.focus === focus) return;
    set({ ...structuredClone(state), focus });
  },
  /** Guarda a foto da leitura (link do servidor ou miniatura local). */
  setScanPhoto(scan, photo) {
    const s = structuredClone(state);
    s.scans = (s.scans || []).map(x => (x.scan === scan ? { ...x, photo } : x));
    set(s);
  },
  rateScan(scan, rating) {
    const s = structuredClone(state);
    s.scans = (s.scans || []).map(x => (x.scan === scan ? { ...x, rating } : x));
    set(s);
  },

  /** XP ganho fora do app (Pergunta do dia respondida no widget do iPhone). */
  addBonusXp(xp) {
    if (!(xp > 0)) return;
    const s = structuredClone(state);
    s.xp += xp;
    const badges = newlyEarnedBadges(s);
    for (const b of badges) s.badges[b.id] = today();
    set(s);
  },

  openChest() {
    if (state.chests <= 0) return null;
    const loot = rollChest(state);
    const s = structuredClone(state);
    s.chests--;
    s.cards[loot.wine] = (s.cards[loot.wine] || 0) + 1;
    s.xp += loot.xp;
    const badges = newlyEarnedBadges(s);
    for (const b of badges) s.badges[b.id] = today();
    set(s);
    return loot;
  }
};

if (typeof window !== 'undefined') window.__trovino = { getState, actions, set: p => set({ ...state, ...p }), reset: resetLocal };
