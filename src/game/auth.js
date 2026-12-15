// Conta no Supabase (mesmo projeto do site atual): usuário + senha (e-mail fictício em
// usuarios.trovino.app) ou Google/Apple. O progresso desta versão fica em player_state.state.r3,
// sem tocar no progresso da versão anterior. Uma conta antiga pode ganhar Google/Apple como
// forma extra de entrar (vincular), sem perder nada.
import { createClient } from '@supabase/supabase-js';
import { hydrate, setRemoteSave, getState, resetLocal } from './store.js';
import { isNative, post } from './native.js';

// SB_URL (não URL): um const chamado URL escondia o construtor global e quebrava new URL(...) no login do Google.
const SB_URL = 'https://yhdrhezjhuvpgdxettyv.supabase.co';
const KEY = 'sb_publishable_utQOrmbL57vNag92NTDiNg_wBBb33Cm';
const DOMAIN = 'usuarios.trovino.app';
const GUEST = 'trovino3-guest';
const ls = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: k => { try { localStorage.removeItem(k); } catch {} }
};
export const PREVIEW = import.meta.env.VITE_PREVIEW === '1';
/** Demo para investidores no navegador (VITE_DEMO=1): entra direto como convidado, com scanner e dados reais. */
export const DEMO = import.meta.env.VITE_DEMO === '1';

