// Trovino Premium: assinatura pela App Store (StoreKit 2 no app do iPhone, ver ios/Sources/Trovino/Store.swift).
// Só vale dentro do app nativo: no navegador (trovino.io/jogar) nada é bloqueado.
import { useSyncExternalStore } from 'react';
import { isNative, post } from './native.js';
import { SCHOOL, lessonIndex } from './content.js';
import { PREVIEW, sb } from './auth.js';

export const PRODUCTS = { mensal: 'com.vennberg.trovino.premium.mensal', anual: 'com.vennberg.trovino.premium.anual' };
export const FREE_SCANS = 3; // leituras grátis no total (cada leitura custa uma consulta à IA)
export const FAIR_SCANS_PER_MONTH = 300; // teto de uso justo do Premium
export const TERMS_APPLE = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

let status = { active: false, product: null, expires: null, willRenew: false, trial: false, known: false, admin: false };
const subs = new Set();
const emit = () => subs.forEach(f => f());
const setStatus = s => { status = { ...status, ...(s || {}), known: true }; emit(); };

// o Swift avisa quando a assinatura muda (compra, renovação, cancelamento, reembolso)
window.__trovinoPremium = s => setStatus(s);

/** a assinatura existe neste app? (app nativo com loja) */
// Interruptor da loja: false = app grátis, sem paywall (até ter CNPJ). Igual ao build 1.2 (9).
export const STORE_ENABLED = false;
export const storeAvailable = () => STORE_ENABLED && isNative() && !!window.__trovinoNative?.store;
/** Conta de administrador (tabela app_admins no Supabase): Premium liberado sem compra.
    Quem decide é o servidor (função trovino_is_admin); o app só pergunta. */
async function checkAdmin() {
  let admin = false;
  try {
    if (PREVIEW) admin = !!window.__trovinoAdmin;
    else {
      const { data: { session } } = await sb.auth.getSession();
      if (session) { const { data, error } = await sb.rpc('trovino_is_admin'); admin = !error && !!data; }
    }
  } catch { admin = false; }
  if (admin !== status.admin) { status = { ...status, admin }; emit(); }
}
// pergunta de novo a cada entrada, saída ou troca de conta
sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'INITIAL_SESSION' || ev === 'USER_UPDATED') setTimeout(checkAdmin, 0); });

/** precisa de Premium para isto? */
export const premiumActive = () => status.admin || !storeAvailable() || status.active;
export const premiumStatus = () => status;
export function usePremium() {
  return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => status);
}

export async function refreshPremium() {
  if (!storeAvailable()) return status;
  const r = await post('iap-status', {}, true);
  if (r) setStatus(r);
  return status;
}
/** [{ id, plan, price, period, intro }] — preços vêm da App Store, já na moeda da pessoa */
export async function loadProducts() {
  if (!storeAvailable()) return [];
  return (await post('iap-products', {}, true)) || [];
}
/** 'purchased' | 'cancelled' | 'pending' | 'error' */
export async function buy(productId) {
  const r = await post('iap-buy', { product: productId }, true);
  await refreshPremium();
  return r?.result || 'error';
}
export async function restore() {
  await post('iap-restore', {}, true);
  return refreshPremium();
}
export const manageSubscription = () => post('iap-manage');

/** Uma lição de país (fora da Escola do Vinho) é Premium. */
export const lessonNeedsPremium = lessonId => {
  const info = lessonIndex[lessonId];
  return !!info && info.unit.country !== SCHOOL && !premiumActive();
};
export const countryNeedsPremium = slug => slug && slug !== SCHOOL && !premiumActive();
/** leituras de rótulo que restam: 3 no total no plano grátis; no Premium, o teto justo do mês */
export const scansLeft = s => {
  const all = (s.scans || []).filter(x => !x.manual); // nota sem leitura não gasta leitura
  if (premiumActive()) {
    if (status.admin || !storeAvailable()) return Infinity;
    const d = new Date(), from = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    return Math.max(0, FAIR_SCANS_PER_MONTH - all.filter(x => (x.at || 0) >= from).length);
  }
  return Math.max(0, FREE_SCANS - all.length);
};

if (storeAvailable()) refreshPremium();
checkAdmin();
