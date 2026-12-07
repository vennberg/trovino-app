import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { springEasing } from '../../lib/shape'
import presets from './presets'
import './SlideToConfirm.css'

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)

const glyphs = {
  arrow: 'M4.5 12h14M12.5 6l6 6-6 6',
  chevron: 'M9.5 5.5 16 12l-6.5 6.5',
  chevrons: 'M6 6l6 6-6 6M12.5 6l6 6-6 6',
  lock: 'M7.5 11V8.2a4.5 4.5 0 0 1 9 0V11M5.5 11h13v9h-13zM12 14.6v2.2',
  trash: 'M4.5 7h15M9.5 7V4.8h5V7M6.8 7l.9 12.2h8.6L17.2 7M10.2 10.5v5.5M13.8 10.5v5.5',
  send: 'M4.5 11.6 19.5 4.5l-4.6 15-3.6-6.2zM11.3 13.3l3.3-3.3',
}

/**
 * Drag the knob along the track to confirm. The fill (and the light it
 * throws under the track) follows the knob; the label shimmers toward the
 * end and turns to the fill's ink where the fill passes over it. Let go short
 * of the threshold and the knob springs home, bouncing off the start; past it
 * — or with a flick — it locks in at the end. If `onConfirm` returns a
 * promise the knob spins until it settles, then the track morphs into a
 * small done pill with a check drawn in (or shakes and drains on a reject).
 */
