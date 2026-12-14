import { categories, validDate, type Ledger, type Entry } from './finance'

export const storageKey = 'moneywise.v1'
export const demoKey = 'moneywise.demo.v1'
export const emptyLedger: Ledger = { entries: [], goal: null, toured: false }

const amountOK = (value: number) => Number.isSafeInteger(value) && value > 0 && value < 100_000_000_000

function isEntry(e: Entry) {
  return (
    e &&
    Number.isSafeInteger(e.id) &&
    e.id > 0 &&
    amountOK(e.amount) &&
    validDate(e.date) &&
    (e.kind === 'in' || e.kind === 'out') &&
    categories[e.kind].some((c) => c === e.category) &&
    typeof e.note === 'string' &&
    e.note.length <= 100
  )
}

export function readLedger(key = storageKey, fallback = emptyLedger): { ledger: Ledger; error: string } {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return { ledger: fallback, error: '' }
    const data: Ledger = JSON.parse(raw)
    const { goal, entries, toured } = data
    if (
      typeof toured !== 'boolean' ||
      !Array.isArray(entries) ||
      !entries.every(isEntry) ||
      new Set(entries.map((e) => e.id)).size !== entries.length ||
      (goal !== null && (!amountOK(goal.amount) || !validDate(goal.date) || typeof goal.name !== 'string'))
    ) {
      throw new Error('Unexpected data')
    }
    return { ledger: data, error: '' }
  } catch {
    return {
      ledger: fallback,
      error:
        (key === demoKey ? 'Demo' : 'My tracker') +
        ' data is unavailable. Changes here will only last until you reload. Check browser storage.',
    }
  }
}

export function writeLedger(ledger: Ledger, key = storageKey) {
  try {
    localStorage.setItem(key, JSON.stringify(ledger))
    return true
  } catch {
    return false
  }
}
