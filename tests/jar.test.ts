import { expect, it } from 'vitest'
import { jarLevel, flightPhase, levelAt, pileSize, trajectory, transition, capacity } from '../src/jar/motion'
import seats from '../src/jar/pile.json'
import { progress } from '../src/finance'
import { Quaternion, Vector3 } from 'three'

it('interpolates every percentage and fraction without preselected milestones', () => {
  for (const pct of [0, 0.01, 1, 7.3, 33, 49.9, 67.4, 99.9, 100]) {
    expect(pileSize(pct)).toBeCloseTo(pct * 2, 9)
    expect(levelAt(0, pct, 100, 1)).toBeCloseTo(pct, 10)
    expect(levelAt(pct, 0, -100, 1)).toBeCloseTo(0, 10)
  }
  for (let i = 1; i <= 10000; i++) expect(pileSize(i / 100) > pileSize((i - 1) / 100)).toBe(true)
  expect(pileSize(-80)).toBe(0)
  expect(pileSize(170)).toBe(capacity)
})

it('carries the signed money difference even when the visible level is unchanged', () => {
  const level = (balance: number, target: number) => ({
    balance,
    target,
    percent: target
      ? progress(balance, { name: 'Bike', amount: target, date: '2026-12-20' }, '2026-12-12').percent
      : 0,
  })
  for (const [balance, target] of [
    [0, 0],
    [-500, 10000],
    [500000, 1000],
    [70000, 100000],
  ]) {
    for (const delta of [-1, 1, 500000, -500000]) {
      const movement = transition({
        from: level(balance, target),
        to: level(balance + delta, target),
        celebrate: false,
      })
      expect(movement.delta).toBe(delta)
      expect(movement.flights).toBeGreaterThanOrEqual(1)
      expect(movement.duration).toBeGreaterThanOrEqual(600)
      expect(movement.duration).toBeLessThanOrEqual(delta > 0 ? 1975 : 1580)
    }
  }
  expect(transition({ from: level(500, 1000), to: level(500, 500), celebrate: true }).flights).toBe(0)
})

it('keeps the baked coins inside the glass and routes both directions through the mouth', () => {
  expect(seats).toHaveLength(capacity)
  let highest = 0
  for (const [x, y, z, qx, qy, qz, qw] of seats) {
    expect(y).toBeGreaterThanOrEqual(highest)
    highest = y
    const vertical = Math.min(1, Math.abs(1 - 2 * (qx * qx + qz * qz)))
    const extent = 0.039 * vertical + 0.225 * Math.sqrt(1 - vertical * vertical)
    expect(y - extent).toBeGreaterThan(0.12)
    expect(y + extent).toBeLessThan(2.05)
    // A coin resting on its edge occupies much less horizontal space than a flat one.
    const orientation = new Quaternion(qx, qy, qz, qw).normalize()
    let outer = 0
    for (let step = 0; step < 32; step++) {
      const a = (step * Math.PI) / 16
      for (const side of [-1, 1]) {
        const edge = new Vector3(0.225 * Math.cos(a), 0.039 * side, 0.225 * Math.sin(a)).applyQuaternion(
          orientation,
        )
        outer = Math.max(outer, Math.hypot(edge.x + x, edge.z + z))
      }
    }
    expect(outer).toBeLessThan(0.96)
    for (let t = 0; t <= 1; t += 0.05) {
      for (const incoming of [true, false]) {
        const point = trajectory(t, incoming, 0, { x, y, z })
        if (point.y >= 2.15) expect(Math.hypot(point.x, point.z) + 0.225).toBeLessThan(0.69)
      }
    }
  }
  expect(flightPhase(0, 1, 8)).toBe(0)
  expect(flightPhase(1, 7, 8)).toBe(1)
  const seat = { x: 0.1, y: 1, z: 0 }
  expect(trajectory(1, true, 0, seat).y).toBeCloseTo(seat.y)
  expect(trajectory(0, false, 0, seat).y).toBeCloseTo(seat.y)
  expect(trajectory(0.81, true, 0, seat).y).toBeGreaterThan(seat.y)
})

it('uses a ₹5,000 display scale and slows only incoming coins', () => {
  const from = jarLevel(0),
    to = jarLevel(250000)
  expect(to.percent).toBe(50)
  expect(jarLevel(-10).percent).toBe(0)
  expect(jarLevel(600000).percent).toBe(100)
  expect(jarLevel(250000, 1000000).percent).toBe(25)
  const deposit = transition({ from, to, celebrate: false })
  const withdrawal = transition({ from: to, to: from, celebrate: false })
  expect(deposit.duration).toBe(Math.round(withdrawal.duration * 1.25))
})
