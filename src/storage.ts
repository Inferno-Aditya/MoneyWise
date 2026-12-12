import { categories, validDate, type Ledger, type Entry } from './finance'

export const storageKey = 'moneywise.v1'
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

export function readLedger(): { ledger: Ledger; error: string } {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw === null) return { ledger: emptyLedger, error: '' }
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
      ledger: emptyLedger,
      error: 'Saved data is unavailable. Changes will only last until you reload. Check browser storage.',
    }
  }
}

export function writeLedger(ledger: Ledger) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(ledger))
    return true
  } catch {
    return false
  }
}
