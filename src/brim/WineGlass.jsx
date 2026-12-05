import { useEffect, useRef, useState } from 'react';
import { Spring, clamp } from './lib/motion';
import { GlassRenderer } from './renderer';
import { bake, levelOf } from './vessel';

/* Taça de vinho em vidro de verdade (raymarching), do componente "Brim" da biblioteca Scrolltide.
   Aqui só usamos o motor de renderização: a taça enche até `pct` com mola e a superfície balança. */
const WINES = {
  tinto: { abs: [0.42, 2.7, 2.3], scat: 0, alb: [0, 0, 0] },
  rose: { abs: [0.05, 0.5, 0.34], scat: 0, alb: [0, 0, 0] },
  branco: { abs: [0.03, 0.07, 0.36], scat: 0, alb: [0, 0, 0] },
  espumante: { abs: [0.03, 0.06, 0.3], scat: 0.12, alb: [0.95, 0.92, 0.8] }
};
let baked = null;

export default function WineGlass({ pct = 0, kind = 'tinto', width = 220, height = 250, bg = '#fdf9f0', delay = 500, onReady }) {
  const cv = useRef(null);
  const target = useRef(pct);
  const [ok, setOk] = useState(false);
  target.current = pct;

  useEffect(() => {
    const canvas = cv.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const r = new GlassRenderer(canvas, bg);
    baked ||= bake('wine');
    const drink = { name: kind, vessel: 'wine', liquid: WINES[kind] || WINES.tinto, fizz: kind === 'espumante' ? 0.6 : 0, presets: [0, 0, 0], start: 0, hydration: 0, stat: { kind: 'free', perMl: 0 } };
    const full = baked.maxMl * 0.78;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vol = new Spring(0, 34, 9), tx = new Spring(0, 38, 2.2), tz = new Spring(0, 52, 2.8);
    let raf = 0, last = 0, prevV = 0, time = 0, wetY = baked.floorY, quiet = 0, still = false, dead = false, started = 0;

    const frame = now => {
      if (dead) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      started ||= now;
      vol.target = now - started > delay ? clamp(target.current) * full : 0;
      if (reduced) { vol.x = vol.target; vol.v = 0; } else vol.step(dt);
      if (vol.x < 0) vol.x = 0;
      const acc = (vol.v - prevV) / Math.max(dt, 1e-3);
      prevV = vol.v;
      if (!reduced) { tx.v -= acc * dt * 3e-4; tz.v -= acc * dt * 1.5e-4; }
      tx.step(dt); tz.step(dt);
      tx.x = clamp(tx.x, -0.085, 0.085); tz.x = clamp(tz.x, -0.085, 0.085);
      const level = levelOf(baked, vol.x);
      wetY = Math.max(wetY, level);
      time += dt;
      const moving = Math.abs(vol.x - vol.target) > 0.3 || Math.abs(vol.v) > 0.5 || Math.abs(tx.x) + Math.abs(tz.x) > 4e-4 || Math.abs(tx.v) + Math.abs(tz.v) > 4e-3 || now - started <= delay;
      const scene = { baked, drink, level, tilt: [tx.x, tz.x], time, wetY, fill: 0.7 };
      if (moving) { r.draw(scene, 1, 0.75); quiet = 0; still = false; }
      else if (!still) { quiet += dt * 1000; if (quiet > 160) { r.draw(scene, 2, 1); still = true; } else r.draw(scene, 1, 1); }
      if (!still || drink.fizz) raf = requestAnimationFrame(frame);
    };
    r.ready.then(good => {
      if (dead || !good) return;
      setOk(true);
      onReady?.();
      raf = requestAnimationFrame(frame);
    });
    return () => { dead = true; cancelAnimationFrame(raf); r.dispose(); };
  }, [kind, width, height, bg]);

  return <canvas ref={cv} className="wineglass" style={{ aspectRatio: `${width} / ${height}`, opacity: ok ? 1 : 0, transition: 'opacity 500ms ease-out' }} aria-hidden="true" />;
}
