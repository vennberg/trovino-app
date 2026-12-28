import Editor from '../avatar/Editor.jsx';
import { padraoDe, valida } from '../avatar/catalogo.js';
import { actions, useGame } from '../game/store.js';

/* Tela do editor aberta pelo Perfil, pelo baú ou por um título novo. provar: { k, v } já veste a peça. */
export default function Avatar({ nav, provar }) {
  const s = useGame();
  return (
    <Editor inicial={valida(s.profile.avatar) || padraoDe(s.profile.g)} jogador={s} provar={provar}
      onSair={() => nav.pop()} onSalvar={c => { actions.setAvatar(c); nav.pop(); }} />
  );
}
