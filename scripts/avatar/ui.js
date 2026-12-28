import { monta, W, H } from './motor.js';
const P = self.PECAS;
const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const ic = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const LOCK = ic('<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
/* ---------- catálogo ---------- */
const PELE = ['#FBE3D3', '#F6CDB0', '#EEBA98', '#DDA078', '#C68A5E', '#A86E47', '#8A5636', '#6E4129', '#54301F', '#3E2318'];
const CAB = [['#241A18', 'Preto'], ['#4B2A1C', 'Castanho-escuro'], ['#7A4A2B', 'Castanho'], ['#A8703F', 'Mel'], ['#DDB367', 'Loiro'], ['#B5482A', 'Ruivo'], ['#8F8A86', 'Grisalho'], ['#E9E5DF', 'Branco'], ['#74203A', 'Vinho'], ['#8E86E0', 'Lilás'], ['#F08CA6', 'Rosa']];
const PANO = [['#F3EBDC', 'Cru'], ['#74203A', 'Vinho'], ['#D96C47', 'Terracota'], ['#F7A8B8', 'Rosa'], ['#F4A340', 'Laranja'], ['#FFD36E', 'Amarelo'], ['#2F7A72', 'Petróleo'], ['#6B7A4B', 'Oliva'], ['#4F78A8', 'Azul'], ['#2C3A63', 'Marinho'], ['#A9A3F2', 'Lilás'], ['#34323B', 'Grafite']];
const FUNDO = [['#F9D3BC', 'Pêssego'], ['#F7B9C6', 'Rosa'], ['#FBE7A6', 'Amarelo'], ['#BFE3D3', 'Menta'], ['#CFCBF8', 'Lilás'], ['#BBD8F0', 'Azul']];
const R = { corpo: [50, 34, 668, 1264], rosto: [264, 62, 240, 240], perto: [204, 26, 360, 360], cabelo: [184, 30, 400, 400], busto: [94, 200, 580, 580], pernas: [104, 500, 560, 800], pes: [184, 1000, 400, 300], perfil: [224, 34, 320, 320] };
const g = (k, nome, op, o = {}) => ({ k, nome, t: 'peca', mini: o.mini || 'rosto', cam: o.cam || o.mini || 'perto', so: o.so, op: op.map(x => ({ v: x[0], l: x[1], lock: x[2] })) });
const cor = (k, nome, op, cam) => ({ k, nome, t: 'cor', cam, op: op.map((c, i) => Array.isArray(c) ? { v: c[0], l: c[1] } : { v: c, l: `Tom ${i + 1}` }) });
const TIT = (xp, t) => `libera no título ${t}, com ${xp} XP`;
const ABAS = [
  { id: 'corpo', l: 'Corpo', cam: 'corpo', g: [g('sexo', 'Pessoa', [['f', 'Mulher'], ['m', 'Homem']], { mini: 'corpo' }), g('corpo', 'Tipo de corpo', [[0, 'Magro'], [1, 'Médio'], [2, 'Gordinho']], { mini: 'corpo' }), cor('pele', 'Tom de pele', PELE, 'corpo')] },
  { id: 'rosto', l: 'Rosto', cam: 'perto', g: [g('rosto', 'Rosto', [[1, 'Simpático'], [2, 'Marcante'], [3, 'Sereno'], [4, 'Experiente'], [5, 'Olhos claros'], [6, 'Sorrisão']]), g('barba', 'Barba', [['nada', 'Sem barba'], ['bigode', 'Bigode'], ['cavanhaque', 'Cavanhaque'], ['barba', 'Barba cheia']], { so: 'm' })] },
  { id: 'cabelo', l: 'Cabelo', cam: 'cabelo', g: [cor('corCabelo', 'Cor do cabelo', CAB, 'cabelo'),
    g('cab_m', 'Corte', [['curto', 'Curto'], ['lado', 'De lado'], ['topete', 'Topete'], ['raspado', 'Raspado'], ['cachos', 'Cachinhos'], ['black', 'Black power'], ['ondulado', 'Ondulado'], ['coque', 'Coque'], ['careca', 'Careca']], { mini: 'cabelo', so: 'm' }),
    g('cab_f', 'Corte', [['ondulado', 'Ondulado'], ['liso', 'Liso longo'], ['chanel', 'Chanel'], ['cachos', 'Cachos'], ['black', 'Black power'], ['trancas', 'Tranças'], ['rabo', 'Rabo de cavalo'], ['coque', 'Coque'], ['pixie', 'Curtinho'], ['careca', 'Careca']], { mini: 'cabelo', so: 'f' })] },
  { id: 'roupa', l: 'Roupa', cam: 'corpo', g: [
    g('top', 'Parte de cima', [['camiseta', 'Camiseta'], ['camisa', 'Camisa de linho'], ['polo', 'Polo'], ['sueter', 'Suéter'], ['blazer', 'Blazer'], ['vestido', 'Vestido'], ['colete', 'Colete', TIT('5.000', 'Conhecedor')], ['sommelier', 'Sommelier', TIT('15.000', 'Sommelier')], ['gala', 'Gala', TIT('40.000', 'Grand Cru')]], { mini: 'busto', cam: 'corpo' }),
    cor('corTop', 'Cor de cima', PANO, 'corpo'),
    g('baixo', 'Parte de baixo', [['jeans', 'Jeans'], ['calca', 'Calça'], ['bermuda', 'Bermuda'], ['saia', 'Saia']], { mini: 'pernas', cam: 'corpo' }),
    cor('corBaixo', 'Cor de baixo', [['#4F78A8', 'Jeans'], ['#2C3A63', 'Marinho'], ['#C9AE84', 'Cáqui'], ['#F3EBDC', 'Cru'], ['#77737D', 'Cinza'], ['#34323B', 'Grafite'], ['#6B7A4B', 'Oliva'], ['#74203A', 'Vinho']], 'corpo'),
    g('pe', 'Calçado', [['tenis', 'Tênis'], ['bota', 'Bota'], ['sapato', 'Mocassim']], { mini: 'pes' }),
    cor('corPe', 'Cor do calçado', [['#F4F1EA', 'Branco'], ['#7A4A2B', 'Couro'], ['#3A2A22', 'Café'], ['#2A272E', 'Preto'], ['#74203A', 'Vinho'], ['#2F7A72', 'Petróleo']], 'pes')] },
  { id: 'extras', l: 'Extras', cam: 'cabelo', g: [
    g('oculos', 'Óculos', [['nada', 'Sem óculos'], ['redondo', 'Redondo'], ['quadrado', 'Quadrado'], ['sol', 'De sol']]), cor('corOculos', 'Cor da armação', [['#2F2A30', 'Preto'], ['#6B3E26', 'Tartaruga'], ['#C9A24A', 'Dourado'], ['#74203A', 'Vinho'], ['#2F7A72', 'Petróleo']], 'perto'),
    g('chapeu', 'Chapéu', [['nada', 'Sem chapéu'], ['bone', 'Boné'], ['palha', 'Palha', 'sai no baú raro das missões do dia'], ['boina', 'Boina', 'sai no baú épico das missões do dia']], { mini: 'cabelo' }), cor('corChapeu', 'Cor do chapéu', [['#74203A', 'Vinho'], ['#2C3A63', 'Marinho'], ['#6B7A4B', 'Oliva'], ['#8A7F78', 'Cinza'], ['#F4A340', 'Laranja'], ['#34323B', 'Grafite']], 'cabelo'),
    g('brinco', 'Brincos', [['nada', 'Sem brinco'], ['argola', 'Argola'], ['gota', 'Gota']], { so: 'f' }), cor('corBrinco', 'Cor do brinco', [['#D9A93A', 'Dourado'], ['#C9CBD2', 'Prateado'], ['#74203A', 'Vinho'], ['#2F7A72', 'Petróleo']], 'perto'),
    cor('fundo', 'Cor de fundo', FUNDO, 'corpo')] }
];
const START = { sexo: 'f', corpo: 1, pele: PELE[3], rosto: 1, barba: 'nada', corCabelo: CAB[1][0], cab_m: 'curto', cab_f: 'ondulado', top: 'camisa', corTop: '#F3EBDC', baixo: 'jeans', corBaixo: '#4F78A8', pe: 'tenis', corPe: '#F4F1EA', oculos: 'nada', corOculos: '#2F2A30', chapeu: 'nada', corChapeu: '#74203A', brinco: 'nada', corBrinco: '#D9A93A', fundo: FUNDO[0][0] };
/* ---------- estado ---------- */
const KEY = 'trovino-avatar-2';
let cfg = START, aba = 'corpo', hist = [], provando = null;
try { cfg = { ...START, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch {} };
const certo = c => c.sexo === 'm' && (c.top === 'vestido' || c.baixo === 'saia') ? { ...c, top: c.top === 'vestido' ? 'camisa' : c.top, baixo: c.baixo === 'saia' ? 'jeans' : c.baixo } : c;
const agora = () => (provando ? { ...cfg, ...provando } : cfg);
const some = (x, c) => (x.so && x.so !== c.sexo) || (['baixo', 'corBaixo'].includes(x.k) && ['vestido', 'gala'].includes(c.top)) || (['pe', 'corPe'].includes(x.k) && c.top === 'gala' && c.sexo === 'm') || (x.k === 'corChapeu' && c.chapeu === 'nada') || (x.k === 'corOculos' && c.oculos === 'nada') || (x.k === 'corBrinco' && (c.sexo === 'm' || c.brinco === 'nada'));
const fora = (x, o, c) => c.sexo === 'm' && ((x.k === 'top' && o.v === 'vestido') || (x.k === 'baixo' && o.v === 'saia'));

/* ---------- palco: a pessoa montada fica numa folha só, a câmera só aproxima ---------- */
const cv = $('#palco'), cx = cv.getContext('2d'), reduz = matchMedia('(prefers-reduced-motion: reduce)');
let folha = null, velha = null, troca = 1, cam = [...R.corpo], para = R.corpo, pulo = 0, vivo = true, vez = 0, sujo = true;
const foca = k => { para = R[k] || R.corpo; sujo = true; };
async function veste() {
  const n = ++vez; $('#cena').style.setProperty('--f', cfg.fundo);
  try { const f = await monta(certo(agora()), P, [0, 0, W, H], 1152, 2040); if (n !== vez) return; velha = folha; folha = f; troca = velha && !reduz.matches ? 0 : 1; sujo = true; $('#cena').classList.add('ok'); }
  catch (e) { if (n === vez) aviso('Uma peça não carregou. Confira a internet e toque de novo.'); }
}
function tamanho() { const b = cv.parentElement, p = Math.min(devicePixelRatio, 3); if (!b.clientWidth) return; cv.width = b.clientWidth * p; cv.height = b.clientHeight * p; sujo = true; }
new ResizeObserver(tamanho).observe(cv.parentElement);
let t0 = performance.now();
function quadro(t) {
  const dt = Math.min(.05, (t - t0) / 1000), e = reduz.matches ? 1 : 1 - Math.exp(-dt * 9); t0 = t;
  let mexe = sujo || troca < 1 || pulo > 0; for (let i = 0; i < 4; i++) { const d = para[i] - cam[i]; if (Math.abs(d) > .3) { cam[i] += d * e; mexe = true; } else cam[i] = para[i]; }
  if (!mexe || !folha) return; sujo = false; troca = Math.min(1, troca + dt * 5); pulo = Math.max(0, pulo - dt * 3);
  const w = cv.width, h = cv.height, k = Math.min(w / cam[2], h / cam[3]), q = reduz.matches ? 0 : Math.sin(pulo * Math.PI) * .012;
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, w, h); cx.imageSmoothingQuality = 'high';
  const x = w / 2 - (cam[0] + cam[2] / 2) * k, chao = (1270 - cam[1]) * k + (h - cam[3] * k) / 2, kh = k * (1 + q), y = chao - 1270 * kh;
  if (cam[3] > 900) { cx.fillStyle = 'rgba(80,40,30,.13)'; cx.beginPath(); cx.ellipse(w / 2, chao - 4 * k, 190 * k, 20 * k, 0, 0, 7); cx.fill(); }
  if (troca < 1) cx.drawImage(velha, x, y, W * k, H * kh);
  cx.globalAlpha = troca; cx.drawImage(folha, x, y, W * k, H * kh); cx.globalAlpha = 1; if (troca === 1) velha = null;
}
(function laco(t) { if (vivo && !document.hidden) quadro(t || performance.now()); requestAnimationFrame(laco); })();

/* ---------- miniaturas ---------- */
const foto = (c, modo, w, h = w) => { const p = Math.min(devicePixelRatio, 2), r = R[modo], a = w / h, rr = r[2] / r[3], q = [...r]; if (rr > a) { q[3] = r[2] / a; q[1] -= (q[3] - r[3]) / 2; } else { q[2] = r[3] * a; q[0] -= (q[2] - r[2]) / 2; } return monta(certo(c), P, q, Math.round(w * p), Math.round(h * p)); };
let lote = 0;
async function pede(l) { const n = ++lote; const um = async () => { for (let f; n === lote && (f = l.shift());) { try { const im = await foto(f.c, f.modo, f.w, f.h); if (n === lote) { f.em.replaceChildren(im); f.em.classList.add('ok'); } } catch {} await new Promise(r => setTimeout(r)); } }; await Promise.all([um(), um(), um()]); }

/* ---------- painel ---------- */
function abas() { $('#abas').replaceChildren(...ABAS.map(a => { const b = el('button', '', a.l); b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'aba-' + a.id; b.setAttribute('aria-selected', a.id === aba); b.onclick = () => { aba = a.id; if (provando) larga(); foca(a.cam); abas(); painel(true); const n = $('#aba-' + aba); n.scrollIntoView({ inline: 'center', block: 'nearest' }); n.focus({ preventScroll: true }); }; return b; })); }
const TAM = { corpo: [92, 132], pernas: [92, 120], pes: [92, 70] };
function painel(topo) {
  const box = $('#painel'), y = box.scrollTop, A = ABAS.find(a => a.id === aba), f = [], c = certo(agora()), real = certo(cfg);
  box.replaceChildren(...A.g.filter(x => !some(x, c)).map(x => {
    const s = el('section'); s.append(el('h3', '', x.nome)); s.dataset.k = x.k;
    const gr = el('div', x.t === 'cor' ? 'cores' : 'pecas ' + x.mini); gr.setAttribute('role', 'radiogroup'); gr.setAttribute('aria-label', x.nome);
    x.op.filter(o => !fora(x, o, c)).forEach(o => {
      const b = el('button', x.t === 'cor' ? 'cor' : 'peca'); b.type = 'button'; b.o = o; if (o.lock) b.classList.add('presa');
      b.classList.toggle('prova', provando?.[x.k] === o.v); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', real[x.k] === o.v); b.setAttribute('aria-label', o.l + (o.lock ? ', ' + o.lock : ''));
      if (x.t === 'cor') { b.style.setProperty('--c', o.v); b.title = o.l; }
      else { const q = el('span', 'mini'), [w, h] = TAM[x.mini] || [92, 92]; b.append(q, el('b', '', o.l)); if (o.lock) b.append(el('i', 'cad', LOCK)); f.push({ em: q, c: { ...c, ...(x.k.startsWith('cab_') ? { chapeu: 'nada' } : {}), ...(x.k === 'top' ? { cab_f: 'coque', cab_m: 'curto' } : {}), [x.k]: o.v }, modo: x.mini, w, h }); }
      b.onclick = () => escolhe(x, o); gr.append(b);
    });
    s.append(gr); return s;
  }));
  box.scrollTop = topo ? 0 : y; pede(f); $('#desfaz').disabled = !hist.length;
}
function aviso(t, acao) { const a = $('#aviso'); a.replaceChildren(el('span', '', t)); if (acao) { const b = el('button', '', 'Tirar'); b.type = 'button'; b.onclick = () => { larga(); painel(); }; a.append(b); } a.hidden = false; clearTimeout(aviso.t); if (!acao) aviso.t = setTimeout(() => (a.hidden = true), 3200); }
function larga() { provando = null; $('#aviso').hidden = true; veste(); }
function escolhe(x, o) {
  foca(x.cam);
  if (o.lock) { provando = { [x.k]: o.v }; veste(); pulo = 1; marca(); aviso(`<b>${o.l}</b> ${o.lock}.`, true); agenda(); return; }
  if (provando) larga();
  if (certo(cfg)[x.k] === o.v) return marca();
  hist.push(cfg); if (hist.length > 60) hist.shift();
  cfg = { ...cfg, [x.k]: o.v }; keep(); veste(); if (x.t === 'peca') pulo = 1; marca(); agenda();
}
const agenda = () => { clearTimeout(agenda.t); agenda.t = setTimeout(() => painel(), 420); };
function marca() { const c = certo(cfg); document.querySelectorAll('#painel section').forEach(s => s.querySelectorAll('[role=radio]').forEach(b => { b.setAttribute('aria-checked', c[s.dataset.k] === b.o.v); b.classList.toggle('prova', provando?.[s.dataset.k] === b.o.v); })); $('#desfaz').disabled = !hist.length; }
const pick = a => a[Math.floor(Math.random() * a.length)];
function sorte(fixo = {}) { const c = { ...START }; ABAS.forEach(A => A.g.forEach(x => { c[x.k] = pick(x.op.filter(o => !o.lock)).v; })); c.corCabelo = pick(c.rosto === 4 ? CAB.slice(6, 8) : CAB.slice(0, 6))[0]; if (Math.random() < .6) c.oculos = 'nada'; if (Math.random() < .75) c.chapeu = 'nada'; if (Math.random() < .5) c.barba = 'nada'; if (c.corBaixo === c.corTop) c.corBaixo = '#4F78A8'; return { ...c, ...fixo }; }
$('#sorte').onclick = () => { hist.push(cfg); cfg = sorte({ fundo: cfg.fundo }); provando = null; $('#aviso').hidden = true; keep(); veste(); foca('corpo'); pulo = 1; painel(); };
$('#desfaz').onclick = () => { if (!hist.length) return; cfg = hist.pop(); provando = null; $('#aviso').hidden = true; keep(); veste(); painel(); };

/* ---------- onde aparece ---------- */
const LIGA = [['Marina', 1240, { sexo: 'f', cab_f: 'black', pele: PELE[7], rosto: 2, corCabelo: CAB[0][0], brinco: 'argola', corTop: '#F4A340', top: 'camiseta', fundo: FUNDO[3][0] }], ['Você', 1085], ['Téo', 960, { sexo: 'm', cab_m: 'topete', corpo: 0, pele: PELE[1], rosto: 5, corCabelo: CAB[5][0], oculos: 'quadrado', top: 'polo', corTop: '#4F78A8', fundo: FUNDO[2][0] }], ['Dona Célia', 870, { sexo: 'f', cab_f: 'coque', corpo: 2, pele: PELE[2], rosto: 4, corCabelo: CAB[7][0], oculos: 'redondo', top: 'camisa', corTop: '#A9A3F2', fundo: FUNDO[1][0] }], ['Rafa', 655, { sexo: 'm', cab_m: 'cachos', pele: PELE[5], rosto: 6, corCabelo: CAB[0][0], barba: 'barba', top: 'sueter', corTop: '#2F7A72', fundo: FUNDO[4][0] }]];
$('#pronto').onclick = () => {
  if (provando) larga(); vivo = false; document.body.dataset.tela = 'perfil'; $('#perfil').scrollTop = 0;
  const put = async (e, c, m, w, h) => { e.style.setProperty('--f', c.fundo); try { e.replaceChildren(await foto(c, m, w, h)); } catch {} };
  put($('#h-topo'), cfg, 'perfil', 60); put($('#h-card'), cfg, 'corpo', 150, 278);
  $('#liga').replaceChildren(...LIGA.map(([nm, xp, a], i) => { const li = el('li', a ? '' : 'eu'), f = el('span', 'face'); put(f, a ? { ...START, ...a } : cfg, 'perfil', 52); li.append(el('em', '', i + 1), f, el('b', '', nm), el('small', '', xp.toLocaleString('pt-BR') + ' XP')); return li; }));
  $('#editar').focus({ preventScroll: true });
};
$('#editar').onclick = () => { document.body.dataset.tela = 'editor'; vivo = true; tamanho(); $('#pronto').focus({ preventScroll: true }); };
veste(); abas(); painel(true); tamanho();
self.__av = { ABAS, START, sorte, foto, certo, P, set: c => { cfg = { ...START, ...c }; provando = null; painel(true); return veste(); }, get: () => cfg };
