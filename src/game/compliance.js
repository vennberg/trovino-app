// Exigências da App Store (e da LGPD) num lugar só: idade, consentimento da IA do scanner,
// contato, documentos legais, lembretes e exclusão da conta.
import { sb, currentUser } from './auth.js';
import { notifyCancel, notifySchedule } from './native.js';
import { today } from './rules.js';

/* ---- dados públicos do responsável (aparecem na política, nos termos e no perfil) ---- */
export const CONTACT_EMAIL = 'suporte@trovino.io';
export const PUBLIC_SITE = 'https://trovino.io/';
export const DOCS = {
  privacidade: { title: 'Política de privacidade', file: 'privacidade.html' },
  termos: { title: 'Termos de uso', file: 'termos.html' }
};
export const docUrl = (k, local = true) => (local ? './' : PUBLIC_SITE) + DOCS[k].file;
export const mailto = (subject = 'Trovino') => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;

const ls = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: k => { try { localStorage.removeItem(k); } catch {} }
};

/* ---- portão de idade (18+). Vale para todos, inclusive convidados. ---- */
const AGE = 'trovino3-age';
export const ageStatus = () => ls.get(AGE); // 'ok' | 'minor' | null
export const setAge = v => ls.set(AGE, v);

/* ---- consentimento para enviar a foto do rótulo à IA (Anthropic) ---- */
const AI = 'trovino3-ai-consent';
export const aiConsent = () => ls.get(AI) === '1';
export const setAiConsent = on => (on ? ls.set(AI, '1') : ls.del(AI));
/* ---- consentimento do Barrica: foto do prato e perguntas escritas (é outro uso, então tem pedido próprio) ---- */
const AI_BARRICA = 'trovino3-ai-barrica';
export const barricaConsent = () => ls.get(AI_BARRICA) === '1';
export const setBarricaConsent = on => (on ? ls.set(AI_BARRICA, '1') : ls.del(AI_BARRICA));

/* ---- lembrete diário da sequência ---- */
const REM = 'trovino3-reminder';
export const reminder = () => { try { return JSON.parse(ls.get(REM)) || null; } catch { return null; } }; // { on, hour, minute }
export const setReminder = r => { if (r) ls.set(REM, JSON.stringify(r)); else ls.del(REM); };

/** Reagenda os lembretes com base na sequência atual. Chamado quando o estado do jogo muda. */
export function syncReminder(streak) {
  const r = reminder();
  if (!r?.on) return notifyCancel();
  notifySchedule({ hour: r.hour ?? 19, minute: r.minute ?? 0, streak: streak?.count || 0, doneToday: streak?.last === today() });
}

/* ---- exclusão da conta (Guideline 5.1.1(v)) ---- */
export async function deleteAccount() {
  if (!currentUser()) throw new Error('Não há conta conectada.');
  const { data, error } = await sb.functions.invoke('delete-account', { body: { confirm: true } });
  if (error) {
    let msg = 'Não consegui apagar a conta agora. Confira a internet e tente de novo.';
    try { const j = await error.context?.json?.(); if (j?.error) msg = j.error; } catch {}
    throw new Error(msg);
  }
  return data;
}

/** Apaga as preferências locais ligadas à pessoa (mantém só a confirmação de idade). */
export function forgetLocal() {
  [AI, AI_BARRICA, REM, 'trovino3-mute'].forEach(ls.del);
  notifyCancel();
}
