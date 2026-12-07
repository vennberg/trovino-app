import { Fragment, useEffect, useRef, useState } from 'react'
import presets from './presets'
import './QuoteDeck.css'

const f = (n, d = 3) => Math.round(n * 10 ** d) / 10 ** d
const wrap = (v, m) => ((((v + m / 2) % m) + m) % m) - m / 2

/* `*phrase*` in a quote is highlighted in the card's mark colour. */
function Quote({ text }) {
  const parts = String(text).split(/\*([^*]+)\*/g)
  return parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : <Fragment key={i}>{p}</Fragment>))
}

/**
 * Where a card sits at signed distance `k` (cards) from the focus. Fractional
 * while dragging, so every channel is continuous: the first step out is the
 * big one (tilt, shrink, dim), each step after only shrinks a little more.
 */
function place(k, p) {
  const a = Math.abs(k)
  const s = Math.sign(k)
  const near = Math.min(1, a)
  const scale = a <= 1 ? 1 - (1 - p.sideScale) * a : p.sideScale * p.falloff ** (a - 1)
  const opacity = a <= 1 ? 1 - (1 - p.sideOpacity) * a : Math.max(p.farOpacity, p.sideOpacity - (p.sideOpacity - p.farOpacity) * (a - 1))
  return {
    x: k * p.step,
    y: Math.min(a, 2) * p.drop,
    rotate: s * near * p.tilt,
    scale,
    opacity,
    z: 100 - Math.round(a * 10),
  }
}

