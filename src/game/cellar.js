// Adega de verdade: garrafas que a pessoa tem em casa, janela de consumo estimada e avisos.
// A janela vem do catálogo (a IA estima na leitura do rótulo, em anos depois da safra);
// sem ela, ou estimada otimista demais, vale a tabela por estilo abaixo.
import { isNative, notifyRequest, post } from './native.js';

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** 6 estilos: janela de reserva (anos depois da safra), teto da estimativa, prazo sem safra e cuidados na voz do Barrica. */
export const STYLES = {
  tinto_leve: {
    name: 'Tinto leve', from: 0, to: 3, max: 6, nv: 2,
    care: 'Deita ela, que a rolha agradece. Lugar fresco, escuro e quieto, longe do fogão e de cima da geladeira. Tinto leve gosta de ser bebido jovem, com a fruta viva.',
    fact: 'Tinto leve vai bem um pouco mais fresco que a sala: uns 15 minutos na geladeira antes de servir fazem diferença.'
  },
  tinto_encorpado: {
    name: 'Tinto encorpado', from: 1, to: 6, max: 15, nv: 3,
    care: 'Deita ela, que a rolha agradece. Lugar fresco, escuro e quieto, longe do fogão e de cima da geladeira. No Brasil, o inimigo número 1 é o calor: o armário mais fresco da casa vale mais que uma estante bonita.',
    fact: 'Com o tempo, os taninos de um tinto encorpado ficam mais macios e a fruta fresca dá lugar a notas de couro, terra e especiarias.'
  },
  branco: {
    name: 'Branco', from: 0, to: 2, max: 8, nv: 1,
    care: 'Branco não gosta de luz nem de calor: guarde no escuro, longe da janela. Gelar só antes de servir, porque meses na geladeira secam a rolha.',
    fact: 'A maioria dos brancos é feita para ser bebida jovem, com a fruta e o frescor no auge.'
  },
  rose: {
    name: 'Rosé', from: 0, to: 1, max: 3, nv: 1,
    care: 'Rosé é para beber cedo. Guarde no escuro e no fresco, e não espere muito: a cor rosa vai ficando alaranjada com o tempo.',
    fact: 'A cor do rosé vem da casca da uva tinta, que fica pouco tempo em contato com o suco.'
  },
  espumante: {
    name: 'Espumante', from: 0, to: 2, max: 8, nv: 2,
    care: 'Espumante gosta de escuro e temperatura estável. Pode ficar em pé por pouco tempo, mas por meses o melhor é deitar. Gelar bem só antes de abrir.',
    fact: 'Espumante se abre girando a garrafa, não a rolha, e com a garrafa inclinada: assim sai um suspiro, não um estouro.'
  },
  fortificado: {
    name: 'Fortificado ou doce', from: 0, to: 10, max: 30, nv: 5,
    care: 'Fortificados e doces aguentam bem o tempo. Guarde no fresco e no escuro; depois de aberto, o fortificado dura semanas com a rolha de volta.',
    fact: 'Fortificados, como o Porto, recebem aguardente vínica durante ou depois da fermentação, o que deixa o vinho mais alcoólico e, muitas vezes, doce.'
  }
};

const BOLD = ['cabernet sauvignon', 'malbec', 'tannat', 'syrah', 'shiraz', 'carmenere', 'touriga nacional', 'nebbiolo', 'tempranillo', 'petit verdot', 'bonarda', 'montepulciano', 'sangiovese', 'aglianico'];

/** Estilo do vinho: o que a leitura devolveu ou, para fichas antigas, uma dedução pelo tipo e pela uva. */
export function styleOf(w) {
  if (w?.style && STYLES[w.style]) return w.style;
  const t = norm(w?.wine_type);
  if (t.startsWith('espum')) return 'espumante';
  if (t.startsWith('ros')) return 'rose';
  if (t.startsWith('bran')) return 'branco';
  if (t.startsWith('fort') || t.startsWith('sobre')) return 'fortificado';
  const grapes = (w?.grapes || []).map(norm);
  return grapes.some(g => BOLD.some(b => g.includes(b))) ? 'tinto_encorpado' : 'tinto_leve';
}

