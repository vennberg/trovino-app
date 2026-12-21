// Ponte com o app nativo do iPhone (Swift). No navegador tudo aqui vira "não faz nada".
// O Swift injeta window.__trovinoNative = { platform, version } e ouve
// window.webkit.messageHandlers.trovino.postMessage({ action, ... }).
const handler = () => window.webkit?.messageHandlers?.trovino;
export const isNative = () => !!(window.__trovinoNative && handler());
export const nativeInfo = () => window.__trovinoNative || null;

let seq = 0;
const waiting = {};
// o Swift responde chamando window.__trovinoNativeReply(id, result)
window.__trovinoNativeReply = (id, result) => { const w = waiting[id]; if (w) { delete waiting[id]; w(result); } };

/** Envia uma ação ao app nativo. Com `reply`, devolve uma Promise com a resposta (ou null fora do app).
    `ms`: quanto esperar a resposta (o login com Apple/Google espera a pessoa, então usa mais). */
export function post(action, data = {}, reply = false, ms = 20000) {
  const h = handler();
  if (!h || !window.__trovinoNative) return reply ? Promise.resolve(null) : undefined;
  if (!reply) { try { h.postMessage({ action, ...data }); } catch {} return undefined; }
  return new Promise(ok => {
    const id = ++seq;
    waiting[id] = ok;
    try { h.postMessage({ action, id, ...data }); } catch { delete waiting[id]; ok(null); }
    setTimeout(() => { if (waiting[id]) { delete waiting[id]; ok(null); } }, ms);
  });
}

/** Vibração tátil (Taptic Engine). kind: light | medium | heavy | success | warning | error | select */
export const haptic = kind => post('haptic', { kind });

/** Compartilhar pela folha nativa do iOS (ou Web Share / área de transferência fora do app). */
export async function share({ text, url, image }) {
  // image: data URL PNG (cartão do vinho). No app vai como foto; no navegador, como arquivo se der.
  if (isNative()) return post('share', { text, url, image: image ? image.split(',')[1] : undefined });
  if (image && navigator.canShare) {
    try {
      const blob = await (await fetch(image)).blob();
      const file = new File([blob], 'trovino-vinho.png', { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) return await navigator.share({ files: [file], text: [text, url].filter(Boolean).join('\n') });
    } catch (e) { if (e?.name === 'AbortError') return; }
  }
  try { if (navigator.share) return await navigator.share({ text, url }); } catch { return; }
  try { await navigator.clipboard.writeText([text, url].filter(Boolean).join(' ')); return 'copied'; } catch {}
}

/** Pede a avaliação da App Store (o iOS decide se mostra; no navegador não faz nada). */
export const askReview = () => post('review');

/** Lembrete diário da sequência (notificação local, sem servidor). */
export const notifyPermission = () => post('notify-permission', {}, true); // 'granted' | 'denied' | 'notDetermined' | null
export const notifyRequest = () => post('notify-request', {}, true);       // true | false | null
/** Agenda os lembretes: hour/minute do lembrete; doneToday evita lembrar hoje; streak entra no texto. */
export const notifySchedule = opts => post('notify-schedule', opts);
export const notifyCancel = () => post('notify-cancel');

/** Faixa etária declarada à Apple (Declared Age Range). 'adult' | 'minor' | 'declined' | 'unavailable' | null */
export const ageRange = () => post('age-range', {}, true);

/** Abre um link fora do app (Safari, Mail). */
export function openExternal(url) {
  if (isNative()) return post('open', { url });
  window.open(url, '_blank', 'noopener');
}
