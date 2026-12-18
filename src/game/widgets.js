// Widgets do iPhone (tela inicial e bloqueada) e Atividade ao Vivo da sequência.
// O jogo manda um "retrato" do progresso para o Swift, que guarda no App Group e redesenha os widgets.
// O Swift responde com o XP ganho na Pergunta do dia (respondida no widget, fora do app) e com a tela
// que um toque no widget pediu para abrir. Fora do app do iPhone nada aqui faz efeito.
import { countryBySlug, unitsOf } from './content.js';
import { daysBetween, nextLesson, today } from './rules.js';
import { actions, getState } from './store.js';
import { isNative, post } from './native.js';

/** Meta diária de XP mostrada nos widgets (uma lição bem feita passa disso). */
export const DAILY_GOAL = 30;

/** Sequência que ainda vale hoje: feita hoje, ou ontem (em risco). Mais velha que isso já quebrou. */
export function liveStreak(s) {
  const last = s.streak?.last;
  if (!last) return 0;
  const gap = daysBetween(last, today());
  return gap <= 1 ? s.streak.count || 0 : 0;
}

/** O que os widgets mostram. Só dados pequenos e sem nada pessoal além do primeiro nome. */
export function snapshot(s) {
  const t = today();
  const next = nextLesson(s);
  let lesson = null;
  if (next) {
    const us = unitsOf(next.unit.country);
    const co = countryBySlug[next.unit.country];
    lesson = {
      id: next.lesson.id,
      title: next.lesson.title,
      track: (co?.name || '').toUpperCase(),
      unit: us.indexOf(next.unit) + 1,
      unitTitle: next.unit.title,
      index: next.index + 1,
      count: next.unit.lessons.length
    };
  }
  return {
    name: (s.profile?.name || '').split(' ')[0],
    streak: liveStreak(s),
    best: s.streak?.best || 0,
    doneToday: s.streak?.last === t,
    xpToday: s.xplog?.[t] || 0,
    goal: DAILY_GOAL,
    lesson,
    day: t,
    at: Date.now()
  };
}

let timer = 0;
let lastSent = '';

/** Manda o retrato ao iPhone (com uma pequena espera para juntar mudanças seguidas). */
export function syncWidgets(force = false) {
  if (!isNative()) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const s = getState();
    if (!s.profile) return;
    const snap = snapshot(s);
    const key = JSON.stringify({ ...snap, at: 0 });
    if (!force && key === lastSent) return;
    lastSent = key;
    const back = await post('widget-sync', { snapshot: snap }, true, 5000);
    if (!back) return;
    if (back.xp > 0) { actions.addBonusXp(back.xp); lastSent = ''; syncWidgets(); }
    if (back.route) openRoute(back.route);
  }, force ? 0 : 400);
}

/* ---- toque num widget: o Swift chama window.__trovinoOpen('licao' | 'trilha' | 'inicio') ---- */
let pending = null;
export function openRoute(route) {
  pending = route;
  const nav = window.__trovinoNav;
  if (!nav) return; // o Navigator ainda não montou: consumePendingRoute resolve depois
  pending = null;
  if (route === 'licao') {
    const next = nextLesson(getState());
    if (next) { nav.home('jornada', { silent: true }); nav.push('lesson', { lessonId: next.lesson.id }, { kind: 'pour' }); }
    else nav.home('trilha', { silent: true });
  } else if (route === 'trilha') nav.home('trilha', { silent: true });
  else nav.home('jornada', { silent: true });
}
export function consumePendingRoute() { if (pending) openRoute(pending); }
window.__trovinoOpen = openRoute;
