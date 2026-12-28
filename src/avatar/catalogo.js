// Catálogo do avatar: peças, cores, enquadramentos e o que cada pessoa pode vestir.
import { TITLES } from '../game/rules.js';

export const PELE = ['#FBE3D3', '#F6CDB0', '#EEBA98', '#DDA078', '#C68A5E', '#A86E47', '#8A5636', '#6E4129', '#54301F', '#3E2318'];
export const CABELO = [['#241A18', 'Preto'], ['#4B2A1C', 'Castanho-escuro'], ['#7A4A2B', 'Castanho'], ['#A8703F', 'Mel'], ['#DDB367', 'Loiro'], ['#B5482A', 'Ruivo'], ['#8F8A86', 'Grisalho'], ['#E9E5DF', 'Branco'], ['#74203A', 'Vinho'], ['#8E86E0', 'Lilás'], ['#F08CA6', 'Rosa']];
const PANO = [['#F3EBDC', 'Cru'], ['#74203A', 'Vinho'], ['#D96C47', 'Terracota'], ['#F7A8B8', 'Rosa'], ['#F4A340', 'Laranja'], ['#FFD36E', 'Amarelo'], ['#2F7A72', 'Petróleo'], ['#6B7A4B', 'Oliva'], ['#4F78A8', 'Azul'], ['#2C3A63', 'Marinho'], ['#A9A3F2', 'Lilás'], ['#34323B', 'Grafite']];
const FUNDO = [['#F9D3BC', 'Pêssego'], ['#F7B9C6', 'Rosa'], ['#FBE7A6', 'Amarelo'], ['#BFE3D3', 'Menta'], ['#CFCBF8', 'Lilás'], ['#BBD8F0', 'Azul']];

/* enquadramentos [x, y, largura, altura] na tela de 768 x 1360 */
export const CAMERA = {
  corpo: [50, 34, 668, 1264], perto: [204, 26, 360, 360], rosto: [264, 62, 240, 240], cabelo: [184, 30, 400, 400],
  busto: [94, 200, 580, 580], pernas: [104, 500, 560, 800], pes: [184, 1000, 400, 300], perfil: [224, 34, 320, 320],
  inteiro: [160, 14, 448, 1286], inteiroLargo: [96, 14, 576, 1286]
};

const pecas = (k, nome, op, o = {}) => ({ k, nome, t: 'peca', mini: o.mini || 'perto', cam: o.cam || o.mini || 'perto', so: o.so, op: op.map(([v, l, trava]) => ({ v, l, trava })) });
const cores = (k, nome, op, cam) => ({ k, nome, t: 'cor', cam, op: op.map((c, i) => (Array.isArray(c) ? { v: c[0], l: c[1] } : { v: c, l: `Tom ${i + 1}` })) });

