import {
  AnimatePresence,
  motion,
  useAnimate,
  useMotionValue,
  useSpring,
  type HTMLMotionProps,
} from 'framer-motion'
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { burst } from './particles'

const SPRING = { type: 'spring', stiffness: 420, damping: 26 } as const

/* ------------------------------------------------------------------ 1. Toggle squash */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  const [scope, animate] = useAnimate()
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    // the thumb stretches as it travels, then squashes against the wall and settles
    animate(
      scope.current,
      { scaleX: [1, 1.75, 0.82, 1], scaleY: [1, 0.7, 1.18, 1] },
      { duration: 0.5, times: [0, 0.35, 0.7, 1], ease: 'easeOut' },
    )
  }, [on, animate, scope])

  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} data-on={on} className="toggle" onClick={() => onChange(!on)}>
      <motion.span ref={scope} className="thumb" animate={{ x: on ? 29 : 0 }} transition={SPRING} whileTap={{ scaleX: 1.5, scaleY: 0.75 }} />
    </button>
  )
}

/* ------------------------------------------------------------------ 2. Hold to confirm */
export function HoldButton({
  label, holdLabel = 'Keep holding…', onConfirm, variant = 'red', holdMs = 900, size,
}: {
  label: string; holdLabel?: string; onConfirm: () => void; variant?: 'red' | 'green' | 'blue' | 'black' | ''; holdMs?: number; size?: 'sm'
}) {
  const [p, setP] = useState(0)
  const [holding, setHolding] = useState(false)
  const [shake, setShake] = useState(0)
  const raf = useRef(0)
  const t0 = useRef(0)
  const fired = useRef(false)
  const btn = useRef<HTMLButtonElement>(null)

  const tickRef = useRef<() => void>(() => {})
  const tick = useCallback(() => {
    const t = Math.min(1, (performance.now() - t0.current) / holdMs)
    setP(t)
    if (t >= 1) {
      fired.current = true
      setHolding(false)
      const r = btn.current?.getBoundingClientRect()
      if (r) burst(r.left + r.width / 2, r.top + r.height / 2, 44, 1.3)
      onConfirm()
      setTimeout(() => setP(0), 250)
    } else raf.current = requestAnimationFrame(() => tickRef.current())
  }, [holdMs, onConfirm])
  useEffect(() => { tickRef.current = tick }, [tick])

  const start = () => {
    if (holding) return
    fired.current = false
    t0.current = performance.now()
    setHolding(true)
    raf.current = requestAnimationFrame(tick)
  }
  const stop = () => {
    cancelAnimationFrame(raf.current)
    if (holding && !fired.current) {
      if (p > 0.12) setShake((s) => s + 1)
      setHolding(false)
      setP(0)
    }
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return (
    <motion.button
      ref={btn}
      type="button"
      className={`btn hold ${variant} ${size ?? ''} ${holding ? 'pressed' : ''}`}
      key={shake}
      animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : {}}
      transition={{ duration: 0.35 }}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start() } }}
      onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') stop() }}
      aria-label={`${label}. Press and hold to confirm.`}
    >
      <span className="fill-solid" style={{ width: `${p * 100}%`, transition: holding ? 'none' : 'width .25s' }} />
      <span>{holding ? holdLabel : label}</span>
    </motion.button>
  )
}

/* ------------------------------------------------------------------ 3. Magnetic button */
export function Magnetic({ children, strength = 0.35 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 220, damping: 14, mass: 0.4 })
  const sy = useSpring(y, { stiffness: 220, damping: 14, mass: 0.4 })

  const move = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength)
  }
  const leave = () => { x.set(0); y.set(0) }
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} style={{ display: 'inline-block', padding: 14, margin: -14 }}>
      <motion.div style={{ x: sx, y: sy }}>{children}</motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ 4. Tap pill glide */
export function PillTabs<T extends string>({
  tabs, value, onChange,
}: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const gid = useId()
  return (
    <div className="pills" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className="pill" onClick={() => onChange(t.id)} type="button">
          {value === t.id && <motion.span layoutId={`glider-${gid}`} className="pill-glider" transition={{ type: 'spring', stiffness: 520, damping: 34 }} />}
          <span style={{ position: 'relative' }}>{t.label}</span>
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ 5. Skeleton handoff */
export function Skeleton({ h = 20, w = '100%', r }: { h?: number; w?: number | string; r?: number }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r }} />
}

/** Content sits underneath, invisible and blurred, while the skeleton occupies the same box; when
 * loading ends the skeleton dissolves into the content instead of being swapped out abruptly. */
