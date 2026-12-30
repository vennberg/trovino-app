// Rubber Dock adaptado para a barra do Trovino (cores e ícones do app).
// A pílula rosa tem duas bordas com molas separadas: a borda que lidera é firme e a
// que fica para trás é preguiçosa, então ao trocar de aba ela estica como borracha.
// Dá para arrastar o dedo pela barra (com resistência elástica nas pontas). Tocar na
// aba que já está ativa transforma a barra num cartão de atalhos.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { I } from '../ui/icons.jsx';
import { buzz, sfx } from '../ui/kit.jsx';

const REDUCE = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SP = {
  lead: [640, 38], trail: [150, 16],             // troca de aba: a borda de trás atrasa e estica
  dragLead: [1100, 56], dragTrail: [320, 26],    // seguindo o dedo
  openH: [230, 21], close: [420, 30], pop: [520, 16]
};
const S = (x, k = 400, c = 30) => ({ x, v: 0, t: x, k, c });
const tune = (s, [k, c]) => { s.k = k; s.c = REDUCE ? 2 * Math.sqrt(k) : c; };
const step = (s, dt) => { const a = -s.k * (s.x - s.t) - s.c * s.v; s.v += a * dt; s.x += s.v * dt; };
const still = s => Math.abs(s.x - s.t) < 0.05 && Math.abs(s.v) < 0.05;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rubber = (x, min, max, d = 30) =>
  x < min ? min - (1 - 1 / ((min - x) * 0.55 / d + 1)) * d :
  x > max ? max + (1 - 1 / ((x - max) * 0.55 / d + 1)) * d : x;

const BTN = 52, ROW = 70, PANEL = 214;

