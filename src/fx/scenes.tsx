import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Toggle } from './controls'

/* ------------------------------------------------------------------ Liquid distortion */
export function LiquidDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <filter id="liquid" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="3" result="n">
            <animate attributeName="baseFrequency" dur="5s" values="0.012 0.02;0.024 0.034;0.012 0.02" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        {/* stronger version used by the silk curtain */}
        <filter id="liquid-strong" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.016" numOctaves="2" seed="8" result="n">
            <animate attributeName="baseFrequency" dur="3s" values="0.008 0.016;0.018 0.03;0.008 0.016" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="40" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  )
}

/* ------------------------------------------------------------------ Silk page animation */
const silk = (L: number, R: number, w: number) =>
  `M ${L} 0 H ${R} C ${R + w} 20, ${R - w} 35, ${R} 50 S ${R + w} 85, ${R} 100 H ${L} C ${L + w} 85, ${L - w} 65, ${L} 50 S ${L + w} 15, ${L} 0 Z`

const BANDS = [
  { color: '#0f2a6b', delay: 0 },
  { color: '#b3121b', delay: 0.07 },
  { color: '#e6a800', delay: 0.14 },
  { color: '#0a0a0e', delay: 0.21 },
]

/** Four ribbons of silk sweep across the screen on every route change. */
export function SilkTransition({ routeKey }: { routeKey: string }) {
  const [show, setShow] = useState(false)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setShow(true)
    const t = setTimeout(() => setShow(false), 1350)
    return () => clearTimeout(t)
  }, [routeKey])

  return (
    <AnimatePresence>
      {show && (
        <div className="silk" aria-hidden>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ filter: 'url(#liquid-strong)' }}>
            {BANDS.map((b, i) => (
              <motion.path
                key={i}
                fill={b.color}
                stroke="#0a0a0e"
                strokeWidth={0.6}
                vectorEffect="non-scaling-stroke"
                initial={{ d: silk(-70, -30, 12) }}
                animate={{ d: [silk(-70, -30, 12), silk(-20, 70, -16), silk(40, 135, 14), silk(120, 175, -10)] }}
                transition={{ duration: 1.05, delay: b.delay, times: [0, 0.35, 0.7, 1], ease: 'easeInOut' }}
              />
            ))}
          </svg>
        </div>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ Glass shatter */
let shatterTrigger: ((cb: () => void) => void) | null = null
/** Shatter the screen, run `cb` (e.g. navigate) while it is covered, then let the shards fall away. */
export function shatter(cb: () => void) {
  if (shatterTrigger) shatterTrigger(cb)
  else cb()
}

function makeShards(cols: number, rows: number) {
  const pts: { x: number; y: number }[][] = []
  for (let r = 0; r <= rows; r++) {
    pts[r] = []
    for (let c = 0; c <= cols; c++) {
      const edgeX = c === 0 || c === cols
      const edgeY = r === 0 || r === rows
      pts[r][c] = {
        x: (c / cols) * 100 + (edgeX ? 0 : (Math.random() - 0.5) * (80 / cols)),
        y: (r / rows) * 100 + (edgeY ? 0 : (Math.random() - 0.5) * (80 / rows)),
      }
    }
  }
  const tris: { poly: string; cx: number; cy: number; d: [number, number][]; dy: number; rot: number; dur: number; delay: number }[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = pts[r][c], b = pts[r][c + 1], d = pts[r + 1][c], e = pts[r + 1][c + 1]
      for (const t of Math.random() > 0.5 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]]) {
        tris.push({
          poly: `polygon(${t.map((p) => `${p.x}% ${p.y}%`).join(',')})`,
          cx: (t[0].x + t[1].x + t[2].x) / 3,
          cy: (t[0].y + t[1].y + t[2].y) / 3,
          d: t.map((p) => [p.x, p.y]) as [number, number][],
          dy: 500 + Math.random() * 500,
          rot: (Math.random() - 0.5) * 90,
          dur: 0.8 + Math.random() * 0.35,
          delay: Math.random() * 0.12,
        })
      }
    }
  }
  return tris
}