export function Handoff({ loading, skeleton, children }: { loading: boolean; skeleton: ReactNode; children: ReactNode }) {
  return (
    <div style={{ position: 'relative' }}>
      <motion.div
        initial={false}
        animate={{ opacity: loading ? 0 : 1, filter: loading ? 'blur(10px)' : 'blur(0px)', y: loading ? 12 : 0 }}
        transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
      >
        {children}
      </motion.div>
      <AnimatePresence>
        {loading && (
          <motion.div
            style={{ position: 'absolute', inset: 0 }}
            exit={{ opacity: 0, scale: 0.97, filter: 'blur(6px)' }}
            transition={{ duration: 0.35 }}
          >
            {skeleton}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ 6. Button to progress */
type PState = 'idle' | 'loading' | 'done'
export function ProgressButton({
  label, loadingLabel = 'Saving…', doneLabel = 'Done', onRun, canRun, variant = 'blue', duration = 0.9, className = '',
}: {
  label: string; loadingLabel?: string; doneLabel?: string; onRun: () => void; canRun?: () => boolean
  variant?: 'red' | 'green' | 'blue' | 'black' | ''; duration?: number; className?: string
}) {
  const [state, setState] = useState<PState>('idle')
  const [shake, setShake] = useState(0)
  const ref = useRef<HTMLButtonElement>(null)

  const run = () => {
    if (state !== 'idle') return
    if (canRun && !canRun()) { setShake((s) => s + 1); return }
    setState('loading')
    setTimeout(() => {
      setState('done')
      const r = ref.current?.getBoundingClientRect()
      if (r) burst(r.left + r.width / 2, r.top + r.height / 2, 30, 1.1)
      onRun()
      setTimeout(() => setState('idle'), 1100)
    }, duration * 1000)
  }

  return (
    <motion.button
      ref={ref}
      type="button"
      layout
      key={shake}
      animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : {}}
      className={`btn pbtn ${variant} ${className}`}
      onClick={run}
      aria-busy={state === 'loading'}
    >
      <motion.span
        className="bar"
        initial={false}
        animate={{ width: state === 'idle' ? '0%' : '100%' }}
        transition={{ duration: state === 'loading' ? duration : 0, ease: 'easeInOut' }}
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={state} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.16 }}>
          {state === 'idle' ? label : state === 'loading' ? loadingLabel : `✓ ${doneLabel}`}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  )
}

/* ------------------------------------------------------------------ 7. Origin-aware menu */
export interface MenuItem { label: string; onSelect: () => void; danger?: boolean }

/** The menu opens at the exact tap point and scales out from it, flipping toward free space near edges. */
export function OriginMenu({ items, trigger }: { items: MenuItem[]; trigger: (props: { onClick: (e: React.MouseEvent) => void }) => ReactNode }) {
  const [pos, setPos] = useState<null | { left: number; top: number; ox: number; oy: number }>(null)
  const W = 220
  const H = items.length * 46 + 16

  const open = (e: React.MouseEvent) => {
    e.stopPropagation()
    const x = e.clientX || innerWidth / 2
    const y = e.clientY || innerHeight / 2
    const left = x + W + 12 > innerWidth ? x - W : x
    const top = y + H + 12 > innerHeight ? y - H : y
    setPos({ left: Math.max(8, left), top: Math.max(8, top), ox: x - Math.max(8, left), oy: y - Math.max(8, top) })
  }

  useEffect(() => {
    if (!pos) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setPos(null)
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [pos])

  return (
    <>
      {trigger({ onClick: open })}
      {createPortal(
        <AnimatePresence>
          {pos && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 90 }} onClick={() => setPos(null)} />
              <motion.div
                className="glass menu"
                role="menu"
                style={{ position: 'fixed', left: pos.left, top: pos.top, width: W, transformOrigin: `${pos.ox}px ${pos.oy}px`, zIndex: 91 }}
                initial={{ scale: 0.2, opacity: 0, borderRadius: 40 }}
                animate={{ scale: 1, opacity: 1, borderRadius: 28 }}
                exit={{ scale: 0.2, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 520, damping: 30 }}
              >
                {items.map((it, i) => (
                  <motion.button
                    key={it.label}
                    role="menuitem"
                    className={it.danger ? 'danger' : ''}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * i + 0.05 }}
                    onClick={() => { setPos(null); it.onSelect() }}
                  >
                    {it.label}
                  </motion.button>
                ))}
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}

/* ------------------------------------------------------------------ 8. Search expand */
export function SearchExpand({ value, onChange, placeholder = 'Search groups' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const expanded = open || value !== ''
  return (
    <motion.div
      className="search"
      initial={false}
      animate={{ width: expanded ? 280 : 48 }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      style={{ maxWidth: '70vw' }}
    >
      <button type="button" aria-label="Search" onClick={() => { setOpen(true); setTimeout(() => input.current?.focus(), 60) }}>🔍</button>
      <motion.input
        ref={input}
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => { if (e.key === 'Escape') { onChange(''); setOpen(false); input.current?.blur() } }}
        initial={false}
        animate={{ opacity: expanded ? 1 : 0 }}
        tabIndex={expanded ? 0 : -1}
      />
    </motion.div>
  )
}

/* ------------------------------------------------------------------ 9. Velocity tilt */
/** Tilt is driven by how fast the pointer moves, not just where it is: flick across a card and it
 * leans hard into the motion, then springs back as the pointer slows. */
export function VelocityTilt({ children, ...rest }: { children: ReactNode } & HTMLMotionProps<'div'>) {
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const srx = useSpring(rx, { stiffness: 260, damping: 16 })
  const sry = useSpring(ry, { stiffness: 260, damping: 16 })
  const last = useRef<{ x: number; y: number; t: number } | null>(null)
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined)
  const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v))

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const now = performance.now()
    const r = e.currentTarget.getBoundingClientRect()
    if (last.current) {
      const dt = Math.max(8, now - last.current.t)
      const vx = (e.clientX - last.current.x) / dt // px per ms
      const vy = (e.clientY - last.current.y) / dt
      const px = (e.clientX - r.left) / r.width - 0.5
      const py = (e.clientY - r.top) / r.height - 0.5
      ry.set(clamp(vx * 9 + px * 8, 20))
      rx.set(clamp(-vy * 9 - py * 8, 20))
    }
    last.current = { x: e.clientX, y: e.clientY, t: now }
    clearTimeout(idle.current)
    idle.current = setTimeout(() => { rx.set(0); ry.set(0) }, 120)
  }
  const leave = () => { last.current = null; rx.set(0); ry.set(0) }

  return (
    <motion.div {...rest} onPointerMove={move} onPointerLeave={leave} style={{ rotateX: srx, rotateY: sry, transformPerspective: 900, ...(rest.style ?? {}) }}>
      {children}
    </motion.div>
  )
}
