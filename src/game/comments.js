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

/* Filtro de palavrões e ofensas (a mesma lista roda no banco, em supabase/app-store.sql). */
const BAD = /\b(porra|caralh\w*|merda|puta\w*|put[oa]s?|fdp|vsf|vtnc|pqp|buceta|cu|cuzao|viad\w*|bicha|sapat[aã]o|macac[oa]|crioul[oa]|retardad[oa]|arrombad[oa]|piranha|vagabund[oa]|corno|otari[oa]|babaca|desgra[çc]ad[oa]|fuck\w*|shit|bitch|nigg\w*|cunt)\b/i;
const fold = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const isOffensive = t => BAD.test(fold(t)) || /(https?:\/\/|www\.)/i.test(t);

export async function addComment(wineId, body, rating) {
  if (isOffensive(body)) throw new Error('Seu comentário tem palavras ou links que não são permitidos aqui. Reescreva, por favor.');
  const { error } = await sb.from('wine_comments').insert({ wine_id: String(wineId), body: body.trim(), rating: rating || null });
  if (error) throw new Error(/relation|does not exist|schema cache/i.test(error.message) ? 'Os comentários ainda não foram ativados no servidor.' : 'Não consegui publicar agora. Tente de novo.');
}

export async function removeComment(id) {
  const { error } = await sb.from('wine_comments').delete().eq('id', id);
  if (error) throw new Error('Não consegui apagar agora.');
}

/** Denuncia um comentário: some na hora para quem denunciou e sai do ar para todos após 3 denúncias. */
export async function reportComment(id, reason) {
  const { error } = await sb.rpc('trovino_report_comment', { p_comment: id, p_reason: reason });
  if (error) throw new Error(/function|schema cache/i.test(error.message) ? 'As denúncias ainda não foram ativadas no servidor.' : 'Não consegui enviar a denúncia agora.');
}

/** Bloqueia quem escreveu o comentário: os comentários dessa pessoa deixam de aparecer para você. */
export async function blockAuthor(id) {
  const { error } = await sb.rpc('trovino_block_author', { p_comment: id });
  if (error) throw new Error(/function|schema cache/i.test(error.message) ? 'O bloqueio ainda não foi ativado no servidor.' : 'Não consegui bloquear agora.');
}
