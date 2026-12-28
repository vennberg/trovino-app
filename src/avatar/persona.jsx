// O personagem do jogador nas telas: o avatar montado por ele ou, para quem ainda não montou, o figurino do título.
import { useEffect, useMemo, useState } from 'react';
import { img } from '../game/content.js';
import { titleOf } from '../game/rules.js';
import { Img } from '../ui/kit.jsx';
import { CAMERA, valida } from './catalogo.js';
import { monta } from './motor.js';

const prontas = new Map(); // avatar + enquadramento -> url da imagem montada
const emCurso = new Map();
let fila = Promise.resolve(); // uma por vez: a lista da liga não trava a rolagem

function imagem(cfg, modo, chave) {
  if (emCurso.has(chave)) return emCurso.get(chave);
  const inteiro = modo === 'inteiro';
  const r = !inteiro ? CAMERA[modo === 'rosto' ? 'perfil' : modo] : cfg.corpo === 2 ? CAMERA.inteiroLargo : CAMERA.inteiro;
  const h = inteiro ? 1200 : 320;
  const p = fila.then(async () => {
    const tela = await monta(cfg, r, Math.round((h * r[2]) / r[3]), h, inteiro ? null : cfg.fundo);
    const blob = await new Promise(ok => tela.toBlob(ok));
    if (!blob) throw new Error('avatar sem imagem');
    const url = URL.createObjectURL(blob);
    prontas.set(chave, url);
    return url;
  }).finally(() => emCurso.delete(chave));
  fila = p.catch(() => {});
  emCurso.set(chave, p);
  return p;
}

/** endereço da imagem do personagem. modo: 'rosto' | 'busto' | 'inteiro' (só o inteiro vem sem fundo). Enquanto o avatar é montado, undefined. */
export function usePersona({ avatar, g, gala }, stage, modo) {
  const cfg = useMemo(() => valida(avatar), [avatar]);
  const chave = cfg && modo + JSON.stringify(cfg);
  const [, pronto] = useState(0);
  const [falhou, setFalhou] = useState(null);
  useEffect(() => {
    if (!chave || prontas.has(chave)) return;
    let vivo = true;
    imagem(cfg, modo, chave).then(() => vivo && pronto(n => n + 1), () => vivo && setFalhou(chave));
    return () => { vivo = false; };
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  if (chave && falhou !== chave) return prontas.get(chave);
  const quem = (stage === 6 ? gala || g : g) === 'f' ? 'f' : 'm';
  return modo !== 'inteiro' ? img.face(quem, stage) : img.char(quem, stage);
}

/** rosto redondo do jogador (topo, liga, passaporte). who: perfil ou linha da liga; xp: total, para o figurino do título */
export function Face({ who, xp = 0, stage, ...rest }) {
  const src = usePersona(who, stage || titleOf(xp).stage, 'rosto');
  return <Img src={src} alt="" {...rest} />;
}
/** corpo inteiro sem fundo, ou outro enquadramento */
export function Corpo({ who, stage = 1, modo = 'inteiro', ...rest }) {
  return <Img src={usePersona(who, stage, modo)} alt="" {...rest} />;
}
