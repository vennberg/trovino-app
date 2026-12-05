// Conta: usuário + senha no Supabase (mesmo projeto do site atual). O progresso desta versão
// fica em player_state.state.r3, sem tocar no progresso da versão anterior.
import { createClient } from '@supabase/supabase-js';
import { hydrate, setRemoteSave, getState, resetLocal } from './store.js';

const URL = 'https://yhdrhezjhuvpgdxettyv.supabase.co';
const KEY = 'sb_publishable_utQOrmbL57vNag92NTDiNg_wBBb33Cm';
const DOMAIN = 'usuarios.trovino.app';
const GUEST = 'trovino3-guest';
const ls = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: k => { try { localStorage.removeItem(k); } catch {} }
};
export const PREVIEW = import.meta.env.VITE_PREVIEW === '1';

export const sb = createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } });
let session = null;
let legacy = {};
const withTimeout = (p, ms = 9000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

const save = async state => {
  if (!session) return;
  const { error } = await sb.from('player_state').upsert({ user_id: session.user.id, display_name: usernameOf(session), state: { ...legacy, r3: state }, updated_at: new Date().toISOString() });
  if (error) console.warn('Trovino: falha ao salvar', error.message);
};
const usernameOf = s => (s?.user?.email || '').split('@')[0];

const adopt = async s => {
  session = s;
  const { data, error } = await withTimeout(sb.from('player_state').select('state').eq('user_id', s.user.id).maybeSingle());
  if (error) throw error;
  legacy = data?.state && typeof data.state === 'object' ? data.state : {};
  const mine = ls.get('trovino3-owner');
  if (mine && mine !== s.user.id) resetLocal();
  ls.set('trovino3-owner', s.user.id);
  if (legacy.r3) hydrate(legacy.r3);
  delete legacy.r3;
  setRemoteSave(save);
  return { user: usernameOf(s), guest: false };
};

export const isGuest = () => !session && (PREVIEW || ls.get(GUEST) === '1');
export const currentUser = () => (session ? usernameOf(session) : null);

/** Retorna { user, guest } se já há sessão (ou modo convidado), senão null. */
export async function restore() {
  if (PREVIEW || ls.get(GUEST) === '1') return { user: null, guest: true };
  try {
    const { data } = await withTimeout(sb.auth.getSession(), 5000);
    if (data?.session) return await adopt(data.session);
  } catch (e) {
    console.warn('Trovino: sem conexão com a conta', e.message);
    if (getState().profile) return { user: null, guest: false, offline: true };
  }
  return null;
}

const clean = u => u.trim().toLowerCase();
export const validUser = u => /^[a-z0-9_.]{3,20}$/.test(clean(u));

export async function signIn(username, password) {
  const { data, error } = await withTimeout(sb.auth.signInWithPassword({ email: `${clean(username)}@${DOMAIN}`, password }));
  if (error) throw new Error(/invalid/i.test(error.message) ? 'Usuário ou senha incorretos.' : 'Não foi possível entrar. Tente de novo.');
  ls.del(GUEST);
  return adopt(data.session);
}

export async function signUp(username, password) {
  const r = await withTimeout(fetch(`${URL}/functions/v1/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify({ username: clean(username), password, adult: true }) }));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Não foi possível criar a conta.');
  return signIn(username, password);
}

export function enterAsGuest() {
  ls.set(GUEST, '1');
  return { user: null, guest: true };
}

export async function signOut() {
  setRemoteSave(null);
  ls.del(GUEST);
  ls.del('trovino3-owner');
  try { if (session) await withTimeout(sb.auth.signOut(), 4000); } catch {}
  session = null;
  resetLocal();
}
