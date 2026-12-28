// Palco do editor: a pessoa montada fica numa folha só e a câmera desliza até a parte que está sendo mudada.
import { useEffect, useRef } from 'react';
import { CAMERA } from './catalogo.js';
import { H, W, monta } from './motor.js';

const CHAO = 1270;

/** cfg: avatar mostrado; cam: nome do enquadramento; pulo: número que muda quando a pessoa deve dar um pulinho */
export default function Palco({ cfg, cam, pulo, onErro }) {
  const ref = useRef(null);
  const p = useRef(null); // estado da animação, fora do React
  if (!p.current) p.current = { folha: null, velha: null, troca: 1, em: [...CAMERA[cam]], para: CAMERA[cam], pulo: 0, sujo: true, vez: 0 };
  const calmo = useRef(matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => { p.current.para = CAMERA[cam]; p.current.sujo = true; }, [cam]);
  useEffect(() => { if (pulo) p.current.pulo = 1; }, [pulo]);
  useEffect(() => {
    const e = p.current, n = ++e.vez;
    monta(cfg, [0, 0, W, H], 1152, 2040).then(f => {
      if (n !== e.vez) return;
      e.velha = e.folha; e.folha = f; e.troca = e.velha && !calmo.current ? 0 : 1; e.sujo = true;
      ref.current?.classList.add('ok');
    }).catch(() => { if (n === e.vez) onErro?.(); });
  }, [cfg]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const cv = ref.current, cx = cv.getContext('2d'), e = p.current;
    const mede = () => {
      const zoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fz')) || 1;
      const d = Math.min(devicePixelRatio * zoom, 3);
      if (cv.clientWidth) { cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; e.sujo = true; }
    };
    const olho = new ResizeObserver(mede);
    olho.observe(cv); mede();
    let id = 0, antes = performance.now();
    const quadro = t => {
      id = requestAnimationFrame(quadro);
      const dt = Math.min(0.05, (t - antes) / 1000), passo = calmo.current ? 1 : 1 - Math.exp(-dt * 9);
      antes = t;
      let mexe = e.sujo || e.troca < 1 || e.pulo > 0;
      for (let i = 0; i < 4; i++) {
        const d = e.para[i] - e.em[i];
        if (Math.abs(d) > 0.3) { e.em[i] += d * passo; mexe = true; } else e.em[i] = e.para[i];
      }
      if (!mexe || !e.folha) return;
      e.sujo = false; e.troca = Math.min(1, e.troca + dt * 5); e.pulo = Math.max(0, e.pulo - dt * 3);
      const w = cv.width, h = cv.height, [ex, ey, ew, eh] = e.em, k = Math.min(w / ew, h / eh);
      const kh = k * (1 + (calmo.current ? 0 : Math.sin(e.pulo * Math.PI) * 0.012));
      const x = w / 2 - (ex + ew / 2) * k, chao = (CHAO - ey) * k + (h - eh * k) / 2, y = chao - CHAO * kh;
      cx.clearRect(0, 0, w, h); cx.imageSmoothingQuality = 'high';
      if (eh > 900) { cx.fillStyle = 'rgba(80,40,30,.13)'; cx.beginPath(); cx.ellipse(w / 2, chao - 4 * k, 190 * k, 20 * k, 0, 0, 7); cx.fill(); }
      if (e.troca < 1) cx.drawImage(e.velha, x, y, W * k, H * kh);
      cx.globalAlpha = e.troca; cx.drawImage(e.folha, x, y, W * k, H * kh); cx.globalAlpha = 1;
      if (e.troca === 1) e.velha = null;
    };
    id = requestAnimationFrame(quadro);
    return () => { cancelAnimationFrame(id); olho.disconnect(); };
  }, []);

  return <canvas ref={ref} className="av-canvas" role="img" aria-label="Seu avatar, com as peças escolhidas" />;
}
