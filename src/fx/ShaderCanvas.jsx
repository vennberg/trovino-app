import { useEffect, useRef } from 'react';
import { VERTEX } from './shaders.js';

/* Canvas WebGL2 de tela cheia para os shaders Scrolltide. Pausa fora da tela,
   respeita "reduzir movimento" e limita a resolução (maxDpr) para poupar bateria no celular. */
export default function ShaderCanvas({ shader, speed = 1, maxDpr = 1, className, style }) {
  const res = shader.res || 1;
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) return;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(s));
        gl.deleteShader(s);
        return null;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, shader.fragment);
    if (!vs || !fs) return;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return;
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const u = name => gl.getUniformLocation(program, name);
    const uRes = u('u_resolution'), uTime = u('u_time'), uProg = u('u_progress'), uPeriod = u('u_period'), uSeed = u('u_seed');
    const PERIOD = shader.period;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0, start = performance.now(), visible = true, disposed = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * res;
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    };
    const draw = progress => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, progress * PERIOD);
      gl.uniform1f(uProg, progress);
      gl.uniform1f(uPeriod, PERIOD);
      gl.uniform1f(uSeed, shader.seed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const frame = now => {
      if (disposed) return;
      resize();
      const elapsed = ((now - start) / 1000) * speed;
      draw((elapsed % PERIOD) / PERIOD);
      raf = requestAnimationFrame(frame);
    };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const play = () => { if (!raf && !disposed) raf = requestAnimationFrame(frame); };
    const update = () => {
      if (motion.matches) { stop(); resize(); draw(0.2); }
      else if (!visible || document.hidden) stop();
      else play();
    };
    const ro = new ResizeObserver(() => { resize(); if (!raf) draw(0.2); });
    ro.observe(canvas);
    const io = new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); update(); }, { threshold: 0 });
    io.observe(canvas);
    motion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    update();
    return () => {
      disposed = true;
      stop();
      ro.disconnect();
      io.disconnect();
      motion.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
      gl.deleteProgram(program);
      gl.deleteVertexArray(vao);
    };
  }, [shader, speed, maxDpr]);

  return <canvas ref={ref} className={className} style={{ display: 'block', width: '100%', height: '100%', ...style }} aria-hidden="true" />;
}