/* trava: { titulo: n } abre no título n (1 a 6); { bau: raridade } sai no baú das missões do dia */
export const ABAS = [
  { id: 'corpo', l: 'Corpo', cam: 'corpo', g: [
    pecas('sexo', 'Pessoa', [['f', 'Mulher'], ['m', 'Homem']], { mini: 'corpo' }),
    pecas('corpo', 'Tipo de corpo', [[0, 'Magro'], [1, 'Médio'], [2, 'Gordinho']], { mini: 'corpo' }),
    cores('pele', 'Tom de pele', PELE, 'corpo')
  ] },
  { id: 'rosto', l: 'Rosto', cam: 'perto', g: [
    pecas('rosto', 'Rosto', [[1, 'Simpático'], [2, 'Marcante'], [3, 'Sereno'], [4, 'Experiente'], [5, 'Olhos claros'], [6, 'Sorrisão']], { mini: 'rosto', cam: 'perto' }),
    pecas('barba', 'Barba', [['nada', 'Sem barba'], ['bigode', 'Bigode'], ['cavanhaque', 'Cavanhaque'], ['barba', 'Barba cheia']], { mini: 'rosto', cam: 'perto', so: 'm' })
  ] },
  { id: 'cabelo', l: 'Cabelo', cam: 'cabelo', g: [
    cores('corCabelo', 'Cor do cabelo', CABELO, 'cabelo'),
    pecas('cab_m', 'Corte', [['curto', 'Curto'], ['lado', 'De lado'], ['topete', 'Topete'], ['raspado', 'Raspado'], ['cachos', 'Cachinhos'], ['black', 'Black power'], ['ondulado', 'Ondulado'], ['coque', 'Coque'], ['careca', 'Careca']], { mini: 'cabelo', so: 'm' }),
    pecas('cab_f', 'Corte', [['ondulado', 'Ondulado'], ['liso', 'Liso longo'], ['chanel', 'Chanel'], ['cachos', 'Cachos'], ['black', 'Black power'], ['trancas', 'Tranças'], ['rabo', 'Rabo de cavalo'], ['coque', 'Coque'], ['pixie', 'Curtinho'], ['careca', 'Careca']], { mini: 'cabelo', so: 'f' })
  ] },
  { id: 'roupa', l: 'Roupa', cam: 'corpo', g: [
    pecas('top', 'Parte de cima', [['camiseta', 'Camiseta'], ['camisa', 'Camisa de linho'], ['polo', 'Polo'], ['sueter', 'Suéter'], ['blazer', 'Blazer'], ['vestido', 'Vestido'], ['colete', 'Colete', { titulo: 4 }], ['sommelier', 'Sommelier', { titulo: 5 }], ['gala', 'Gala', { titulo: 6 }]], { mini: 'busto', cam: 'corpo' }),
    cores('corTop', 'Cor de cima', PANO, 'corpo'),
    pecas('baixo', 'Parte de baixo', [['jeans', 'Jeans'], ['calca', 'Calça'], ['bermuda', 'Bermuda'], ['saia', 'Saia']], { mini: 'pernas', cam: 'corpo' }),
    cores('corBaixo', 'Cor de baixo', [['#4F78A8', 'Jeans'], ['#2C3A63', 'Marinho'], ['#C9AE84', 'Cáqui'], ['#F3EBDC', 'Cru'], ['#77737D', 'Cinza'], ['#34323B', 'Grafite'], ['#6B7A4B', 'Oliva'], ['#74203A', 'Vinho']], 'corpo'),
    pecas('pe', 'Calçado', [['tenis', 'Tênis'], ['bota', 'Bota'], ['sapato', 'Mocassim']], { mini: 'pes' }),
    cores('corPe', 'Cor do calçado', [['#F4F1EA', 'Branco'], ['#7A4A2B', 'Couro'], ['#3A2A22', 'Café'], ['#2A272E', 'Preto'], ['#74203A', 'Vinho'], ['#2F7A72', 'Petróleo']], 'pes')
  ] },
  { id: 'extras', l: 'Extras', cam: 'cabelo', g: [
    pecas('oculos', 'Óculos', [['nada', 'Sem óculos'], ['redondo', 'Redondo'], ['quadrado', 'Quadrado'], ['sol', 'De sol']], { mini: 'rosto', cam: 'perto' }),
    cores('corOculos', 'Cor da armação', [['#2F2A30', 'Preto'], ['#6B3E26', 'Tartaruga'], ['#C9A24A', 'Dourado'], ['#74203A', 'Vinho'], ['#2F7A72', 'Petróleo']], 'perto'),
    pecas('chapeu', 'Chapéu', [['nada', 'Sem chapéu'], ['bone', 'Boné'], ['palha', 'Palha', { bau: 'rare' }], ['boina', 'Boina', { bau: 'epic' }]], { mini: 'cabelo' }),
    cores('corChapeu', 'Cor do chapéu', [['#74203A', 'Vinho'], ['#2C3A63', 'Marinho'], ['#6B7A4B', 'Oliva'], ['#8A7F78', 'Cinza'], ['#F4A340', 'Laranja'], ['#34323B', 'Grafite']], 'cabelo'),
    pecas('brinco', 'Brincos', [['nada', 'Sem brinco'], ['argola', 'Argola'], ['gota', 'Gota']], { mini: 'rosto', cam: 'perto', so: 'f' }),
    cores('corBrinco', 'Cor do brinco', [['#D9A93A', 'Dourado'], ['#C9CBD2', 'Prateado'], ['#74203A', 'Vinho'], ['#2F7A72', 'Petróleo']], 'perto'),
    cores('fundo', 'Cor de fundo', FUNDO, 'corpo')
  ] }
];
const GRUPOS = ABAS.flatMap(a => a.g);