export default function SlideToConfirm({
  label = 'Slide to confirm',
  busyLabel = 'Processing',
  doneLabel = 'Done',
  errorLabel = 'Try again',
  /* arrow | chevron | chevrons | lock | trash | send | none | a node */
  icon = 'arrow',
  preset = 'aurora',
  theme,

  /* --- geometry, fractions of the component's width -------------------------- */
  height = 0.16,
  /* Space between the knob and the track's edge. */
  pad = 0.012,
  /* Width of the done pill (0 = a circle with just the check). */
  doneWidth = 0.42,

  /* --- feel ------------------------------------------------------------------- */
  /* How far (0–1) the knob must go before letting go confirms. */
  threshold = 0.8,
  /* A flick faster than this (tracks per second) confirms from further back. */
  flick = 2.4,
  /* The spring that sends the knob home, and how much it keeps when it hits the
     start (0 = dead stop, 1 = no loss). */
  stiffness = 320,
  damping = 0.5,
  bounce = 0.36,
  /* Squash and stretch with speed (0 = rigid). */
  stretch = 1,
  shimmer = true,
  chevrons = true,
  /* Seconds the done morph takes, and its overshoot. */
  morph = 0.72,
  morphBounce = 0.22,
  /* Seconds after done before it slides back to the start (0 = stays done). */
  resetAfter = 0,
  /* Seconds between idle hint nudges (0 = only the one on first sight). */
  nudge = 0,
  intro = true,
  disabled = false,
  haptics = true,

  onConfirm,
  onProgress,
  onReset,

  className = '',
  style,
  ...rest
}) {
  const rootRef = useRef(null)
  const knobRef = useRef(null)
  const [phase, setPhase] = useState('idle') /* idle | busy | done | error */
  const [morphing, setMorphing] = useState(false)
  const [shown, setShown] = useState(!intro)

  const H = height * 100
  const ease = useMemo(() => springEasing(morphBounce), [morphBounce])
  const pop = useMemo(() => springEasing(0.5), [])

  /* Live props for the loop and handlers. */
  const P = useRef({})
  P.current = { threshold, flick, stiffness, damping, bounce, stretch, onConfirm, onProgress, onReset, resetAfter, morph, haptics, disabled }

  const sim = useRef(null)
  const timers = useRef(new Set())
  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.current.delete(t)
      fn()
    }, ms)
    timers.current.add(t)
    return t
  }

  /* --- the knob: one rAF that parks at rest ---------------------------------------- */

  useLayoutEffect(() => {
    const root = rootRef.current
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const s = {
      p: 0, v: 0, sx: 1, sv: 0,
      mode: 'rest' /* rest | home | commit | hold | drag */,
      drag: null, armed: false, raf: 0, last: 0, visible: true, alive: true, lastP: -1,
    }
    sim.current = s

    const write = () => {
      const p = clamp(s.p, 0, 1)
      root.style.setProperty('--p', p.toFixed(4))
      const sx = reduce ? 1 : s.sx
      root.style.setProperty('--sx', sx.toFixed(4))
      root.style.setProperty('--sy', (1 / Math.sqrt(sx)).toFixed(4))
      if (Math.abs(p - s.lastP) > 0.0005) {
        s.lastP = p
        P.current.onProgress?.(p)
      }
      const armed = s.mode !== 'home' && p >= P.current.threshold
      if (armed !== s.armed) {
        s.armed = armed
        if (armed) {
          root.dataset.armed = ''
          if (P.current.haptics && s.mode === 'drag') {
            try {
              navigator.vibrate?.(8)
            } catch {
              /* not allowed here */
            }
          }
        } else delete root.dataset.armed
      }
    }

    /* A knock against a wall squashes the knob along the way it was going. */
    const impact = (speed) => {
      s.sv -= Math.min(5, Math.abs(speed)) * 2.4 * P.current.stretch
    }

    const tick = (now) => {
      s.raf = 0
      const dt = Math.min(1 / 30, s.last ? (now - s.last) / 1000 : 1 / 60)
      s.last = now
      const p = P.current

      if (s.mode === 'home' || s.mode === 'commit') {
        /* Commit aims past the end, so the knob arrives with speed and knocks
           against it instead of creeping in. */
        const target = s.mode === 'commit' ? 1.12 : 0
        const k = s.mode === 'commit' ? p.stiffness * 1.35 : p.stiffness
        const c = 2 * Math.sqrt(k) * (s.mode === 'commit' ? 0.9 : p.damping)
        s.v += (k * (target - s.p) - c * s.v) * dt
        s.p += s.v * dt
        if (s.p < 0) {
          s.p = 0
          if (s.v < 0) {
            impact(s.v)
            s.v = Math.abs(s.v) < 0.12 ? 0 : -s.v * p.bounce
          }
        }
        if (s.p >= 1) {
          s.p = 1
          if (s.v > 0) impact(s.v)
          s.v = 0
          if (s.mode === 'commit') arrive()
        }
      }

      /* A finger that stops moving stops the knob: speed fades out. */
      if (s.mode === 'drag' && s.drag) {
        const last = s.drag.samples[s.drag.samples.length - 1]
        if (now - last.t > 45) s.v *= Math.exp(-dt * 18)
        if (Math.abs(s.v) < 0.004) s.v = 0
      }

      /* Stretch follows speed; a spring brings it back. */
      const sxT = 1 + Math.min(0.3, Math.abs(s.v) * 0.055 * p.stretch)
      s.sv += (520 * (sxT - s.sx) - 2 * Math.sqrt(520) * 0.42 * s.sv) * dt
      s.sx = clamp(s.sx + s.sv * dt, 0.7, 1.4)

      const settled =
        Math.abs(s.sx - 1) < 0.001 && Math.abs(s.sv) < 0.01 &&
        (s.mode === 'hold' || s.mode === 'rest' ||
          (s.mode === 'drag' && s.v === 0) ||
          (s.mode === 'home' && s.p < 0.0005 && Math.abs(s.v) < 0.003))
      if (settled && s.mode === 'home') {
        s.p = 0
        s.v = 0
        s.mode = 'rest'
      }
      if (settled) {
        s.sx = 1
        s.sv = 0
      }
      write()
      if (!settled && s.visible) s.raf = requestAnimationFrame(tick)
      else s.last = 0
    }

    s.wake = () => {
      if (!s.raf && s.visible) s.raf = requestAnimationFrame(tick)
    }
    s.write = write

    const arrive = () => {
      s.mode = 'hold'
      delete root.dataset.drag
      confirmRef.current?.()
    }

    write()
    const io = new IntersectionObserver(([e]) => {
      s.visible = e.isIntersecting
      if (s.visible) s.wake()
    })
    io.observe(root)
    return () => {
      s.alive = false
      io.disconnect()
      cancelAnimationFrame(s.raf)
    }
  }, [])

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      timers.current.clear()
    },
    [],
  )

  /* --- confirm / done / reset -------------------------------------------------------- */

  const finish = () => {
    setPhase('done')
    setMorphing(true)
    later(() => setMorphing(false), P.current.morph * 1000 + 60)
    const r = P.current.resetAfter
    if (r > 0) later(reset, r * 1000)
  }

  const fail = () => {
    const s = sim.current
    setPhase('error')
    if (s) {
      s.mode = 'home'
      s.v = -0.4
      s.wake()
    }
    later(() => setPhase((ph) => (ph === 'error' ? 'idle' : ph)), 1800)
  }

  const confirmRef = useRef(null)
  confirmRef.current = () => {
    let r
    try {
      r = P.current.onConfirm?.()
    } catch (err) {
      r = Promise.reject(err)
    }
    if (r && typeof r.then === 'function') {
      setPhase('busy')
      r.then(
        () => sim.current?.alive && finish(),
        () => sim.current?.alive && fail(),
      )
    } else finish()
  }

  function reset() {
    const s = sim.current
    if (!s) return
    s.p = 0
    s.v = 0
    s.sx = 1
    s.sv = 0
    s.mode = 'rest'
    s.write()
    setMorphing(true)
    setPhase('idle')
    later(() => setMorphing(false), P.current.morph * 1000 + 60)
    P.current.onReset?.()
  }

  /* --- nudges: a little hop that teaches the gesture --------------------------------- */

  const hop = () => {
    const s = sim.current
    if (!s || s.mode !== 'rest' || P.current.disabled) return
    s.mode = 'home'
    s.v = 0.21 * Math.sqrt(P.current.stiffness)
    s.wake()
  }

  useEffect(() => {
    const el = rootRef.current
    let t = 0
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        setShown(true)
        if (intro) t = setTimeout(hop, 900)
      },
      { threshold: 0.4 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!nudge || phase !== 'idle') return
    const h = setInterval(() => {
      const el = rootRef.current
      if (!sim.current?.visible || el?.matches(':hover') || el?.contains(document.activeElement)) return
      hop()
    }, nudge * 1000)
    return () => clearInterval(h)
  }, [nudge, phase])

  /* --- pointer ----------------------------------------------------------------------- */

  const travelPx = () => {
    const w = rootRef.current.getBoundingClientRect().width
    return Math.max(1, w * (1 - H / 100))
  }

  const onDown = (e) => {
    const s = sim.current
    if (!s || disabled || phase === 'busy' || phase === 'done' || morphing) return
    if (e.button !== undefined && e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    s.drag = { id: e.pointerId, x0: e.clientX, p0: clamp(s.p, 0, 1), travel: travelPx(), samples: [{ t: performance.now(), p: s.p }] }
    s.mode = 'drag'
    s.v = 0
    rootRef.current.dataset.drag = ''
    if (phase === 'error') setPhase('idle')
    knobRef.current?.focus({ preventScroll: true })
    s.wake()
  }

  const onMove = (e) => {
    const s = sim.current
    const d = s?.drag
    if (!d || d.id !== e.pointerId) return
    const raw = d.p0 + (e.clientX - d.x0) / d.travel
    const now = performance.now()
    const p = clamp(raw, 0, 1)
    d.samples.push({ t: now, p })
    while (d.samples.length > 2 && now - d.samples[0].t > 90) d.samples.shift()
    const a = d.samples[0]
    const dtS = (now - a.t) / 1000
    s.v = dtS > 0.004 ? (p - a.p) / dtS : s.v
    s.p = p
    /* Pushed all the way: that is a confirm, no need to let go. */
    if (raw >= 1) {
      s.drag = null
      s.mode = 'commit'
      s.v = Math.max(s.v, 0.5)
    }
    s.wake()
  }

  const onUp = (e) => {
    const s = sim.current
    const d = s?.drag
    if (!d || d.id !== e.pointerId) return
    s.drag = null
    delete rootRef.current.dataset.drag
    const fresh = performance.now() - d.samples[d.samples.length - 1].t < 60
    const v = fresh ? s.v : 0
    const p = P.current
    if (e.type === 'pointerup' && (s.p >= p.threshold || (v > p.flick && s.p > 0.22))) {
      s.mode = 'commit'
      s.v = Math.max(v, 0)
    } else {
      s.mode = 'home'
      s.v = Math.min(v, 0)
    }
    s.wake()
  }

  /* A tap on the empty track hops the knob, to show which way it goes. */
  const onTrackDown = (e) => {
    if (e.target.closest('.sl-knob')) return
    if (phase === 'idle') hop()
  }

  const onKeyDown = (e) => {
    const s = sim.current
    if (!s || disabled) return
    const k = e.key
    if (phase === 'done') {
      if ((k === 'Enter' || k === ' ' || k === 'Escape') && P.current.resetAfter <= 0) {
        e.preventDefault()
        reset()
      }
      return
    }
    if (phase === 'busy' || morphing) return
    if (k === 'Enter' || k === ' ' || k === 'End' || k === 'ArrowRight') {
      e.preventDefault()
      s.mode = 'commit'
      s.v = 0.6
      s.wake()
    } else if (k === 'ArrowLeft' || k === 'Home' || k === 'Escape') {
      if (s.p > 0) {
        e.preventDefault()
        s.mode = 'home'
        s.wake()
      }
    }
  }

  /* --- styling --------------------------------------------------------------------------- */

  const skin = { ...(presets[preset] || presets.aurora), ...theme }
  const vars = {
    '--sl-track': skin.track,
    '--sl-line': skin.line,
    '--sl-label': skin.label,
    '--sl-shine': skin.shine,
    '--sl-fill': skin.fill,
    '--sl-glow': skin.glow,
    '--sl-glow-k': skin.glowStrength,
    '--sl-knob': skin.knob,
    '--sl-knob-ink': skin.knobInk,
    '--sl-on-fill': skin.onFill,
    '--sl-socket': skin.socket,
    '--sl-error': skin.error,

    '--sl-h': `${H}cqw`,
    '--sl-pad': `${pad * 100}cqw`,
    '--sl-done-w': `${doneWidth > 0 ? Math.max(H * 1.6, doneWidth * 100) : H}cqw`,
    '--sl-morph': `${morph}s`,
    '--sl-spring': ease,
    '--sl-pop': pop,
    ...style,
  }

  const glyph = typeof icon === 'string' ? glyphs[icon] : null
  const status = phase === 'busy' ? busyLabel : phase === 'error' ? errorLabel : ''
  const announce = phase === 'busy' ? busyLabel : phase === 'done' ? doneLabel : phase === 'error' ? errorLabel : ''

  const text = (
    <>
      <span className="sl-text">{label}</span>
      {chevrons && (
        <span className="sl-chev" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <svg key={i} viewBox="0 0 10 16" style={{ '--i': i }}>
              <path d="M2.5 2.5 8 8l-5.5 5.5" />
            </svg>
          ))}
        </span>
      )}
    </>
  )

  return (
    <div
      ref={rootRef}
      className={
        `sl is-${phase}` +
        (morphing ? ' is-morph' : '') +
        (shown ? ' is-in' : '') +
        (shimmer ? ' has-shimmer' : '') +
        (doneWidth > 0 ? '' : ' is-round') +
        (disabled ? ' is-disabled' : '') +
        (className ? ` ${className}` : '')
      }
      style={vars}
      {...rest}
    >
      <div className="sl-track" onPointerDown={onTrackDown}>
        <i className="sl-glow" aria-hidden="true" />
        <i className="sl-well" aria-hidden="true" />
        <span className="sl-label" aria-hidden="true">
          {text}
        </span>
        <i className="sl-socket" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M6.5 12.5l3.8 3.8 7.4-8" />
          </svg>
        </i>
        <span className="sl-fill" aria-hidden="true">
          <i className="sl-sheen" />
        </span>
        <span className="sl-label sl-label--on" aria-hidden="true">
          {text}
        </span>
        <span className="sl-status" aria-hidden="true">
          {status}
          {phase === 'busy' && (
            <span className="sl-dots">
              <i />
              <i />
              <i />
            </span>
          )}
        </span>
        <span className="sl-done" aria-hidden="true">
          {doneLabel}
        </span>

        <button
          ref={knobRef}
          type="button"
          className="sl-knob"
          role="slider"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={phase === 'idle' || phase === 'error' ? 0 : 100}
          aria-valuetext={phase === 'done' ? doneLabel : phase === 'busy' ? busyLabel : label}
          aria-disabled={disabled || undefined}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onLostPointerCapture={onUp}
          onKeyDown={onKeyDown}
        >
          <span className="sl-knob-face">
            {glyph ? (
              <svg className="sl-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d={glyph} />
              </svg>
            ) : icon && icon !== 'none' ? (
              <span className="sl-icon">{icon}</span>
            ) : null}
            <svg className="sl-spin" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" />
            </svg>
            <svg className="sl-check" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6.5 12.5l3.8 3.8 7.4-8" pathLength="1" />
            </svg>
          </span>
          <i className="sl-pulse" aria-hidden="true" />
        </button>
      </div>
      <span className="sl-sr" aria-live="polite">
        {announce}
      </span>
    </div>
  )
}
