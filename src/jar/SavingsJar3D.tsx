import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { money } from '../finance'
import { clamp, levelAt, mix, transition, type Change, type Level } from './motion'
import type { createScene, Frame } from './scene'
import './jar.css'

type Scene = ReturnType<typeof createScene>

// Output values are animated independently of the ledger. Assistive technology gets only the final value.
export function AnimatedMoney({
  value,
  change,
  className,
}: {
  value: number
  change?: Change
  className: string
}) {
  const reduce = useReducedMotion()
  const element = useRef<HTMLElement>(null)
  const current = useRef(change?.from.balance ?? value)
  useLayoutEffect(() => {
    const from = current.current
    const duration = change ? transition(change).duration : 740
    const start = performance.now()
    let id = 0
    function tick() {
      const t = reduce || from === value ? 1 : clamp((performance.now() - start) / duration)
      const unit = t === 1 || value % 100 || from % 100 ? 1 : 100
      current.current = Math.round(mix(from, value, 1 - (1 - t) ** 3) / unit) * unit
      if (element.current) element.current.textContent = money(current.current)
      if (t < 1) id = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(id)
  }, [value, reduce, change])
  return (
    <strong ref={element} aria-label={money(value)} className={className}>
      {money(value)}
    </strong>
  )
}

function GlassFallback() {
  const id = useId()
  return (
    <svg className="jar-flat" viewBox="0 0 260 300" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
          <stop stopColor="#326f64" stopOpacity=".6" />
          <stop offset=".1" stopColor="white" stopOpacity=".9" />
          <stop offset=".36" stopColor="#ebffff" stopOpacity=".25" />
          <stop offset=".85" stopColor="white" stopOpacity=".42" />
          <stop offset="1" stopColor="#246652" stopOpacity=".66" />
        </linearGradient>
        <clipPath id={id + '-wall'}>
          <rect x="47" y="82" width="166" height="166" rx="14" />
        </clipPath>
        <pattern id={id + '-gold'} width="69" height="34" patternUnits="userSpaceOnUse">
          {[
            [17, 12, 8],
            [52, 20, -18],
          ].map(([x, y, a]) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
              <ellipse rx="17" ry="12" fill="#ffc83c" stroke="#b76a0d" strokeWidth="2" />
              <text y="6" textAnchor="middle" fontSize="17" fill="#99500a">
                ₹
              </text>
            </g>
          ))}
        </pattern>
      </defs>
      <path
        d="M65 51V74Q40 85 40 114V232Q40 262 70 262H190Q220 262 220 232V114Q220 85 195 74V51Z"
        fill={'url(#' + id + ')'}
        stroke="#639f91"
        strokeWidth="3"
      />
      <ellipse cx="130" cy="52" rx="69" ry="13" stroke="white" strokeWidth="7" fill="#79b8a69c" />
      <g clipPath={'url(#' + id + '-wall)'}>
        <rect className="jar-fill" x="46" y="80" width="168" height="170" fill={'url(#' + id + '-gold)'} />
      </g>
      <path
        d="M59 195V119Q59 99 76 95"
        fill="none"
        stroke="white"
        strokeOpacity=".71"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <g className="jar-drop">
        <circle cx="130" cy="29" r="18" fill="#fcc348" stroke="#b36a0b" strokeWidth="3" />
        <text x="130" y="37" fontSize="23" textAnchor="middle" fill="#a2560b">
          ₹
        </text>
      </g>
    </svg>
  )
}

export function SavingsJar3D({
  level,
  change,
  preview = false,
}: {
  level: Level
  change?: Change
  preview?: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<Scene | null>(null)
  const reduce = useReducedMotion()
  const last = useRef(change?.from ?? level)
  const current = useRef<Frame>({
    percent: last.current.percent,
    start: 0,
    end: 0,
    delta: 0,
    flights: 0,
    phase: 1,
    glint: -4,
  })
  const [effect, setEffect] = useState<{ id: number; delta: number; celebrate: boolean; duration: number }>()
  const serial = useRef(0)
  const { balance, percent, target } = level

  useEffect(() => {
    const div = host.current!,
      el = canvas.current!
    let gone = false
    function fallback() {
      div.dataset.renderer = 'svg'
      engine.current?.dispose()
      engine.current = null
    }
    function resize() {
      if (!engine.current || !div.clientWidth || !div.clientHeight) return
      engine.current.resize(div.clientWidth, div.clientHeight)
      engine.current.draw(current.current)
    }
    if (typeof WebGL2RenderingContext === 'undefined' || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(resize)
    el.addEventListener('webglcontextlost', fallback)
    import('./scene')
      .then(({ createScene }) => {
        if (gone) return
        const gl = el.getContext('webgl2', { alpha: true, antialias: true })
        if (!gl) return
        engine.current = createScene(el, gl)
        resize()
        observer.observe(div)
        div.dataset.renderer = 'webgl'
      })
      .catch(fallback)
    return () => {
      gone = true
      observer.disconnect()
      el.removeEventListener('webglcontextlost', fallback)
      fallback()
    }
  }, [])

  useLayoutEffect(() => {
    const el = host.current!
    const from = change?.from ?? last.current
    const to = { balance, percent, target }
    last.current = to
    const { delta, duration, flights } = transition({ from, to, celebrate: false })
    const start = current.current.percent
    const animate = !reduce && (delta !== 0 || start !== percent)
    const celebrate = animate && !preview && !!change?.celebrate
    const origin = performance.now()
    if (animate) setEffect({ id: ++serial.current, delta, duration, celebrate })
    else setEffect(undefined)
    let id = 0
    function tick() {
      const elapsed = performance.now() - origin
      const phase = animate ? clamp(elapsed / duration) : 1
      const flash = celebrate ? clamp((elapsed - duration) / 650) : 1
      const value = levelAt(start, percent, delta, phase)
      const frame = { start, end: percent, percent: value, delta, flights, phase, glint: mix(-2, 2, flash) }
      current.current = frame
      el.dataset.phase =
        phase < 1
          ? delta === 0
            ? 'adjust'
            : delta > 0
              ? 'deposit'
              : 'withdrawal'
          : flash < 1
            ? 'celebrate'
            : 'idle'
      el.dataset.fill = String(value)
      el.style.setProperty('--empty', (100 - value) * 1.68 + 'px')
      el.style.setProperty('--drop', String(delta > 0 ? phase : 1 - phase))
      el.style.setProperty('--drop-opacity', String(delta ? Math.sin(Math.PI * phase) : 0))
      engine.current?.draw(frame)
      if (phase < 1 || flash < 1) id = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(id)
  }, [balance, percent, target, reduce, preview, change])

  return (
    <div ref={host} className="jar" data-renderer="svg" aria-hidden="true">
      <GlassFallback />
      <canvas ref={canvas} />
      {effect && (
        <div key={effect.id} className="jar-effects">
          {!!effect.delta && (
            <b className={effect.delta > 0 ? 'in' : 'out'}>
              {effect.delta > 0 ? '+' : ''}
              {money(effect.delta)}
            </b>
          )}
          {effect.celebrate &&
            Array.from({ length: 16 }, (_, i) => (
              <i
                key={i}
                style={{ rotate: i * 22.5 + 'deg', animationDelay: effect.duration + (i % 4) * 42 + 'ms' }}
              />
            ))}
        </div>
      )}
    </div>
  )
}
