/* Ícone de cada prato da harmonização: palavras-chave → emoji (no iPhone, os emojis da Apple). */
const RULES = [
  [/ostra|marisco|mexilh|vieira|frutos? do mar|mariscada|lagost|caranguej|siri|polvo|lula/, '🦪'],
  [/camar[aã]o|gamba|langost/, '🦐'],
  [/sushi|sashimi|japon/, '🍣'],
  [/ceviche|peixe|salm[aã]o|truta|bacalhau|atum|robalo|linguado|pescad/, '🐟'],
  [/cordeiro|carneiro|cabrito/, '🍖'],
  [/pato|ganso|magret/, '🦆'],
  [/frango|aves?\b|galinha|peru|codorna/, '🍗'],
  [/porco|leit[aã]o|pernil|lombo|bacon/, '🐖'],
  [/ca[cç]a|javali|cervo|veado/, '🦌'],
  [/churrasco|carne|bife|picanha|costela|grelhad|assad|steak|boi|bovin|hamb[uú]rguer/, '🥩'],
  [/embutid|salame|presunto|charcut|frios|copa|lingui[cç]a/, '🥓'],
  [/empanad|pastel|salgad/, '🥟'],
  [/queijo|fondue|brie|parmes|gorgonzola|camembert|cheddar/, '🧀'],
  [/pizza/, '🍕'],
  [/massa|macarr|lasanh|nhoque|ravi|espaguete|pasta/, '🍝'],
  [/risot|arroz|paella/, '🥘'],
  [/cogumel|trufa|funghi/, '🍄'],
  [/salada|folhas/, '🥗'],
  [/legume|vegeta|berinjela|abobrinha|piment[aã]o|verdura/, '🥬'],
  [/picante|apimentad|curry|tailand|indian|mexican|condimentad/, '🌶️'],
  [/ensopad|guisad|cozid|feijoad|caldo|sopa/, '🍲'],
  [/chocolate|cacau/, '🍫'],
  [/sobremesa|doce|torta|bolo|fruta|pudim|creme/, '🍰'],
  [/aperitivo|petisco|entrada|tapas|azeitona|castanha|nozes/, '🫒'],
  [/p[aã]o|bruschetta|torrada/, '🥖'],
  [/cozinha|culin[aá]ria|regional|t[ií]pic/, '🍽️']
];
export const pairIcon = text => {
  const t = String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const raw = String(text || '').toLowerCase();
  for (const [re, ic] of RULES) if (re.test(raw) || re.test(t)) return ic;
  return '🍽️';
};
export const PAIR_TINT = ['#FDE2E7', '#FBF3D0', '#E4E1FD', '#FDE7CF', '#D9F1EA', '#F0E6DC'];
