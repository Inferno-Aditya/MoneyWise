export const categories = {
  in: ['Pocket money', 'Gift', 'Earnings', 'Other income'],
  out: ['Snacks', 'Travel', 'Books', 'Entertainment', 'Shopping', 'Other expenses'],
} as const
export type Kind = keyof typeof categories
export type Category = (typeof categories)[Kind][number]
export type Entry = {
  id: number
  date: string
  kind: Kind
  category: Category
  amount: number
  note: string
}
export type Goal = { name: string; amount: number; date: string }
export type Ledger = { entries: Entry[]; goal: Goal | null; toured: boolean }
export type Filters = { search: string; kind: string; category: string; from: string; to: string }
export const blankFilters: Filters = { search: '', kind: '', category: '', from: '', to: '' }

// Convert a decimal string directly to paise, avoiding decimal multiplication.
export function parseAmount(raw: string): number | null {
  const parts = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(raw.trim())
  if (!parts) return null
  const value = Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0'))
  return value > 0 ? value : null
}

const rupees = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const fractional = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function money(paise: number) {
  const format = paise % 100 ? fractional : rupees
  return (paise < 0 ? '−₹' : '₹') + format.format(Math.abs(paise) / 100)
}

export function localDate(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}

export function validDate(date: string) {
  return (
    /^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  )
}

// Convert date-only strings to UTC midnights for arithmetic, never the user's clock time.
export const daysBetween = (start: string, end: string) => (Date.parse(end) - Date.parse(start)) / 86400000
export const weekStart = (today: string) =>
  new Date(Date.parse(today) - 6 * 86400000).toISOString().slice(0, 10)
export const prettyDate = (date: string, weekday = false) =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    weekday: weekday ? 'long' : undefined,
    timeZone: 'UTC',
  })

export function history(entries: Entry[], filter = blankFilters) {
  const term = filter.search.trim().toLowerCase()
  return entries
    .filter(
      (e) =>
        (!filter.kind || e.kind === filter.kind) &&
        (!filter.category || e.category === filter.category) &&
        (!filter.from || e.date >= filter.from) &&
        (!filter.to || e.date <= filter.to) &&
        (e.category + ' ' + e.note).toLowerCase().includes(term),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
}

export function recentExpenses(entries: Entry[]) {
  const recent: Entry[] = []
  for (const row of history(entries)) {
    if (row.kind === 'out' && !recent.some((e) => e.amount === row.amount && e.category === row.category))
      recent.push(row)
    if (recent.length === 3) break
  }
  return recent
}

export function totals(entries: Entry[]) {
  let received = 0
  let spent = 0
  const groups = new Map<Category, { amount: number; count: number }>()
  for (const e of entries) {
    if (e.kind === 'in') received += e.amount
    else {
      spent += e.amount
      const group = groups.get(e.category) ?? { amount: 0, count: 0 }
      group.amount += e.amount
      group.count++
      groups.set(e.category, group)
    }
  }
  const spending = Array.from(groups, ([category, { amount, count }]) => ({
    count,
    category,
    amount,
    share: (amount / spent) * 100,
  })).sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category))
  return { received, spent, balance: received - spent, spending }
}
export type Summary = ReturnType<typeof totals>

export function progress(balance: number, goal: Goal, today: string) {
  const days = daysBetween(today, goal.date)
  const remaining = Math.max(0, goal.amount - balance)
  const percent = Math.min(100, Math.max(0, (balance / goal.amount) * 100))
  const daily = remaining === 0 ? 0 : days > 0 ? Math.ceil(remaining / days) : null
  return { days, remaining, percent, daily }
}

export function goalInsight(balance: number, goal: Goal | null, today: string) {
  if (!goal) return 'Set a goal to see how much to save each day.'
  const { remaining, days, daily } = progress(balance, goal, today)
  if (!remaining) return 'Goal reached! Your balance covers ' + goal.name + '.'
  if (days < 0) return 'Your target date has passed. ' + money(remaining) + ' still to go.'
  if (!days) return 'Your goal is due today with ' + money(remaining) + ' left to save.'
  return 'Save ' + money(daily!) + ' a day to reach your goal in ' + days + (days === 1 ? ' day.' : ' days.')
}

export function percentage(value: number) {
  if (value > 0 && value < 0.1) return '<0.1%'
  if (value > 99.9 && value < 100) return '>99.9%'
  return Number(value.toFixed(1)) + '%'
}

export function spendingInsight({ spending }: Summary) {
  const top = spending[0]
  return top
    ? top.category +
        ' ' +
        (['Snacks', 'Books', 'Other expenses'].includes(top.category) ? 'are ' : 'is ') +
        percentage(top.share) +
        ' of your spending.'
    : 'Log an expense to discover your biggest spending category.'
}
