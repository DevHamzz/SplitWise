import { useEffect, useRef } from 'react'

type Emit = (x: number, y: number, count: number, spread: number) => void
let emitter: Emit | null = null

const COLORS = ['#ffd23f', '#e0343c', '#2a55c9', '#1f8f5a', '#f4efe3']

/** Burst particles from a viewport point. */
export function burst(x: number, y: number, count = 28, spread = 1) {
  emitter?.(x, y, count, spread)
}

/** Scatter an element: spray chunky shards across its whole rectangle. */
export function scatter(el: Element, count = 70) {
  const r = el.getBoundingClientRect()
  for (let i = 0; i < 6; i++) {
    burst(r.left + Math.random() * r.width, r.top + Math.random() * r.height, Math.ceil(count / 6), 1.4)
  }
}

interface P {
  x: number; y: number; vx: number; vy: number; s: number; r: number; vr: number; life: number; c: string
}

export function ParticleLayer() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const parts: P[] = []
    let raf = 0
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = innerWidth * dpr
      canvas.height = innerHeight * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    addEventListener('resize', resize)

    const frame = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight)
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        p.vy += 0.35
        p.vx *= 0.985
        p.x += p.vx
        p.y += p.vy
        p.r += p.vr
        p.life -= 0.016
        if (p.life <= 0 || p.y > innerHeight + 40) { parts.splice(i, 1); continue }
        ctx.save()
        ctx.globalAlpha = Math.min(1, p.life * 1.6)
        ctx.translate(p.x, p.y)
        ctx.rotate(p.r)
        ctx.fillStyle = p.c
        ctx.strokeStyle = '#0a0a0e'
        ctx.lineWidth = 2
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s)
        ctx.strokeRect(-p.s / 2, -p.s / 2, p.s, p.s)
        ctx.restore()
      }
      raf = parts.length ? requestAnimationFrame(frame) : 0
    }

    emitter = (x, y, count, spread) => {
      if (reduce) return
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = (2 + Math.random() * 7) * spread
        parts.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3,
          s: 5 + Math.random() * 9, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
          life: 0.8 + Math.random() * 0.9, c: COLORS[(Math.random() * COLORS.length) | 0],
        })
      }
      if (!raf) raf = requestAnimationFrame(frame)
    }

    // every button press sprays a few shards
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element)?.closest?.('.btn')) burst(e.clientX, e.clientY, 10, 0.7)
    }
    addEventListener('click', onClick)

    return () => {
      emitter = null
      cancelAnimationFrame(raf)
      removeEventListener('resize', resize)
      removeEventListener('click', onClick)
    }
  }, [])

  return <canvas ref={ref} className="particles" aria-hidden />
}