export function ShatterHost() {
  const [run, setRun] = useState<null | { id: number; shards: ReturnType<typeof makeShards> }>(null)
  const [fall, setFall] = useState(false)

  useEffect(() => {
    shatterTrigger = (cb) => {
      const id = Date.now()
      setFall(false)
      setRun({ id, shards: makeShards(7, 5) })
      setTimeout(cb, 420) // swap the screen while it is hidden behind the glass
      setTimeout(() => setFall(true), 480)
      setTimeout(() => setRun(null), 1500)
    }
    return () => { shatterTrigger = null }
  }, [])

  if (!run) return null
  return createPortal(
    <div aria-hidden style={{ position: 'fixed', inset: 0, zIndex: 110, pointerEvents: 'none' }}>
      {run.shards.map((s, i) => (
        <motion.div
          key={`${run.id}-${i}`}
          className="shard"
          style={{ clipPath: s.poly, WebkitClipPath: s.poly, transformOrigin: `${s.cx}% ${s.cy}%` }}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={
            fall
              ? { opacity: 0, y: s.dy, x: (s.cx - 50) * 6, rotate: s.rot, scale: 0.9 }
              : { opacity: 1, scale: 1 }
          }
          transition={fall ? { duration: s.dur, ease: [0.5, 0, 0.9, 0.6], delay: s.delay } : { duration: 0.28, ease: 'easeOut' }}
        />
      ))}
      {/* the cracks */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {run.shards.map((s, i) => (
          <motion.polygon
            key={i}
            points={s.d.map((p) => p.join(',')).join(' ')}
            fill="none"
            stroke="#fff"
            strokeWidth={1.4}
            vectorEffect="non-scaling-stroke"
            initial={{ opacity: 0 }}
            animate={{ opacity: fall ? 0 : 0.9 }}
            transition={{ duration: fall ? 0.1 : 0.2, delay: fall ? 0 : 0.1 }}
          />
        ))}
      </svg>
    </div>,
    document.body,
  )
}

/* ------------------------------------------------------------------ Book flip */
export function BookFlip({ pages, title, subtitle }: { pages: ReactNode[]; title: string; subtitle: string }) {
  const leaves = useMemo(() => {
    const out: { front: ReactNode; back: ReactNode }[] = []
    for (let i = 0; i < pages.length; i += 2) out.push({ front: pages[i], back: pages[i + 1] ?? <p className="muted">— end —</p> })
    return out
  }, [pages])
  const n = leaves.length
  const [flippedRaw, setFlipped] = useState(0) // leaves turned onto the left side
  const flipped = Math.min(flippedRaw, n) // deleting entries can shrink the book

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setFlipped((f) => Math.min(n, f + 1))
      if (e.key === 'ArrowLeft') setFlipped((f) => Math.max(0, f - 1))
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [n])

  return (
    <div className="stack">
      <div className="book" role="group" aria-label="Expense book">
        <div className="page base" style={{ zIndex: 0 }}>
          {flipped === 0 && (
            <div className="page cover" style={{ position: 'absolute', inset: 0, border: 0, boxShadow: 'none', borderRadius: 'inherit' }}>
              <h2 style={{ color: '#fff' }}>{title}</h2>
              <p style={{ fontWeight: 700 }}>{subtitle}</p>
            </div>
          )}
        </div>
        <div className="page base-right" style={{ zIndex: 0 }}>
          <span className="display" style={{ fontSize: '1.4rem' }}>Fin.</span>
          <span className="muted">Nothing more to see here</span>
        </div>
        <div className="spine" />
        {leaves.map((lf, i) => {
          const isFlipped = i < flipped
          return (
            <motion.div
              key={i}
              className="leaf"
              initial={false}
              animate={{ rotateY: isFlipped ? -180 : 0 }}
              transition={{ duration: 0.95, ease: [0.45, 0.05, 0.25, 1] }}
              style={{ zIndex: isFlipped ? i + 1 : n - i + 1 }}
            >
              <div className="page front">{lf.front}</div>
              <div className="page back">{lf.back}</div>
            </motion.div>
          )
        })}
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn black sm" disabled={flipped === 0} onClick={() => setFlipped((f) => Math.max(0, f - 1))}>← Prev</button>
        <span className="badge mono">{Math.min(flipped + 1, n + 1)} / {n + 1}</span>
        <button className="btn sm" disabled={flipped >= n} onClick={() => setFlipped((f) => Math.min(n, f + 1))}>Next →</button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Letter portal */
export function LetterPortal({ text, className = '', delay = 0 }: { text: string; className?: string; delay?: number }) {
  return (
    <span style={{ position: 'relative', display: 'inline-block' }}>
      <motion.span
        aria-hidden
        key={`ring-${text}`}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.1, 1, 1, 0], opacity: [0, 1, 1, 1, 0] }}
        transition={{ duration: 1.4 + text.length * 0.04, delay, times: [0, 0.15, 0.25, 0.85, 1] }}
        style={{
          position: 'absolute', left: '50%', top: '-0.35em', width: '70%', height: '0.5em', marginLeft: '-35%',
          borderRadius: '50%', border: '3px solid #0a0a0e', pointerEvents: 'none',
          background: 'radial-gradient(ellipse, #0a0a0e 35%, #2a55c9 70%, #ffd23f 100%)', boxShadow: '0 0 18px #2a55c9',
        }}
      />
      <AnimatePresence mode="wait">
        <motion.span key={text} className={`portal-text ${className}`} aria-label={text}>
          {[...text].map((ch, i) => (
            <motion.span
              key={i}
              aria-hidden
              className="ltr"
              initial={{ y: -90, scale: 0.1, rotate: -140, opacity: 0, filter: 'blur(8px)' }}
              animate={{ y: 0, scale: 1, rotate: 0, opacity: 1, filter: 'blur(0px)' }}
              exit={{ y: -70, scale: 0, rotate: 120, opacity: 0, transition: { duration: 0.22, delay: i * 0.012 } }}
              transition={{ type: 'spring', stiffness: 260, damping: 15, delay: delay + 0.18 + i * 0.045 }}
            >
              {ch === ' ' ? '\u00a0' : ch}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/* ------------------------------------------------------------------ Exploded view */
export interface Layer { title: string; value: string; tint: 'red' | 'yellow' | 'blue' | 'green' | 'black' }

export function ExplodedView({ layers }: { layers: Layer[] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3>Exploded view</h3>
        <label className="row" style={{ gap: '.6rem', fontWeight: 700 }}>
          <span className="muted">{open ? 'Assembled?' : 'Pull apart'}</span>
          <Toggle on={open} onChange={setOpen} label="Explode the balance layers" />
        </label>
      </div>
      <div className="explode">
        <motion.div
          className="scene"
          initial={false}
          animate={{ rotateX: 58, rotateZ: open ? -42 : -32 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          style={{ height: 150 + layers.length * 12 }}
        >
          {layers.map((l, i) => (
            <motion.div
              key={l.title}
              className={`glass layer tint-${l.tint}`}
              initial={false}
              animate={{ z: open ? (layers.length - 1 - i) * 90 : (layers.length - 1 - i) * 6 }}
              transition={{ type: 'spring', stiffness: 150, damping: 15, delay: i * 0.05 }}
              style={{ height: 150 }}
            >
              <span className="tag">{l.title}</span>
              <span className="display" style={{ fontSize: '1.6rem' }}>{l.value}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>
      {/* the tilted layers are hard to read, so repeat them as a legend */}
      <div className="legend">
        {layers.map((l) => (
          <span key={l.title} className={`badge ${l.tint}`}>{l.title}: {l.value}</span>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Jelly scroll */
/** Page content wobbles like jelly: scroll velocity skews and stretches it, a spring wobbles it back. */
export function JellyScroll({ children }: { children: ReactNode }) {
  const { scrollY } = useScroll()
  const vel = useVelocity(scrollY)
  const smooth = useSpring(vel, { stiffness: 90, damping: 14, mass: 0.6 })
  const skewY = useTransform(smooth, [-3000, 0, 3000], [-4.5, 0, 4.5], { clamp: true })
  const scaleY = useTransform(smooth, [-3000, 0, 3000], [0.975, 1, 1.025], { clamp: true })
  return <motion.div style={{ skewY, scaleY, transformOrigin: '50% 30%' }}>{children}</motion.div>
}

/* ------------------------------------------------------------------ Page road */
export function PageRoad() {
  const { scrollYProgress } = useScroll()
  const top = useTransform(useSpring(scrollYProgress, { stiffness: 120, damping: 20 }), [0, 1], ['0%', '100%'])
  return (
    <div className="road" aria-hidden>
      <div className="lane" />
      <motion.div className="car" style={{ top }}>🚗</motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ Modal */
export function Modal({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [open, onClose])
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div
            className="glass modal"
            role="dialog"
            aria-modal="true"
            initial={{ scale: 0.8, y: 40, rotateX: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, rotateX: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
