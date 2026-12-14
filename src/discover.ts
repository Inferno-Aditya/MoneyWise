import { history, money, percentage, totals, weekStart, validDate, type Entry, type Ledger } from './finance'
export const offset = (d: string, n: number) =>
  new Date(Date.parse(d) + 86400000 * n).toISOString().slice(0, 10)
export function sample(today: string): Ledger {
  const start = today.slice(0, 8) + '01'
  const previous = offset(start, -1).slice(0, 8) + '01'
  const entries: Entry[] = []
  for (const [first, last] of [
    [previous, offset(start, -1)],
    [start, today],
  ]) {
    const days = (Date.parse(last) - Date.parse(first)) / 86400000
    const kinds = ['Snacks', 'Books', 'Travel', 'Entertainment', 'Shopping', 'Snacks', 'Travel'] as const
    for (let i = 0; i < 26; i++) {
      const income = i === 0 || i === 12
      entries.push({
        id: entries.length + 1,
        date: offset(first, Math.floor((days * i) / 25)),
        kind: income ? 'in' : 'out',
        category: i === 0 ? 'Pocket money' : income ? 'Gift' : kinds[i % 7],
        amount: (i === 0 ? 3000 : income ? 500 : [60, 140, 45, 160, 190, 60, 45][i % 7]) * 100,
        note: '',
      })
    }
  }
  return { entries, goal: { name: 'Headphones', amount: 360000, date: offset(today, 18) }, toured: true }
}
export function timeline(entries: Entry[]) {
  let received = 0,
    spent = 0
  return history(entries)
    .reverse()
    .map((entry) => {
      if (entry.kind === 'in') received += entry.amount
      else spent += entry.amount
      return { entry, received, spent, balance: received - spent }
    })
}
export function monthData(entries: Entry[], month: string) {
  const opening = totals(entries.filter((e) => e.date < month + '-01')).balance
  const rows = entries.filter((e) => e.date.startsWith(month + '-'))
  const summary = totals(rows)
  return { opening, closing: opening + summary.balance, rows, ...summary }
}
export function detective(entries: Entry[], today: string) {
  const rows = history(entries).filter((e) => e.kind === 'out')
  const findings: { id: string; title: string; why: string; rows: Entry[] }[] = []
  const add = (id: string, title: string, why: string, list = rows) =>
    findings.push({ id, title, why, rows: list })
  const { spent, spending } = totals(rows)
  const top = spending[0]
  if (!top) return findings
  const current = rows.filter((e) => e.date >= weekStart(today) && e.date <= today)
  const previous = rows.filter((e) => e.date >= offset(today, -13) && e.date < weekStart(today))
  if (current.length && previous.length) {
    const a = totals(current).spent,
      b = totals(previous).spent
    add(
      'week',
      a === b
        ? 'Equal spending across both weeks'
        : money(Math.abs(a - b)) + (a > b ? ' more' : ' less') + ' this week',
      money(a) +
        ' over the last 7 days including today, compared with ' +
        money(b) +
        ' in the preceding 7 days.',
      [...current, ...previous],
    )
    if (current.length >= 2 && previous.length >= 2) {
      const x = Math.round(a / current.length),
        y = Math.round(b / previous.length)
      add(
        'average',
        'Average expense this week was ' + money(x),
        money(a) +
          ' ÷ ' +
          current.length +
          ' entries. The previous week averaged ' +
          money(y) +
          ' across ' +
          previous.length +
          ' entries, a difference of ' +
          money(Math.abs(x - y)) +
          '.',
        [...current, ...previous],
      )
    }
  }
  if (rows.length >= 2) {
    const biggest = rows.reduce((a, b) => (a.amount >= b.amount ? a : b))
    add(
      'largest',
      money(biggest.amount) + ' was your largest expense',
      biggest.category +
        ' accounted for ' +
        percentage((biggest.amount / spent) * 100) +
        ' in one entry out of ' +
        money(spent) +
        ' spent.',
      [biggest],
    )
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      .map((day) => ({
        day,
        list: rows.filter(
          (e) => new Date(e.date).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) === day,
        ),
      }))
      .map((d) => ({ ...d, total: totals(d.list).spent }))
      .sort((a, b) => b.total - a.total)
    if (days[1].total && days[0].total > days[1].total)
      add(
        'weekday',
        days[0].day + ' leads recorded spending',
        money(days[0].total) + ' in total after grouping expenses by weekday.',
        days[0].list,
      )
  }
  const small = rows.filter((e) => e.amount < 10000)
  if (small.length >= 2)
    add(
      'small',
      small.length + ' small purchases added up to ' + money(totals(small).spent),
      'Only expenses strictly below ₹100 are included.',
      small,
    )
  const groups = new Map<string, Entry[]>()
  for (const e of rows) {
    const key = e.category + e.amount
    const group = groups.get(key) ?? []
    group.push(e)
    groups.set(key, group)
  }
  const repeat = [...groups.values()].sort((a, b) => b.length - a.length)[0]
  if (repeat.length >= 2)
    add(
      'repeat',
      money(repeat[0].amount) + ' for ' + repeat[0].category + ' appeared ' + repeat.length + ' times',
      'Matching category and amount. Recorded dates may differ. Total ' + money(totals(repeat).spent) + '.',
      repeat,
    )
  add(
    'category',
    top.category + ' made up ' + percentage(top.share) + ' of spending',
    money(top.amount) + ' ÷ ' + money(spent) + ' × 100. This is a top category.',
    rows.filter((e) => e.category === top.category),
  )
  return findings
}
export const missions = [
  ['First Steps', 'Record your first entry'],
  ['Dream Builder', 'Set a savings goal'],
  ['Curious Shopper', 'Preview 3 different prices'],
  ['Time Traveller', 'Finish a timeline replay'],
  ['Money Detective', 'Open 3 different findings'],
  ['Bookkeeper', 'Log 10 entries'],
  ['Halfway Hero', 'Reach 50% of your goal'],
  ['Goal Getter', 'Reach your goal'],
  ['Quiz Whiz', 'Solve 5 different questions'],
  ['Memory Maker', 'Finish a monthly Rewind'],
]
export type Profile = { earned: Record<string, string>; actions: string[]; introduced: boolean }
export const fresh = (): Profile => ({ earned: {}, actions: [], introduced: false })
export const profileKey = 'moneywise.explore.v1'
export const demoProfileKey = 'moneywise.demo.explore.v1'
export function readProfile(key = profileKey): { profile: Profile; error: string } {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return { profile: fresh(), error: '' }
    const p = JSON.parse(raw)
    if (
      p &&
      typeof p.introduced === 'boolean' &&
      typeof p.earned === 'object' &&
      p.earned &&
      !Array.isArray(p.earned) &&
      Object.entries(p.earned).every(
        ([key, date]) => /^\d$/.test(key) && typeof date === 'string' && validDate(date),
      ) &&
      Array.isArray(p.actions) &&
      p.actions.every((a: unknown) => typeof a === 'string')
    )
      return { profile: p, error: '' }
  } catch {
    // Keep unreadable data intact until an explicit reset.
  }
  return {
    profile: fresh(),
    error:
      (key === demoProfileKey ? 'Demo' : 'My tracker') +
      ' badge data is unavailable. New badges will only last until you reload.',
  }
}
export function award(p: Profile, l: Ledger, today: string, action = '') {
  const actions = action && !p.actions.includes(action) ? [...p.actions, action] : p.actions
  const count = (prefix: string) => actions.filter((s) => s.startsWith(prefix)).length
  const balance = totals(l.entries).balance
  const goal = l.goal?.amount ?? Infinity
  const conditions = [
    l.entries.length > 0,
    !!l.goal,
    count('price:') >= 3,
    actions.includes('time'),
    count('case:') >= 3,
    l.entries.length >= 10,
    balance >= goal / 2,
    balance >= goal,
    count('quiz:') >= 5,
    actions.includes('rewind'),
  ]
  const earned = { ...p.earned }
  conditions.forEach((ok, i) => {
    if (ok && !earned[i]) earned[i] = today
  })
  if (actions === p.actions && Object.keys(earned).length === Object.keys(p.earned).length) return p
  return { ...p, earned, actions }
}
export function questions(l: Ledger, today: string) {
  const { spent, received, balance, spending } = totals(l.entries)
  const list: { id: string; text: string; answer: string; options: string[]; why: string }[] = []
  function ask(id: string, text: string, answer: string, choices: string[], why: string) {
    const options = [...new Set([answer, ...choices])].slice(0, 3)
    if (options.length !== 3) return
    const index = (id.length + answer.length) % 3
    options.splice(index, 0, options.shift()!)
    list.push({ id, text, answer, options, why })
  }
  function amount(id: string, text: string, n: number, why: string) {
    const d = Math.max(100, Math.round(Math.abs(n) / 500) * 100)
    ask(id, text, money(n), [n - d, n + d, n + 2 * d].filter((x) => x >= 0 || n < 0).map(money), why)
  }
  if (!l.entries.length) return list
  amount(
    'balance',
    'What is your current balance?',
    balance,
    money(received) + ' received minus ' + money(spent) + ' spent.',
  )
  amount(
    'price',
    'What would your balance be after spending ₹100?',
    balance - 10000,
    money(balance) + ' minus ₹100.',
  )
  if (spent) {
    amount(
      'spent',
      'How much have you spent in total?',
      spent,
      'Add all money out entries, excluding income.',
    )
    const week = totals(l.entries.filter((e) => e.date >= weekStart(today) && e.date <= today)).spent
    amount(
      'week',
      'How much spending is recorded this week?',
      week,
      'Add money out from ' + weekStart(today) + ' through ' + today + '.',
    )
    if (spending.length >= 3 && spending[0].amount > spending[1].amount)
      ask(
        'category',
        'Which category accounts for the most spending?',
        spending[0].category,
        spending.map((s) => s.category),
        spending[0].category + ' totals ' + money(spending[0].amount) + '.',
      )
  }
  if (l.goal)
    ask(
      'goal',
      'What percentage of your goal is filled?',
      percentage(Math.min(100, Math.max(0, (balance / l.goal.amount) * 100))),
      ['25%', '50%', '75%'],
      money(balance) + ' divided by ' + money(l.goal.amount) + ', limited to 0–100%.',
    )
  return list
}