export const PADRAO = { sexo: 'f', corpo: 1, pele: PELE[3], rosto: 1, barba: 'nada', corCabelo: CABELO[1][0], cab_m: 'curto', cab_f: 'ondulado', top: 'camisa', corTop: '#F3EBDC', baixo: 'jeans', corBaixo: '#4F78A8', pe: 'tenis', corPe: '#F4F1EA', oculos: 'nada', corOculos: '#2F2A30', chapeu: 'nada', corChapeu: '#74203A', brinco: 'nada', corBrinco: '#D9A93A', fundo: FUNDO[0][0] };
/** ponto de partida de quem ainda não montou o seu */
export const padraoDe = g => (g === 'm' ? { ...PADRAO, sexo: 'm', top: 'polo', corTop: '#2F7A72' } : { ...PADRAO });

/** troca o que não existe para homem (vestido e saia) pela peça mais próxima */
export const certo = c => (c.sexo === 'm' && (c.top === 'vestido' || c.baixo === 'saia') ? { ...c, top: c.top === 'vestido' ? 'camisa' : c.top, baixo: c.baixo === 'saia' ? 'jeans' : c.baixo } : c);

/** avatar vindo da conta ou da liga: só passa o que existe no catálogo; o resto volta ao padrão */
export const valida = a => {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
  const c = { ...PADRAO };
  for (const x of GRUPOS) if (x.op.some(o => o.v === a[x.k])) c[x.k] = a[x.k];
  return certo(c);
};

/** grupo que não faz sentido para a pessoa atual (barba em mulher, calça com vestido, cor de chapéu sem chapéu) */
export const some = (x, c) => (x.so && x.so !== c.sexo)
  || (['baixo', 'corBaixo'].includes(x.k) && ['vestido', 'gala'].includes(c.top))
  || (['pe', 'corPe'].includes(x.k) && c.top === 'gala' && c.sexo === 'm')
  || (x.k === 'corChapeu' && c.chapeu === 'nada')
  || (x.k === 'corOculos' && c.oculos === 'nada')
  || (x.k === 'corBrinco' && (c.sexo === 'm' || c.brinco === 'nada'));
export const naoTem = (x, o, c) => c.sexo === 'm' && ((x.k === 'top' && o.v === 'vestido') || (x.k === 'baixo' && o.v === 'saia'));

/* ---------- peças especiais ---------- */
const BAU = { rare: 'raro', epic: 'épico' };
/** a peça ainda está presa para este jogador? s: { xp, closet } */
export const presa = (o, s) => !!o.trava && (o.trava.titulo ? (s.xp || 0) < TITLES[o.trava.titulo - 1].xp : !s.closet?.[o.v]);
/** como a peça abre: "libera no título Sommelier, com 15.000 XP" */
export const comoAbre = o => (o.trava.titulo ? `libera no título ${TITLES[o.trava.titulo - 1].m}, com ${TITLES[o.trava.titulo - 1].xp.toLocaleString('pt-BR')} XP` : `sai no baú ${BAU[o.trava.bau]} das missões do dia`);
/** todas as peças especiais, na ordem: { k, v, l, trava } */
export const ESPECIAIS = GRUPOS.flatMap(x => x.op.filter(o => o.trava).map(o => ({ k: x.k, ...o })));
export const pecaDoTitulo = n => ESPECIAIS.find(o => o.trava.titulo === n) || null;
export const pecaDoBau = raridade => ESPECIAIS.find(o => o.trava.bau === raridade) || null;

const um = a => a[Math.floor(Math.random() * a.length)];
/** avatar sorteado, só com peças que o jogador já tem */
export const sorteia = (s, fixo) => {
  const c = {};
  for (const x of GRUPOS) c[x.k] = um(x.op.filter(o => !presa(o, s))).v;
  // rosto experiente com cabelo grisalho; nos outros, cores naturais
  c.corCabelo = um(c.rosto === 4 ? CABELO.slice(6, 8) : CABELO.slice(0, 6))[0];
  if (Math.random() < 0.6) c.oculos = 'nada';
  if (Math.random() < 0.75) c.chapeu = 'nada';
  if (Math.random() < 0.5) c.barba = 'nada';
  if (c.corBaixo === c.corTop) c.corBaixo = '#4F78A8';
  return certo({ ...c, ...fixo });
};
