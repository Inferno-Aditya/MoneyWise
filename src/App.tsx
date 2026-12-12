import './explore.css'
import { missions, sample, award, fresh, profileKey, readProfile } from './discover'
import { useRef, lazy, Suspense, useEffect, useState } from 'react'
import {
  CalendarBlank,
  ClockCounterClockwise,
  House,
  ArrowDownLeft,
  ArrowUpRight,
  Question,
  ShieldCheck,
  Play,
  CheckCircle,
  Scales,
  Compass,
  Medal,
} from '@phosphor-icons/react'
import { Simulator } from './Simulator'
import './simulator.css'
import { localDate, prettyDate, progress, totals, type Kind, type Entry, type Ledger } from './finance'
import { readLedger, writeLedger } from './storage'
import { Balance, Insights, Savings, Spending, Tour } from './Dashboard'
import { DeleteDialog, Dialog, EntryForm, GoalForm } from './Forms'
import { History } from './History'
import type { Change } from './jar/motion'
import { SavingsJar3D } from './jar/SavingsJar3D'

type Modal =
  | { type: 'entry'; kind?: Kind; entry?: Entry; purchase?: string }
  | { type: 'delete'; entry: Entry }
  | { type: 'goal' | 'help' }
const Explore = lazy(() => import('./Explore'))
const pages = { Overview: House, History: ClockCounterClockwise, 'What if': Scales, Explore: Compass }
type Page = keyof typeof pages

export function App() {
  const [initial] = useState(readLedger)
  const [saved, setSaved] = useState(initial.ledger)
  const [demo, setDemo] = useState<Ledger | null>(null)
  const ledger = demo ?? saved
  const [profile, setProfile] = useState(readProfile)
  const [practice, setPractice] = useState(fresh)
  const active = demo ? practice : profile
  const [version, restart] = useState(0)
  const prior = useRef(active)
  const [badge, showBadge] = useState('')
  useEffect(() => {
    const earned = Object.keys(active.earned).filter((k) => !prior.current.earned[k])
    prior.current = active
    if (earned.length) showBadge(earned.map((k) => missions[+k][0]).join(' · '))
  }, [active])
  useEffect(() => {
    if (badge) {
      const t = setTimeout(() => showBadge(''), 2600)
      return () => clearTimeout(t)
    }
  }, [badge])
  function mark(action: string) {
    const update = demo ? setPractice : setProfile
    update((p) => award(p, ledger, today, action))
  }
  useEffect(() => {
    try {
      localStorage.setItem(profileKey, JSON.stringify(profile))
    } catch {
      setWarning('Badge progress could not be saved.')
    }
  }, [profile])
  useEffect(() => {
    mark('')
  }, [ledger])
  function dismiss() {
    setProfile((p) => ({ ...p, introduced: true }))
  }
  function switchDemo(open: boolean) {
    close()
    setChange(undefined)
    setNotice(undefined)
    setStep(-1)
    navigate('Overview')
    const example = open ? sample(today) : null
    setDemo(example)
    showBadge('')
    const practiceProfile = example ? award(fresh(), example, today) : fresh()
    prior.current = open ? practiceProfile : profile
    setPractice(practiceProfile)
    restart((n) => n + 1)
  }
  const [warning, setWarning] = useState(initial.error)
  const [step, setStep] = useState(-1)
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
      if (step >= 0) finishTour()
      setChange(undefined)
      setNotice(undefined)
    }
    setPage(next)
    window.scrollTo(0, 0)
  }

  function commit(next: Ledger, message?: string, added?: number) {
    if (!demo && !initial.error)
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
    if (demo) setDemo(next)
    else setSaved(next)
    setNotice(message ? { message: celebrate ? 'Goal reached' : message, miniJar, added } : undefined)
    close()
  }

  function finishTour() {
    setStep(-1)
    window.scrollTo(0, 0)
    if (demo) return
    dismiss()
    if (!saved.toured) {
      const next = { ...saved, toured: true }
      setSaved(next)
      if (!initial.error && !writeLedger(next)) setWarning('Tour preference could not be saved.')
    }
  }

  const actions = {
    entries,
    today,
    add: (kind?: Kind) => {
      if (step >= 0) finishTour()
      setModal({ type: 'entry', kind })
    },
    edit: (entry: Entry) => setModal({ type: 'entry', entry }),
    remove: (entry: Entry) => setModal({ type: 'delete', entry }),
    added: notice?.added,
  }

  return (
    <div data-tour={page === 'Overview' ? step : -1}>
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => navigate('Overview')}>
            <img src="./sprout.webp" alt="" />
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
                  <Icon weight={page === name ? 'bold' : 'regular'} />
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
              <Question />
            </button>
            <div className="quick">
              <button className="primary" onClick={() => actions.add('in')}>
                <ArrowDownLeft weight="bold" />
                Money in
              </button>
              <button className="secondary spend" onClick={() => actions.add('out')}>
                <ArrowUpRight weight="bold" />
                Money out
              </button>
            </div>
          </div>
        </div>
      </header>
      <main className="wrap" key={version}>
        {demo && (
          <div className="demo-bar">
            <b>Demo mode</b>
            <button onClick={() => switchDemo(true)}>Reset demo</button>
            <button onClick={() => switchDemo(false)}>Exit demo</button>
          </div>
        )}
        {warning && (
          <p className="warning" role="alert">
            {warning}
          </p>
        )}
        <div className="row heading">
          <h1>{page}</h1>
          {page === 'Overview' &&
          !demo &&
          step < 0 &&
          !saved.toured &&
          !profile.introduced &&
          !entries.length ? (
            <div className="welcome">
              <button className="link" onClick={() => setStep(0)}>
                Take tour
              </button>
              <button className="secondary" onClick={() => switchDemo(true)}>
                <Play weight="fill" />
                Try demo
              </button>
            </div>
          ) : (
            <span>
              <CalendarBlank />
              {prettyDate(today, true)}
            </span>
          )}
        </div>
        {page === 'Overview' ? (
          <>
            <Balance summary={summary} level={level} change={change} />
            {step >= 0 && !modal && (
              <Tour
                step={step}
                go={setStep}
                finish={finishTour}
                demo={() => {
                  finishTour()
                  switchDemo(true)
                }}
              />
            )}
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
        ) : page === 'Explore' ? (
          <Suspense fallback={<p>Opening Explore…</p>}>
            <Explore
              ledger={ledger}
              today={today}
              profile={active}
              mark={mark}
              demo={demo ? undefined : () => switchDemo(true)}
            />
          </Suspense>
        ) : page === 'History' ? (
          <History {...actions} />
        ) : (
          <Simulator
            onPrice={(n) => mark('price:' + n)}
            balance={summary.balance}
            goal={goal}
            today={today}
            setGoal={() => setModal({ type: 'goal' })}
            record={(purchase) => setModal({ type: 'entry', purchase })}
          />
        )}
      </main>
      {badge && (
        <div className="award" role="status">
          <Medal />
          Unlocked · {badge}
        </div>
      )}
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
          initialKind={modal.kind}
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
          <button className="secondary" onClick={() => switchDemo(!demo)}>
            {demo ? 'Exit demo' : 'Try demo'}
          </button>
          <p>
            Log pocket money and expenses with Money in or Money out. Edit or delete a transaction in History.
            This week includes today and the previous six days.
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