// PKCE: o Google/Apple devolvem ?code=... e o supabase-js troca pela sessão (web e app).
export const sb = createClient(SB_URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, flowType: 'pkce', detectSessionInUrl: true } });
let session = null;
// mantém a sessão em dia (renovação do token, vínculo de conta)
sb.auth.onAuthStateChange((ev, s) => { if (session && s && s.user.id === session.user.id) session = s; });
let legacy = {};
const withTimeout = (p, ms = 9000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

const save = async state => {
  if (!session) return;
  const { error } = await sb.from('player_state').upsert({ user_id: session.user.id, display_name: usernameOf(session), state: { ...legacy, r3: state }, updated_at: new Date().toISOString() });
  if (error) console.warn('Trovino: falha ao salvar', error.message);
};
/** Nome da conta: o usuário antigo (antes do @usuarios.trovino.app) ou o primeiro nome do Google/Apple.
    Nunca usa o e-mail real, porque display_name aparece no ranking e nos comentários. */
const usernameOf = s => {
  const u = s?.user;
  if (!u) return '';
  const email = u.email || '';
  if (email.endsWith('@' + DOMAIN)) return email.split('@')[0];
  const m = u.user_metadata || {};
  const full = String(m.full_name || m.name || [m.given_name, m.family_name].filter(Boolean).join(' ') || '').trim();
  return full.split(/\s+/)[0]?.slice(0, 20) || 'Viajante';
};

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

export const isGuest = () => !session && (PREVIEW || DEMO || ls.get(GUEST) === '1');
export const currentUser = () => (session ? usernameOf(session) : null);

/** Retorna { user, guest } se já há sessão (ou modo convidado), senão null. */
export async function restore() {
  if (PREVIEW || DEMO || ls.get(GUEST) === '1') return { user: null, guest: true };
  try {
    const { data } = await withTimeout(sb.auth.getSession(), 9000);
    cleanUrl();
    if (data?.session) { ls.del(GUEST); return await adopt(await stampNewUser(data.session)); }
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
  const r = await withTimeout(fetch(`${SB_URL}/functions/v1/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify({ username: clean(username), password, adult: true }) }));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Não foi possível criar a conta.');
  return signIn(username, password);
}

/* ---------- Entrar com Google / Apple ---------- */

const NATIVE_CALLBACK = 'trovino://auth-callback';
const LINKING = 'trovino3-linking';
const LABEL = { google: 'Google', apple: 'Apple', email: 'usuário e senha' };
const webReturn = () => window.location.origin + window.location.pathname;
const ss = {
  get: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
  del: k => { try { sessionStorage.removeItem(k); } catch {} }
};

// erro que o Google/Apple/Supabase devolvem na volta do login (só na web)
let urlError = null;
try {
  const q = new URLSearchParams(window.location.search + '&' + window.location.hash.replace(/^#/, ''));
  urlError = q.get('error_description') || q.get('error') || null;
} catch {}
/** Mensagem de erro do retorno do Google/Apple (uma vez só), ou null. */
export const takeAuthError = () => { const e = urlError; urlError = null; return e ? friendly({ message: e }) : null; };
/** Há um vínculo voltando do Google/Apple (web)? */
export const pendingLink = () => !!ss.get(LINKING);
/** Provedor que estava sendo vinculado antes do redirecionamento (web), ou null. Limpa ao ler. */
export const takeLinking = () => { const p = ss.get(LINKING); ss.del(LINKING); return p; };
const cleanUrl = () => {
  try { if (/[?&#](code|error|error_description|sb_flow_id)=/.test(window.location.href)) window.history.replaceState(null, '', webReturn()); } catch {}
};

function friendly(err) {
  const msg = String(err?.message || err || '');
  const code = err?.code || '';
  if (code === 'identity_already_exists' || /already (been )?linked|identity.*exists/i.test(msg)) return 'Essa conta já está ligada a outro caderno do Trovino. Entre com ela, ou use outra.';
  if (code === 'manual_linking_disabled' || /manual linking/i.test(msg)) return 'Vincular contas ainda não está ligado no servidor. Tente mais tarde.';
  if (/provider is not enabled|unsupported provider/i.test(msg)) return 'Essa forma de entrar ainda não está ativa. Use usuário e senha por enquanto.';
  if (/access_denied|cancel/i.test(msg)) return 'Login cancelado.';
  if (msg === 'timeout') return 'Sem conexão. Tente de novo em instantes.';
  return 'Não foi possível entrar. Tente de novo.';
}
const fail = err => { throw new Error(friendly(err)); };
const nonce = () => { const b = new Uint8Array(24); crypto.getRandomValues(b); return Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); };

/** No iPhone: Sign in with Apple nativo (folha da Apple). Devolve { token, nonce, code, name } ou lança erro. */
async function appleNative() {
  const raw = nonce();
  const r = await post('apple-signin', { nonce: raw }, true, 600000); // o Swift aplica SHA-256 no nonce
  if (!r || r.error) fail({ message: r?.error === 'canceled' ? 'cancel' : 'Apple' });
  return { token: r.idToken, nonce: raw, code: r.code, name: [r.givenName, r.familyName].filter(Boolean).join(' ') };
}
/** No iPhone: abre a página do Google numa sessão segura do sistema (o Google não aceita login dentro de WebView). */
async function webAuthNative(url) {
  const cb = await post('web-auth', { url, scheme: 'trovino' }, true, 600000);
  if (!cb || cb === 'canceled') fail({ message: cb === 'canceled' ? 'cancel' : 'web-auth' });
  const u = new URL(cb);
  const q = new URLSearchParams(u.search + '&' + u.hash.replace(/^#/, ''));
  if (q.get('error_description') || q.get('error')) fail({ message: q.get('error_description') || q.get('error') });
  const code = q.get('code');
  if (!code) fail({ message: 'sem código' });
  const flowId = q.get('sb_flow_id');
  const { data, error } = await withTimeout(sb.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined));
  if (error) fail(error);
  return data.session;
}
/** Guarda o token da Apple no servidor, para revogar quando a pessoa apagar a conta (exigência da Apple). */
const keepAppleToken = async code => {
  if (!code) return;
  try { await sb.functions.invoke('apple-token', { body: { code } }); } catch {}
};
/** Primeira entrada pelo Google/Apple: registra o aceite (o portão 18+ já passou) e o nome que a Apple manda só uma vez. */
async function stampNewUser(s, name) {
  if ((s.user.email || '').endsWith('@' + DOMAIN)) return s; // conta antiga: já aceitou ao criar
  const m = s.user.user_metadata || {};
  const data = {};
  if (!m.adult) { data.adult = true; data.terms_at = new Date().toISOString(); }
  if (name && !m.full_name) data.full_name = name;
  if (!Object.keys(data).length) return s;
  const { data: d } = await sb.auth.updateUser({ data }).catch(() => ({ data: null }));
  return d?.user ? { ...s, user: d.user } : s;
}

/** Entrar (ou criar conta) com 'google' ou 'apple'. Na web a página vai para o Google/Apple e volta sozinha. */
export async function signInWith(provider) {
  if (isNative()) {
    let s, extra = {};
    if (provider === 'apple') {
      extra = await appleNative();
      const { data, error } = await withTimeout(sb.auth.signInWithIdToken({ provider: 'apple', token: extra.token, nonce: extra.nonce }));
      if (error) fail(error);
      s = data.session;
    } else {
      const { data, error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: NATIVE_CALLBACK, skipBrowserRedirect: true } });
      if (error) fail(error);
      s = await webAuthNative(data.url);
    }
    ls.del(GUEST);
    s = await stampNewUser(s, extra.name);
    keepAppleToken(extra.code);
    return adopt(s);
  }
  const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: webReturn() } });
  if (error) fail(error);
  ls.del(GUEST);
  return new Promise(() => {}); // a página está indo para o Google/Apple
}

/** Formas de entrar ligadas à conta atual: ['email', 'google', 'apple']. */
export async function linkedProviders() {
  if (!session) return [];
  const { data, error } = await sb.auth.getUserIdentities();
  if (error) return (session.user.identities || []).map(i => i.provider);
  return (data?.identities || []).map(i => i.provider);
}

/** Liga Google/Apple à conta atual (ex.: conta antiga de usuário e senha). O progresso continua o mesmo. */
export async function linkWith(provider) {
  if (!session) throw new Error('Entre na sua conta antes de vincular.');
  if (isNative()) {
    if (provider === 'apple') {
      const a = await appleNative();
      const { error } = await withTimeout(sb.auth.linkIdentity({ provider: 'apple', token: a.token, nonce: a.nonce }));
      if (error) fail(error);
      keepAppleToken(a.code);
    } else {
      const { data, error } = await sb.auth.linkIdentity({ provider, options: { redirectTo: NATIVE_CALLBACK, skipBrowserRedirect: true } });
      if (error) fail(error);
      const s = await webAuthNative(data.url);
      if (s.user.id !== session.user.id) throw new Error('A conta mudou durante o vínculo. Entre de novo.');
      session = s;
    }
    return linkedProviders();
  }
  ss.set(LINKING, provider);
  const { error } = await sb.auth.linkIdentity({ provider, options: { redirectTo: webReturn() } });
  if (error) { ss.del(LINKING); fail(error); }
  return new Promise(() => {}); // a página está indo para o Google/Apple
}

/** Desliga Google/Apple da conta (só se sobrar outra forma de entrar). */
export async function unlinkProvider(provider) {
  const { data, error } = await sb.auth.getUserIdentities();
  if (error) fail(error);
  const list = data?.identities || [];
  if (list.length < 2) throw new Error('Essa é a única forma de entrar nesta conta.');
  const it = list.find(i => i.provider === provider);
  if (!it) return linkedProviders();
  const { error: e2 } = await sb.auth.unlinkIdentity(it);
  if (e2) fail(e2);
  return linkedProviders();
}
export const providerLabel = p => LABEL[p] || p;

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
