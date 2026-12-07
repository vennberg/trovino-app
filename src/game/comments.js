// Comentários dos vinhos: tabela wine_comments + função trovino_comments (ver supabase/comments.sql).
import { PREVIEW, currentUser, sb } from './auth.js';

const cache = {};
/** Retorna { rows, live, reason } — live=false se for convidado ou se o SQL ainda não foi rodado. */
export async function loadComments(wineId) {
  if (!wineId) return { rows: [], live: false, reason: 'none' };
  if (PREVIEW && window.__trovinoComments) return { rows: window.__trovinoComments, live: true }; // só para testes da prévia
  if (!currentUser()) return { rows: [], live: false, reason: 'guest' };
  try {
    const { data, error } = await sb.rpc('trovino_comments', { p_wine: String(wineId) });
    if (error) throw error;
    return (cache[wineId] = { rows: data || [], live: true });
  } catch (e) {
    console.warn('Trovino: comentários indisponíveis', e.message);
    return cache[wineId] || { rows: [], live: false, reason: 'off' };
  }
}
export const cachedComments = id => cache[id];

export async function addComment(wineId, body, rating) {
  const { error } = await sb.from('wine_comments').insert({ wine_id: String(wineId), body: body.trim(), rating: rating || null });
  if (error) throw new Error(/relation|does not exist|schema cache/i.test(error.message) ? 'Os comentários ainda não foram ativados no servidor.' : 'Não consegui publicar agora. Tente de novo.');
}

export async function removeComment(id) {
  const { error } = await sb.from('wine_comments').delete().eq('id', id);
  if (error) throw new Error('Não consegui apagar agora.');
}