export default function RubberDock({ tabs, active, onSelect, onScan, badge, shortcuts, onShortcut }) {
  const dockRef = useRef(null), rowRef = useRef(null), indRef = useRef(null), topRef = useRef(null), scanBgRef = useRef(null);
  const btnRefs = useRef([]), popRefs = useRef([]);
  const [open, setOpen] = useState(false);
  const st = useRef(null);
  if (!st.current) {
    st.current = {
      L: S(0), R: S(BTN), H: S(ROW, ...SP.close), nudge: S(0, 300, 18), pops: tabs.map(() => S(1, ...SP.pop)),
      cx: [], W: 0, raf: 0, ready: false, last: 0, drag: null, suppress: false
    };
  }
  const idx = Math.max(0, tabs.findIndex(t => t.id === active));

  const render = () => {
    const s = st.current, row = rowRef.current, dock = dockRef.current;
    if (!row || !dock) return;
    const h = Math.max(s.H.x, ROW);
    const op = clamp((h - ROW) / PANEL, 0, 1);
    dock.style.height = h + 'px';
    dock.style.transform = `translate3d(${s.nudge.x}px,0,0)`;   // sempre 3D: ver .rdock em pastel.css
    dock.style.borderRadius = Math.min(h / 2, 35 - 7 * op) + 'px';
    let l = s.L.x, r = s.R.x; if (r < l) [l, r] = [r, l];
    const iw = Math.max(r - l, 24);
    const ih = BTN * clamp(1 / Math.sqrt(iw / BTN), 0.66, 1.1);   // preserva a área: esticou, afina
    const top = (ROW - ih) / 2;
    const ind = indRef.current;
    ind.style.width = iw + 'px'; ind.style.height = ih + 'px'; ind.style.borderRadius = ih / 2 + 'px';
    ind.style.transform = `translate3d(${l}px,${top}px,0)`;
    topRef.current.style.clipPath = `inset(${top}px ${s.W - l - iw}px ${ROW - top - ih}px ${l}px round ${ih / 2}px)`;
    s.pops.forEach((p, i) => {
      const t = `scale(${p.x})`;
      const b = btnRefs.current[i]?.firstChild, d = popRefs.current[i]?.firstChild;
      if (b) b.style.transform = t; if (d) d.style.transform = t;
    });
  };

  const kick = () => {
    const s = st.current;
    if (s.raf) return;
    s.last = performance.now();
    const loop = now => {
      const dt = Math.min((now - s.last) / 1000, 1 / 30); s.last = now;
      const all = [s.L, s.R, s.H, s.nudge, ...s.pops];
      for (let k = 0; k < 4; k++) all.forEach(x => step(x, dt / 4));
      render();
      if (all.every(still) && !s.drag) { all.forEach(x => { x.x = x.t; x.v = 0; }); render(); s.raf = 0; return; }
      s.raf = requestAnimationFrame(loop);
    };
    s.raf = requestAnimationFrame(loop);
  };

  const moveTo = (center, dir, drag = false) => {
    const s = st.current;
    const lead = drag ? SP.dragLead : SP.lead, trail = drag ? SP.dragTrail : SP.trail;
    if (dir === 0) { tune(s.L, [600, 44]); tune(s.R, [600, 44]); }
    else { const [l, r] = dir > 0 ? [trail, lead] : [lead, trail]; tune(s.L, l); tune(s.R, r); }
    s.L.t = center - BTN / 2; s.R.t = center + BTN / 2;
    kick();
  };

  // mede os centros dos botões (muda com a largura da tela)
  const measure = () => {
    const s = st.current, row = rowRef.current;
    if (!row) return;
    s.W = row.offsetWidth;
    s.cx = btnRefs.current.map(b => (b ? b.offsetLeft + b.offsetWidth / 2 : 0));
    const scanI = tabs.findIndex(t => t.scan);
    if (scanI > -1 && scanBgRef.current) scanBgRef.current.style.transform = `translate3d(${s.cx[scanI] - BTN / 2}px,${(ROW - BTN) / 2}px,0)`;
  };
  useLayoutEffect(() => {
    const s = st.current;
    measure();
    const c = s.cx[idx];
    s.L.x = s.L.t = c - BTN / 2; s.R.x = s.R.t = c + BTN / 2;
    render(); s.ready = true;
    const ro = new ResizeObserver(() => { measure(); const c2 = s.cx[s.cur ?? idx]; s.L.x = s.L.t = c2 - BTN / 2; s.R.x = s.R.t = c2 + BTN / 2; render(); });
    ro.observe(rowRef.current);
    return () => { document.documentElement.classList.remove('rdock-open'); ro.disconnect(); cancelAnimationFrame(s.raf); s.raf = 0; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // a aba mudou (por toque, arrasto ou por outra tela): a pílula viaja esticando
  useEffect(() => {
    const s = st.current;
    if (s.cur === undefined) { s.cur = idx; return; }
    if (s.cur === idx) return;
    const center = (s.L.t + s.R.t) / 2;
    const dir = s.dirHint ?? Math.sign(s.cx[idx] - center);
    s.dirHint = undefined;
    s.cur = idx;
    moveTo(s.cx[idx], dir);
    s.pops[idx].v -= 3.2; kick();
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  // abre/fecha o cartão
  useEffect(() => {
    const s = st.current;
    if (!s.ready) return;
    if (!s.openInit) { s.openInit = true; return; }
    if (open) { s.H.t = ROW + PANEL; tune(s.H, SP.openH); }
    else { s.H.t = ROW; tune(s.H, SP.close); }
    s.pops[idx].v -= 2.4;
    kick();
    document.documentElement.classList.toggle('rdock-open', open);
    if (!open) return;
    const away = e => { if (!dockRef.current?.contains(e.target)) setOpen(false); };
    const esc = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // arrastar pela barra
  const localX = e => {
    const row = rowRef.current, r = row.getBoundingClientRect();
    return (e.clientX - r.left) * (row.offsetWidth / r.width);   // corrige o zoom do iPhone dobrável
  };
  const views = tabs.map((t, i) => (t.scan ? -1 : i)).filter(i => i > -1);
  const nearest = (c, dir) => {
    const s = st.current;
    let best = views[0], bd = Infinity;
    views.forEach(i => { const d = Math.abs(s.cx[i] - (c + dir * 14)); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  const onDown = e => { st.current.drag = { id: e.pointerId, x0: e.clientX, last: localX(e), live: false, dir: 0 }; };
  const onMove = e => {
    const s = st.current, d = s.drag;
    if (!d || e.pointerId !== d.id) return;
    if (!d.live && Math.abs(e.clientX - d.x0) > 6) { d.live = true; rowRef.current.setPointerCapture(e.pointerId); rowRef.current.classList.add('dragging'); if (open) setOpen(false); }
    if (!d.live) return;
    const raw = localX(e), dx = raw - d.last; d.last = raw;
    if (Math.abs(dx) > 0.5) d.dir = Math.sign(dx);
    const lo = s.cx[views[0]], hi = s.cx[views[views.length - 1]];
    const c = rubber(raw, lo, hi);
    s.nudge.t = (c - clamp(c, lo, hi)) * 0.35;   // nas pontas a barra inteira cede um pouco
    moveTo(c, d.dir, true);
  };
  const onUp = e => {
    const s = st.current, d = s.drag;
    if (!d || e.pointerId !== d.id) return;
    s.drag = null;
    if (!d.live) return;
    s.nudge.t = 0;
    rowRef.current.classList.remove('dragging');
    s.suppress = true; setTimeout(() => { s.suppress = false; }, 0);
    const i = nearest((s.L.t + s.R.t) / 2, d.dir);
    if (i === idx) moveTo(s.cx[i], d.dir || 0);
    else { s.dirHint = d.dir || 0; sfx('swish'); buzz(8); onSelect(tabs[i].id); }
    kick();
  };

  const tap = (t, i, e) => {
    if (st.current.suppress) return;
    if (t.scan) { setOpen(false); return onScan(e); }
    if (i === idx) { sfx('tap'); buzz(6); setOpen(o => !o); return; }
    setOpen(false); sfx('swish'); buzz(8); onSelect(t.id);
  };

  return (
    <nav ref={dockRef} className={'pz-dock rdock' + (open ? ' open' : '')} aria-label="Seções">
      <div className="rdock-panel" aria-hidden={!open}>
        <div className="rdock-head rd-it" style={{ '--i': 0 }}><b>Atalhos</b><small>{tabs[idx].label}</small></div>
        <div className="rdock-grid">
          {shortcuts.map((sc, i) => (
            <button key={sc.id} className="rdock-tile rd-it" style={{ '--i': i + 1, '--c': sc.color }} tabIndex={open ? 0 : -1}
              onClick={e => { setOpen(false); onShortcut(sc, e); }}>
              <span className="rdock-ic"><sc.icon size={20} fill /></span>
              <b>{sc.label}</b>
              {sc.note ? <small>{sc.note}</small> : null}
            </button>
          ))}
        </div>
      </div>
      <div ref={rowRef} className="rdock-row" role="tablist" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <span ref={scanBgRef} className="rdock-scanbg" />
        <span ref={indRef} className="rdock-ind" />
        <div className="rdock-icons base">
          {tabs.map((t, i) => (
            <button key={t.id} ref={el => { btnRefs.current[i] = el; }} role={t.scan ? undefined : 'tab'} aria-selected={t.scan ? undefined : i === idx}
              aria-label={t.label} aria-expanded={i === idx && !t.scan ? open : undefined} className={t.scan ? 'scan' : ''} onClick={e => tap(t, i, e)}>
              <t.icon size={24} fill={t.scan} />
              {badge?.[t.id] && <i className="dot" />}
            </button>
          ))}
        </div>
        <div ref={topRef} className="rdock-icons top" aria-hidden="true">
          {tabs.map((t, i) => (
            <span key={t.id} ref={el => { popRefs.current[i] = el; }}><t.icon size={24} fill /></span>
          ))}
        </div>
      </div>
    </nav>
  );
}
