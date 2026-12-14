import { describe, expect, it } from 'vitest'
import {
  blankFilters,
  goalInsight,
  history,
  localDate,
  money,
  parseAmount,
  progress,
  recentExpenses,
  spendingInsight,
  totals,
  validDate,
  weekStart,
  type Entry,
} from '../src/finance'
import { demoKey, emptyLedger, readLedger, storageKey, writeLedger } from '../src/storage'

const today = '2026-12-12'
const goal = { amount: 200000, name: 'Headphones', date: '2027-01-01' }
const entries: Entry[] = [
  { id: 1, kind: 'in', category: 'Gift', amount: 200000, date: today, note: '' },
  { id: 2, kind: 'out', category: 'Snacks', amount: 45000, date: today, note: 'Lunch' },
  { id: 3, kind: 'out', category: 'Travel', amount: 30000, date: '2026-12-11', note: '' },
  { id: 4, kind: 'out', category: 'Books', amount: 25000, date: '2026-12-10', note: '' },
]
describe('Pocket money calculations', () => {
  it('parses decimal rupees without floating point loss', () => {
    expect(parseAmount('1.15')).toBe(115)
    expect(parseAmount('0.1')).toBe(10)
    expect(money(-12345678)).toBe('−₹1,23,456.78')
    for (const input of ['', ' ', '0.00', '0', '-12', '1.234', '1e2', '1.', '1 2', 'Infinity', 'NaN']) {
      expect(parseAmount(input)).toBeNull()
    }
  })
  it('calculates the required totals and expense share', () => {
    expect(totals([...entries.slice(0, 2), entries[1]]).balance).toBe(110000)
    expect(spendingInsight(totals(entries))).toBe('Snacks are 45% of your spending.')
    expect(totals([]).spending).toEqual([])
  })
  it('rounds daily amounts up to the next paise and clamps progress', () => {
    expect(goalInsight(90000, goal, today)).toBe('Save ₹55 a day to reach your goal in 20 days.')
    expect(progress(89999, goal, today).daily).toBe(5501)
    expect(progress(-10000, goal, today)).toMatchObject({ percent: 0, remaining: 210000 })
    expect(progress(250000, goal, today)).toMatchObject({ percent: 100, daily: 0 })
    expect(goalInsight(10, goal, goal.date)).toContain('due today')
    expect(goalInsight(10, goal, '2027-01-02')).toContain('passed')
    expect(goalInsight(200000, goal, '2027-01-02')).toContain('reached')
  })
  it('handles leap years and rolling weeks', () => {
    expect(validDate('2028-02-29')).toBe(true)
    for (const date of ['2026-02-29', '', '2023-13-24', '2026-04-31']) expect(validDate(date)).toBe(false)
    expect(weekStart('2027-01-03')).toBe('2026-12-28')
    expect(localDate(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01')
  })
  it('orders by date then creation, combining filters inclusively', () => {
    expect(history(entries).map((e) => e.id)).toEqual([2, 1, 3, 4])
    expect(
      history(entries, {
        ...blankFilters,
        from: today,
        to: today,
        kind: 'out',
        category: 'Snacks',
        search: 'LUNCH',
      }),
    ).toEqual([entries[1]])
    expect(history(entries, { ...blankFilters, search: 'boo' })).toEqual([entries[3]])
  })
  it('uses up to three distinct category and amount pairs with the newest note', () => {
    const latest = { ...entries[1], id: 6, note: 'Updated' }
    const rows = [...entries, { ...entries[2], id: 5, date: today, amount: 5000 }, latest]
    expect(recentExpenses(rows).map((e) => e.id)).toEqual([6, 5, 3])
    expect(recentExpenses(rows)[0].note).toBe('Updated')
    expect(totals(rows).spending.find((e) => e.category === 'Travel')?.count).toBe(2)
  })
  it('reads a fresh demo only when there is no saved demo, including an intentionally empty demo', () => {
    const sample = { entries, goal, toured: true }
    try {
      expect(readLedger(demoKey, sample).ledger).toEqual(sample)
      expect(writeLedger(emptyLedger, demoKey)).toBe(true)
      expect(readLedger(demoKey, sample).ledger).toEqual(emptyLedger)
      localStorage.setItem(demoKey, 'broken')
      expect(readLedger(demoKey, sample).error).toContain('Demo')
      expect(localStorage.getItem(demoKey)).toBe('broken')
    } finally {
      localStorage.removeItem(demoKey)
    }
  })
  it('round trips a ledger and reports unreadable storage', () => {
    const ledger = { ...emptyLedger, entries, goal, toured: true }
    expect(writeLedger(ledger)).toBe(true)
    expect(readLedger().ledger).toEqual(ledger)
    localStorage.setItem(storageKey, 'invalid')
    expect(readLedger().error).toBeTruthy()
    localStorage.clear()
  })
})
