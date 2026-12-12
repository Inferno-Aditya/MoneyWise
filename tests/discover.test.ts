import { it, expect } from 'vitest'
import { sample, award, fresh, timeline, monthData, detective, questions } from '../src/discover'
import { totals } from '../src/finance'
const today = '2027-01-01'
const ledger = sample(today)
it('carries the opening balance across a year boundary and preserves same-day order', () => {
  const prev = monthData(ledger.entries, '2026-12'),
    now = monthData(ledger.entries, '2027-01')
  expect(now.opening).toBe(prev.closing)
  expect(now.closing).toBe(totals(ledger.entries).balance)
  expect(now.rows).toHaveLength(26)
  expect(timeline([...ledger.entries].reverse()).at(-1)?.entry.id).toBe(52)
})
it('uses inclusive seven-day windows and excludes insufficient observations', () => {
  const entries = ['2026-12-18', '2026-12-19', '2026-12-25', '2026-12-26', today].map((date, i) => ({
    ...ledger.entries[1],
    date,
    id: i,
    amount: (i + 1) * 100,
  }))
  expect(detective(entries, today).find((f) => f.id === 'week')?.title).toContain('₹4 more')
  expect(detective([], today)).toEqual([])
  expect(detective(entries.slice(-1), today).map((finding) => finding.id)).toEqual(['category'])
})
it('keeps rewards after deletion and counts each correct question once', () => {
  const quiz = questions(ledger, today)
  expect(quiz.length).toBeGreaterThanOrEqual(5)
  let p = fresh()
  for (const q of quiz) {
    expect(new Set(q.options).size).toBe(3)
    expect(q.options).toContain(q.answer)
    for (let i = 0; i < 2; i++) p = award(p, ledger, today, 'quiz:' + q.id)
  }
  expect(p.actions.length).toBe(quiz.length)
  expect(award(p, { ...ledger, entries: [] }, '2027-02-01').earned[8]).toBe(today)
})
