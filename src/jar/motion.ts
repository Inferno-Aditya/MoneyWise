export type Level = { balance: number; percent: number; target: number }
export type Change = { from: Level; to: Level; celebrate: boolean }

export const capacity = 200
export const clamp = (n: number) => Math.min(1, Math.max(0, n))
export const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

// Money is stored in paise. The default is a display scale, never a saved goal.
export const defaultTarget = 5000 * 100
export function jarLevel(balance: number, target = defaultTarget): Level {
  return { balance, target, percent: clamp(balance / target) * 100 }
}

// Never infer a transaction from a percentage. Even a full jar can receive money.
export function transition(change: Change) {
  const { from, to } = change
  const delta = to.balance - from.balance
  const magnitude = Math.abs(delta) / (to.target || defaultTarget)
  const intensity = Math.sqrt(clamp(magnitude))
  const base = 660 + Math.round(920 * intensity)
  const duration = delta > 0 ? Math.round(base * 1.25) : delta < 0 ? base : 750
  const flights = delta ? 1 + Math.floor(11 * intensity) : 0
  return { delta, duration, flights }
}

export function pileSize(pct: number) {
  return clamp(pct / 100) * capacity
}

// The leading edge of the pile follows the arrivals (or departures) of the moving coins.
export function levelAt(start: number, end: number, delta: number, t: number) {
  const phase = delta > 0 ? (t - 0.35) / 0.64 : delta < 0 ? t / 0.63 : t
  return mix(start, end, smooth(phase))
}

// A coin travels for ~half a large batch, or for the whole of a single-coin change.
export function flightPhase(t: number, index: number, count: number) {
  const span = count === 1 ? 1 : 0.55
  return clamp((t - ((1 - span) * index) / Math.max(1, count - 1)) / span)
}

export function trajectory(
  phase: number,
  incoming: boolean,
  i: number,
  end: { x: number; y: number; z: number },
) {
  // Pull the coin toward the centre before it reaches the narrow neck.
  const t = incoming ? Math.min(1, phase / 0.78) : 1 - phase
  const rise = 2.865 - end.y
  const travel = incoming ? t * t : t
  const bounce = incoming && phase > 0.78 ? (phase - 0.78) / 0.22 : 0
  const y = 2.865 - rise * travel + 0.115 * Math.abs(Math.sin(bounce * 2 * Math.PI)) * (1 - bounce) ** 2
  const angle = i * 2.4 + (1 - t) * (incoming ? 1.6 : 5)
  const spread = smooth((2.15 - y) / Math.max(0.1, 2.15 - end.y))
  // Straighten before reaching the walls so the tumbling edge stays inside the vessel.
  const tilt = (1 - t) * (incoming ? 7.4 : -5.8) * (1 - smooth((spread - 0.38) / 0.34))
  const radius = 0.25 * (1 - spread)
  return {
    x: radius * Math.cos(angle) + end.x * spread,
    z: radius * Math.sin(angle) + end.z * spread,
    y,
    tilt,
    size: smooth((incoming ? phase : 1 - phase) * 7),
  }
}