export default function QuoteDeck({
  items = [],
  preset = 'paper',
  theme,
  eyebrow = '',
  title = '',
  label = 'Comentários',

  /* --- deck. Lengths are fractions of the card's width. ------------------ */
  /* Card width as a fraction of the component's width. */
  cardWidth = 0.36,
  /* Card height over width. */
  cardRatio = 0.85,
  step = 0.83,
  drop = 0.039,
  /* Degrees the neighbours lean. */
  tilt = 7,
  sideScale = 0.86,
  /* Each further card is this much smaller again. */
  falloff = 0.94,
  sideOpacity = 0.7,
  farOpacity = 0.385,

  /* --- motion ------------------------------------------------------------ */
  /* Seconds per card; 0 is off. */
  autoplay = 5,
  pauseOnHover = true,
  /* Seconds for a card change. */
  duration = 0.55,
  /* Wheel steps through cards; captures page scroll while over the deck. */
  wheel = true,
  keyboard = true,
  startIndex = 0,
  onChange,

  className = '',
  style,
  ...rest
}) {
  const colours = { ...(presets[preset] || presets.paper), ...theme }
  const n = items.length
  /* Enough copies to fill three places either side; the loop's seam stays
     out of sight. One or two comments are shown as they are, no copies. */
  const slots = n ? (n < 3 ? n : n * Math.ceil(7 / n)) : 0
  const [index, setIndex] = useState(startIndex)
  const active = n ? ((index % n) + n) % n : 0

  const rootRef = useRef(null)
  const cardRefs = useRef([])
  const lastK = useRef([])
  const drag = useRef(null)
  const props = useRef(null)
  props.current = { step, drop, tilt, sideScale, falloff, sideOpacity, farOpacity, slots, cardWidth, cardRatio }

  /* Lay every slot out for a (possibly fractional) focus. A slot that jumps
     across the loop is moved with transitions off, so it never sweeps
     through the deck. */
  const layout = (focus, live = false) => {
    const p = props.current
    for (let s = 0; s < p.slots; s++) {
      const el = cardRefs.current[s]
      if (!el) continue
      const k = p.slots < 3 ? s - (((focus % p.slots) + p.slots) % p.slots) : wrap(s - focus, p.slots)
      const jumped = lastK.current[s] !== undefined && Math.abs(k - lastK.current[s]) > 1.5
      lastK.current[s] = k
      const q = place(k, p)
      if (live || jumped) el.style.transition = 'none'
      el.style.transform = `translate(-50%, -50%) translate(${f(q.x * 100, 3)}%, ${f((q.y / p.cardRatio) * 100, 3)}%) rotate(${f(q.rotate, 3)}deg) scale(${f(q.scale, 4)})`
      el.style.opacity = f(q.opacity, 3)
      el.style.zIndex = q.z
      el.style.visibility = Math.abs(k) > 3.2 ? 'hidden' : 'visible'
      el.setAttribute('aria-hidden', Math.round(k) === 0 ? 'false' : 'true')
      if (jumped && !live) {
        void el.offsetWidth
        el.style.transition = ''
      }
    }
  }

  useEffect(() => {
    layout(index)
    onChange?.(active)
  }, [index, slots, step, drop, tilt, sideScale, falloff, sideOpacity, farOpacity]) // eslint-disable-line react-hooks/exhaustive-deps

  /* Autoplay, held while hovered, dragged, or under reduced motion. */
  const [hover, setHover] = useState(false)
  useEffect(() => {
    if (!autoplay || n < 2) return undefined
    if (pauseOnHover && hover) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const t = setTimeout(() => setIndex((i) => i + 1), autoplay * 1000)
    return () => clearTimeout(t)
  }, [autoplay, pauseOnHover, hover, index, n])

  /* --- drag and wheel ------------------------------------------------------ */
  const indexRef = useRef(index)
  indexRef.current = index
  const wheelRef = useRef(wheel)
  wheelRef.current = wheel
  useEffect(() => {
    const root = rootRef.current?.querySelector('.qd__stage')
    if (!root) return undefined
    const onDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      if (e.target.closest('button, a')) return
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, from: null }
    }
    const onMove = (e) => {
      const d = drag.current
      if (!d || e.pointerId !== d.id) return
      const dx = e.clientX - d.x
      if (!d.moved) {
        if (Math.abs(dx) < 6) return
        d.moved = true
        root.setPointerCapture?.(e.pointerId)
        root.classList.add('is-dragging')
        d.from = indexRef.current
      }
      const cardPx = root.clientWidth * props.current.cardWidth * props.current.step
      d.offset = -dx / cardPx
      d.vx = dx
      layout(d.from + d.offset, true)
    }
    const onUp = (e) => {
      const d = drag.current
      if (!d || e.pointerId !== d.id) return
      drag.current = null
      root.classList.remove('is-dragging')
      if (!d.moved) return
      for (const el of cardRefs.current) if (el) el.style.transition = ''
      const shift = Math.abs(d.offset) < 0.18 ? 0 : Math.sign(d.offset) * Math.max(1, Math.round(Math.abs(d.offset)))
      if (shift) setIndex(d.from + shift)
      else layout(d.from)
    }
    let lock = 0
    const onWheel = (e) => {
      if (!wheelRef.current) return
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (Math.abs(d) < 4) return
      e.preventDefault()
      const now = performance.now()
      if (now < lock) return
      lock = now + 450
      setIndex((i) => i + Math.sign(d))
    }
    root.addEventListener('pointerdown', onDown)
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerup', onUp)
    root.addEventListener('pointercancel', onUp)
    root.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      root.removeEventListener('pointerdown', onDown)
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerup', onUp)
      root.removeEventListener('pointercancel', onUp)
      root.removeEventListener('wheel', onWheel)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const onKey = (e) => {
    if (!keyboard) return
    if (e.key === 'ArrowRight') setIndex((i) => i + 1)
    else if (e.key === 'ArrowLeft') setIndex((i) => i - 1)
    else return
    e.preventDefault()
  }

  /* Jump to item `i` the short way round. */
  const goTo = (i) => setIndex((cur) => cur + wrap(i - (((cur % n) + n) % n), n))

  const vars = {
    '--qd-card': `${cardWidth * 100}cqw`,
    '--qd-ratio': cardRatio,
    '--qd-duration': `${duration}s`,
    '--qd-bg': colours.background,
    '--qd-text': colours.text,
    '--qd-muted': colours.muted,
    '--qd-control': colours.control,
    '--qd-control-icon': colours.controlIcon,
    ...style,
  }

  return (
    <section
      ref={rootRef}
      className={`qd ${className}`.trim()}
      style={vars}
      aria-roledescription="carrossel"
      aria-label={label}
      tabIndex={keyboard ? 0 : undefined}
      onKeyDown={onKey}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      {...rest}
    >
      <header className="qd__head">
        <div>
          {eyebrow && <p className="qd__eyebrow">{eyebrow}</p>}
          {title && <h2 className="qd__title">{title}</h2>}
        </div>
        {n > 1 && (
          <div className="qd__arrows">
            <button type="button" aria-label="Anterior" onClick={() => setIndex((i) => i - 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6m5-6-6 6 6 6" /></svg>
            </button>
            <button type="button" aria-label="Próximo" onClick={() => setIndex((i) => i + 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-6 6 6-6 6" /></svg>
            </button>
          </div>
        )}
      </header>

      <div className="qd__stage">
        {Array.from({ length: slots }, (_, s) => {
          const it = items[s % n]
          const pal = it.colors || colours.palette[(s % n) % colours.palette.length]
          return (
            <article
              key={s}
              ref={(el) => (cardRefs.current[s] = el)}
              className="qd__card"
              aria-label={`Comentário ${(s % n) + 1} de ${n}${it.name ? `, ${it.name}` : ''}`}
              style={{ '--qd-card-bg': pal.bg, '--qd-card-text': pal.text, '--qd-mark': pal.mark }}
            >
              <div className="qd__top">
                <span className="qd__company">{it.company}</span>
                {it.rating > 0 && (
                  <span className="qd__stars" role="img" aria-label={`${it.rating} de 5 estrelas`}>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <span key={v} aria-hidden="true" style={{ opacity: v <= it.rating ? 1 : 0.25 }}>★</span>
                    ))}
                  </span>
                )}
              </div>
              <blockquote className="qd__quote">
                “<Quote text={it.quote} />”
              </blockquote>
              <div className="qd__person">
                <span className="qd__avatar">
                  {it.avatar ? <img src={it.avatar} alt="" draggable={false} loading="lazy" /> : (it.name || '?').split(' ').map((w) => w[0]).join('').slice(0, 2)}
                </span>
                <span>
                  <span className="qd__name">{it.name}</span>
                  {it.role && <span className="qd__role">{it.role}</span>}
                </span>
                {it.action}
              </div>
            </article>
          )
        })}
      </div>

      {n > 1 && (
        <footer className="qd__foot">
          <span className="qd__count">
            {String(active + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
          </span>
          <span className="qd__dots">
            {items.slice(0, 12).map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Ir para o comentário ${i + 1}`}
                aria-current={i === active}
                className={i === active ? 'is-active' : ''}
                onClick={() => goTo(i)}
              />
            ))}
          </span>
        </footer>
      )}
    </section>
  )
}
