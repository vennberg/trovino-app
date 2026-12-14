// Missões diárias e missão do mês. Cada missão diária tem um baú no fim da barra;
// a missão do mês soma as diárias concluídas e paga um baú lendário com o mascote do mês.
import { today } from './rules.js';

/* baús por nível de missão: a raridade mínima da carta que sai de dentro */
export const TIERS = {
  common: { label: 'Comum', floor: 'common' },
  rare: { label: 'Raro', floor: 'rare' },
  epic: { label: 'Épico', floor: 'epic' },
  legendary: { label: 'Lendário', floor: 'legendary' }
};

/* banco de missões: uma fácil (baú comum), uma média (raro) e uma difícil (épico) por dia */
const POOL = {
  common: [
    { m: 'lessons', goal: 1, t: 'Complete 1 lição' },
    { m: 'xp', goal: 40, t: 'Ganhe 40 XP' },
    { m: 'correct', goal: 8, t: 'Acerte 8 perguntas' }
  ],
  rare: [
    { m: 'lessons', goal: 2, t: 'Faça as próximas 2 lições' },
    { m: 'combo', goal: 5, t: 'Acerte 5 seguidas numa lição' },
    { m: 'minutes', goal: 5, t: 'Estude por 5 minutos' },
    { m: 'correct', goal: 15, t: 'Acerte 15 perguntas' }
  ],
  epic: [
    { m: 'perfect', goal: 2, t: 'Faça 2 lições perfeitas' },
    { m: 'minutes', goal: 12, t: 'Estude por 12 minutos' },
    { m: 'xp', goal: 150, t: 'Ganhe 150 XP' },
    { m: 'lessons', goal: 4, t: 'Complete 4 lições' }
  ]
};
const ORDER = ['common', 'rare', 'epic'];

/* o dia escolhe as missões (mesma lista em qualquer aparelho) */
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const dailyFor = day => ORDER.map((tier, i) => {
  const list = POOL[tier];
  const q = list[hash(day + ':' + tier) % list.length];
  return { id: `${day}:${i}`, tier, metric: q.m, goal: q.goal, title: q.t };
});

/* missão do mês: o mascote muda a cada mês */
export const MONTH_GOAL = 45;
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MONTH_HOST = ['barril', 'uva', 'taca', 'rolha', 'garrafa'];
export const monthOf = (day = today()) => day.slice(0, 7);
export const monthInfo = (day = today()) => {
  const [y, m] = day.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  const left = last - Number(day.slice(8, 10)) + 1;
  return { name: MONTHS[m - 1], host: MONTH_HOST[(y * 12 + m) % MONTH_HOST.length], left };
};

/** estado das missões já virado para hoje. Baú cheio que ficou sem abrir ontem vai para os baús guardados. */
export const rollQuests = s => {
  const day = today(), month = monthOf(day);
  let q = s.quests;
  let carry = 0;
  if (!q || q.day !== day) {
    if (q) carry = q.list.filter(x => (q.prog[x.id] || 0) >= x.goal && !q.claimed[x.id]).length;
    q = { day, list: dailyFor(day), prog: {}, claimed: {}, month: q?.month || month, mpts: q?.mpts || 0, mclaimed: q?.mclaimed || false };
  }
  if (q.month !== month) q = { ...q, month, mpts: 0, mclaimed: false };
  return { q, carry };
};

/** avança as missões com o que aconteceu (uma lição, uma leitura). Devolve o antes e o depois de cada uma. */
export const bumpQuests = (s, ev) => {
  const { q, carry } = rollQuests(s);
  const prog = { ...q.prog };
  const moves = [];
  let done = 0;
  for (const x of q.list) {
    const was = prog[x.id] || 0;
    let add = 0;
    if (x.metric === 'lessons') add = ev.lessons || 0;
    else if (x.metric === 'xp') add = ev.xp || 0;
    else if (x.metric === 'correct') add = ev.correct || 0;
    else if (x.metric === 'perfect') add = ev.perfect || 0;
    else if (x.metric === 'minutes') add = (ev.secs || 0) / 60;
    else if (x.metric === 'combo') add = Math.max(0, (ev.combo || 0) - was);
    const now = Math.min(x.goal, was + add);
    prog[x.id] = now;
    if (was < x.goal && now >= x.goal) done++;
    moves.push({ ...x, from: was, to: now });
  }
  const mBefore = q.mpts;
  const next = { ...q, prog, mpts: Math.min(MONTH_GOAL, q.mpts + done) };
  return { quests: next, carry, moves, done, month: { from: mBefore, to: next.mpts } };
};

export const questReady = (q, x) => (q.prog[x.id] || 0) >= x.goal && !q.claimed[x.id];
export const monthReady = q => q.mpts >= MONTH_GOAL && !q.mclaimed;
/** quantos baús estão esperando: missões cheias + mês + baús guardados (unidade, dias anteriores) */
export const chestsWaiting = s => {
  const { q, carry } = rollQuests(s);
  return q.list.filter(x => questReady(q, x)).length + (monthReady(q) ? 1 : 0) + (s.chests || 0) + carry;
};

/** texto curto de quanto falta: "Falta 1 lição", "Faltam 30 XP", "Faltam 3 min" */
export const leftText = (x, v) => {
  const n = Math.ceil(Math.max(0, x.goal - v));
  const one = n === 1;
  const what = {
    lessons: one ? 'lição' : 'lições',
    xp: 'XP',
    correct: one ? 'acerto' : 'acertos',
    perfect: one ? 'lição perfeita' : 'lições perfeitas',
    minutes: 'min',
    combo: one ? 'acerto seguido' : 'acertos seguidos'
  }[x.metric];
  return `${one ? 'Falta' : 'Faltam'} ${n} ${what}`;
};
export const fmtProg = (x, v) => (x.metric === 'minutes' ? `${Math.floor(v)}/${x.goal} min` : `${Math.floor(v)} / ${x.goal}`);

/** o próximo baú da fila: missões cheias do dia, depois o do mês, depois os guardados */
export const nextChest = s => {
  const { q, carry } = rollQuests(s);
  const x = q.list.find(m => questReady(q, m));
  if (x) return { kind: 'quest', id: x.id, tier: x.tier, title: x.title };
  if (monthReady(q)) return { kind: 'month', tier: 'legendary', title: `Missão de ${monthInfo().name}` };
  if ((s.chests || 0) + carry > 0) return { kind: 'stash', tier: null, title: 'Baú guardado' };
  return null;
};
/** horas até as missões renovarem (meia-noite) */
export const hoursLeft = () => { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); return Math.max(1, Math.ceil((m - d) / 36e5)); };
