import './preview.js';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/app.css';
import './styles/fx.css';
import './styles/screens.css';
import './styles/lesson.css';

createRoot(document.getElementById('root')).render(<App />);
import './styles/pastel.css';
import './styles/guias.css';
import './styles/avatar.css';

/* Telas grandes de toque (iPhone Duo aberto, iPad): o jogo é ampliado pelo tamanho real da tela,
   para ocupar a tela toda em vez de ficar numa coluna pequena. Recalcula ao dobrar/desdobrar. */
const fit = () => {
  const w = window.innerWidth, h = window.innerHeight;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const wide = coarse && w >= 560;
  const land = wide && w > h * 1.15 && w >= 880;
  const col = land ? w * 0.62 : w; // deitado: painel do explorador ocupa 38%
  const z = wide ? Math.max(1, Math.min(col / 470, h / 640, 1.7)) : 1;
  const r = document.documentElement;
  r.style.setProperty('--fz', z.toFixed(3));
  r.classList.toggle('wide', wide);
  r.classList.toggle('land', land);
};
fit();
window.addEventListener('resize', fit);
window.visualViewport?.addEventListener('resize', fit);
