// Liga semanal: lê o ranking pela função trovino_ranking do Supabase (ver supabase/ranking.sql).
import { sb, currentUser } from './auth.js';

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
