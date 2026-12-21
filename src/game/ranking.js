// Liga semanal: lê o ranking pela função trovino_ranking do Supabase (ver supabase/ranking.sql).
import { sb, currentUser } from './auth.js';
import { LEAGUES, leagueZones, weekStart } from './rules.js';
import { actions, getState } from './store.js';

const cache = {};
/** period: 'week' | 'month' | 'all'. Retorna { rows, live } — live=false quando a liga ainda não está ativa. */
export async function loadRanking(period) {
  if (!currentUser()) return { rows: [], live: false, reason: 'guest' };
  try {
    const { data, error } = await sb.rpc('trovino_ranking', { p_period: period });
    if (error) throw error;
    cache[period] = { rows: data || [], live: true };
    return cache[period];
  } catch (e) {
    console.warn('Trovino: ranking indisponível', e.message);
    return cache[period] || { rows: [], live: false, reason: 'off' };
  }
}
export const cachedRanking = period => cache[period];

/* ---------- liga com divisões (supabase/league.sql) ----------
   Cada pessoa disputa com quem está na mesma divisão. Na virada da semana, quem ficou na zona de subida
   sobe e quem ficou na zona de descida desce. A divisão de cada semana fica em state.league.hist. */

const lcache = {};
/** period: 'week' (esta semana) | 'last' (semana passada). { rows, live } */
export async function loadLeague(period = 'week') {
  if (!currentUser()) return { rows: [], live: false, reason: 'guest' };
  try {
    const { data, error } = await sb.rpc('trovino_league', { p_period: period });
    if (error) throw error;
    lcache[period] = { rows: data || [], live: true };
    return lcache[period];
  } catch (e) {
    console.warn('Trovino: liga indisponível', e.message);
    return lcache[period] || { rows: [], live: false, reason: 'off' };
  }
}
export const cachedLeague = period => lcache[period];

let syncing = null;
/** confere a virada da semana e grava a divisão nova. Sem conta ou sem SQL, só marca a semana. */
export function syncLeague() {
  if (syncing) return syncing;
  syncing = (async () => {
    const s = getState(), wk = weekStart();
    const cur = s.league || { div: 0, week: null, hist: {} };
    if (cur.week === wk) return cur;
    let div = cur.div || 0, last = null;
    if (cur.week && currentUser()) {
      const r = await loadLeague('last');
      if (r.live) {
        const rows = [...r.rows].sort((a, b) => b.pts - a.pts);
        const at = rows.findIndex(x => x.is_me), n = rows.length;
        if (at >= 0) {
          const z = leagueZones(n, div), me = rows[at];
          const to = me.pts > 0 && at < z.up ? Math.min(div + 1, LEAGUES.length - 1) : z.down && at >= n - z.down ? Math.max(div - 1, 0) : div;
          last = { rank: at + 1, n, from: div, to, seen: false };
          div = to;
        }
      }
    }
    const hist = { ...(cur.hist || {}), [wk]: div };
    const keys = Object.keys(hist).sort();
    while (keys.length > 6) delete hist[keys.shift()];
    const next = { div, week: wk, hist, last: last || cur.last || null };
    actions.setLeague(next);
    return next;
  })().finally(() => { syncing = null; });
  return syncing;
}