/** Janela em anos do calendário. Com safra: safra + anos da estimativa; sem safra: a partir do ano em que guardou. */
export function windowOf(w, vintage, addedAt = Date.now()) {
  const st = STYLES[styleOf(w)];
  if (!vintage) { const y = new Date(addedAt).getFullYear(); return { from: y, to: y + st.nv, est: true, nv: true }; }
  let a = Number.isInteger(w?.drink_from) ? w.drink_from : st.from;
  let b = Number.isInteger(w?.drink_to) ? w.drink_to : st.to;
  b = Math.min(Math.max(b, a), st.max); // teto do estilo segura estimativa otimista
  a = Math.min(a, b);
  return { from: vintage + a, to: vintage + b, est: true, nv: false };
}

const START = y => new Date(y, 0, 1).getTime();
const END = y => new Date(y, 11, 31, 23, 59).getTime();
const LAST_MS = 182 * 864e5; // última chamada: os 6 meses finais da janela

/** young | ready | last | past, com o texto curto que a tela mostra. */
export function statusOf(win, now = Date.now()) {
  if (now < START(win.from)) return { k: 'young', label: `Guarde até ${win.from}`, short: `Abre em ${win.from}` };
  if (now > END(win.to)) return { k: 'past', label: 'Beba logo, ela pode ter cansado', short: 'Beba logo' };
  if (now > END(win.to) - LAST_MS) return { k: 'last', label: 'Abra nos próximos meses', short: `Abra até ${win.to}` };
  return { k: 'ready', label: `Pode abrir. Melhor até ${win.to}`, short: `Melhor até ${win.to}` };
}
export const STATUS_ORDER = { last: 0, past: 1, ready: 2, young: 3 };
export const STATUS_PT = { last: 'Última chamada', past: 'Passou do ponto', ready: 'No ponto', young: 'Guardando' };

/** posição (0 a 1) de um instante numa régua do ano a até o ano b */
export const along = (t, a, b) => Math.max(0, Math.min(1, (t - START(a)) / (END(b) - START(a))));

/** chave da garrafa na adega: vinho + safra (a mesma linha em duas safras são duas entradas) */
export const cellarKey = (wineKey, vintage) => `${wineKey}@${vintage || 'nv'}`;

// ---------- avisos (notificação local do iPhone) ----------
const fireAt = (y, m, d) => new Date(y, m, d, 19, 0).getTime(); // 19h, hora boa para abrir um vinho

/** Os avisos de uma garrafa: entrando no ponto (se ainda é jovem) e última chamada. */
export function alertsOf(b, now = Date.now()) {
  const out = [];
  const name = `${b.name}${b.vintage ? ' ' + b.vintage : ''}`;
  if (now < START(b.from)) out.push({ id: `${b.key}:ready`, at: fireAt(b.from, 0, 2), title: 'Hora de abrir!', body: `O ${name} entrou no ponto. O Barrica já separou as taças.` });
  const last = END(b.to) - LAST_MS;
  if (now < last) out.push({ id: `${b.key}:last`, at: fireAt(new Date(last).getFullYear(), new Date(last).getMonth(), new Date(last).getDate()), title: 'Última chamada', body: `Abra o ${name} nos próximos meses, antes que ele passe do ponto.` });
  return out;
}

/** Reagenda no iPhone os próximos 20 avisos da adega (o iOS guarda no máximo 64 pendentes no total). */
export function syncCellarAlerts(cellar) {
  if (!isNative()) return;
  const now = Date.now();
  const items = Object.values(cellar || {})
    .filter(b => b.qty > 0 && b.notify !== false)
    .flatMap(b => alertsOf(b, now))
    .filter(a => a.at > now)
    .sort((a, b) => a.at - b.at)
    .slice(0, 20);
  // uma chamada só: o Swift apaga os avisos da adega pendentes e agenda estes (lista vazia = só apaga)
  post('notify-at', { items: items.map(a => ({ ...a, id: 'trovino-cellar-' + a.id, at: Math.round(a.at / 1000) })) });
}

/** Pede a permissão de notificação na primeira garrafa com aviso (só no app do iPhone). */
export const askAlerts = () => (isNative() ? notifyRequest() : Promise.resolve(null));
