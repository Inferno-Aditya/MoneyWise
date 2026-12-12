import { useEffect, useState } from 'react'
import {
  CalendarBlank,
  ClockCounterClockwise,
  House,
  Plus,
  Question,
  ShieldCheck,
  Play,
  CheckCircle,
  MagicWand,
} from '@phosphor-icons/react'
import { Simulator } from './Simulator'
import './simulator.css'
import { localDate, prettyDate, progress, totals, type Entry, type Ledger } from './finance'
import { readLedger, writeLedger } from './storage'
import { Balance, Insights, Savings, Spending, Tour } from './Dashboard'
import { DeleteDialog, Dialog, EntryForm, GoalForm } from './Forms'
import { History } from './History'
import type { Change } from './jar/motion'
import { SavingsJar3D } from './jar/SavingsJar3D'

type Modal =
  | { type: 'entry'; entry?: Entry; purchase?: string }
  | { type: 'delete'; entry: Entry }
  | { type: 'goal' | 'help' }
const pages = { Overview: House, History: ClockCounterClockwise, 'What if': MagicWand }
type Page = keyof typeof pages

export function App() {
  const [initial] = useState(readLedger)
  const [ledger, setLedger] = useState(initial.ledger)
  const [warning, setWarning] = useState(initial.error)
  const [step, setStep] = useState(initial.ledger.toured ? -1 : 0)
  const [today, setToday] = useState(() => localDate())
  const [page, setPage] = useState<Page>('Overview')
  const [modal, setModal] = useState<Modal | null>(null)
  const [notice, setNotice] = useState<{ message: string; added?: number; miniJar: boolean }>()
  const [change, setChange] = useState<Change>()
  const { entries, goal } = ledger
  const summary = totals(entries)
  const percent = goal ? progress(summary.balance, goal, today).percent : 0
  const level = { balance: summary.balance, percent, target: goal?.amount ?? 0 }
  const close = () => setModal(null)

  useEffect(() => {
    const refresh = () => setToday(localDate())
    const timer = window.setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  useEffect(() => {
    if (notice) {
      const timer = window.setTimeout(() => setNotice(undefined), 2600)
      return () => clearTimeout(timer)
    }
  }, [notice])

  function navigate(next: Page) {
    if (next !== page) {
      setChange(undefined)
      setNotice(undefined)
    }
    setPage(next)
    window.scrollTo(0, 0)
  }

  function commit(next: Ledger, message?: string, added?: number) {
    if (!initial.error)
      setWarning(writeLedger(next) ? '' : 'Storage is full or blocked. Changes may be lost on reload.')
    const nextBalance = totals(next.entries).balance
    const celebrate = !!next.goal && nextBalance >= next.goal.amount && percent < 100
    const nextPercent = next.goal ? progress(nextBalance, next.goal, today).percent : 0
    const heroBottom = document.querySelector('.hero')?.getBoundingClientRect().bottom
    const miniJar = page === 'History' || (heroBottom !== undefined && heroBottom < 150)
    if (nextBalance !== summary.balance || nextPercent !== percent) {
      setChange({
        from: level,
        to: { balance: nextBalance, percent: nextPercent, target: next.goal?.amount ?? 0 },
        celebrate,
      })
    } else setChange(undefined)
    setLedger(next)
    setNotice(message ? { message: celebrate ? 'Goal reached!' : message, miniJar, added } : undefined)
    close()
  }

  function finishTour() {
    setStep(-1)
    commit({ ...ledger, toured: true })
  }

  const actions = {
    entries,
    today,
    add: () => setModal({ type: 'entry' }),
    edit: (entry: Entry) => setModal({ type: 'entry', entry }),
    remove: (entry: Entry) => setModal({ type: 'delete', entry }),
    added: notice?.added,
  }

  return (
    <div data-tour={page === 'Overview' ? step : -1}>
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => navigate('Overview')}>
            <img src="./sprout.svg" alt="" />
            MoneyWise
          </button>
          <nav aria-label="Main">
            {(Object.keys(pages) as Page[]).map((name) => {
              const Icon = pages[name]
              return (
                <button
                  key={name}
                  aria-current={page === name ? 'page' : undefined}
                  onClick={() => navigate(name)}
                >
                  <Icon weight={page === name ? 'fill' : 'regular'} />
                  {name}
                </button>
              )
            })}
          </nav>
          <div className="actions">
            <button
              className="icon"
              aria-label="Help"
              title="Help"
              onClick={() => setModal({ type: 'help' })}
            >
              <Question size={26} />
            </button>
            <button className="primary" onClick={actions.add}>
              <Plus weight="bold" />
              Add entry
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {warning && (
          <p className="warning" role="alert">
            {warning}
          </p>
        )}
        <div className="row heading">
          <h1>{page}</h1>
          <span>
            <CalendarBlank />
            {prettyDate(today, true)}
          </span>
        </div>
        {page === 'Overview' ? (
          <>
            <Balance summary={summary} level={level} change={change} />
            {step >= 0 && <Tour step={step} go={setStep} finish={finishTour} />}
            <div className="grid">
              <Savings
                balance={summary.balance}
                today={today}
                goal={goal}
                edit={() => setModal({ type: 'goal' })}
              />
              <Spending summary={summary} />
              <Insights summary={summary} goal={goal} today={today} />
              <History {...actions} viewAll={() => navigate('History')} />
            </div>
          </>
        ) : page === 'History' ? (
          <History {...actions} />
        ) : (
          <Simulator
            balance={summary.balance}
            goal={goal}
            today={today}
            setGoal={() => setModal({ type: 'goal' })}
            record={(purchase) => setModal({ type: 'entry', purchase })}
          />
        )}
      </main>
      <footer className="wrap">
        <ShieldCheck />
        Stored in this browser only. Educational demo with fictional data.
      </footer>
      {notice && (
        <div role="status" className="notice">
          {notice.miniJar && change && <SavingsJar3D level={level} change={change} />}
          <CheckCircle weight="fill" />
          {notice.message}
        </div>
      )}
      {modal?.type === 'entry' && (
        <EntryForm
          close={close}
          today={today}
          entry={modal.entry}
          purchase={modal.purchase}
          save={(data) => {
            const id = modal.entry?.id ?? entries.reduce((n, e) => Math.max(n, e.id), 0) + 1
            const next = [...entries.filter((e) => e.id !== id), { ...data, id }]
            commit(
              { ...ledger, entries: next },
              modal.entry ? 'Entry updated' : 'Entry added',
              modal.entry ? undefined : id,
            )
            if (page === 'What if') {
              setPage('Overview')
              window.scrollTo(0, 0)
            }
          }}
        />
      )}
      {modal?.type === 'goal' && (
        <GoalForm
          today={today}
          goal={goal}
          close={close}
          save={(next) => commit({ ...ledger, goal: next }, 'Goal saved')}
        />
      )}
      {modal?.type === 'delete' && (
        <DeleteDialog
          entry={modal.entry}
          close={close}
          remove={() =>
            commit({ ...ledger, entries: entries.filter((e) => e.id !== modal.entry.id) }, 'Entry deleted')
          }
        />
      )}
      {modal?.type === 'help' && (
        <Dialog title="Help" close={close}>
          <p>
            Log pocket money and expenses with Add entry. Edit or delete a transaction in History. This week
            includes today and the previous six days.
          </p>
          <p>
            Your full balance counts towards your savings goal. The daily amount divides the remaining gap by
            the number of days until the target date.
          </p>
          <p>
            Use fictional data only. Entries live in this browser and disappear if you clear site data. This
            demo provides no financial advice.
          </p>
          <button
            className="primary"
            onClick={() => {
              close()
              navigate('Overview')
              setStep(0)
            }}
          >
            <Play />
            Replay tour
          </button>
        </Dialog>
      )}
    </div>
  )
}
