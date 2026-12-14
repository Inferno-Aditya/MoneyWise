import './explore.css'
import { missions, sample, award, fresh, profileKey, demoProfileKey, readProfile } from './discover'
import { useRef, lazy, Suspense, useEffect, useState } from 'react'
import {
  CalendarBlank,
  ArrowCounterClockwise,
  Wallet,
  Sparkle,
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
import {
  blankFilters,
  localDate,
  prettyDate,
  recentExpenses,
  totals,
  type Filters,
  type Kind,
  type Entry,
  type Ledger,
} from './finance'
import { demoKey, storageKey, readLedger, writeLedger } from './storage'
import { Appearance, useAppearance } from './Appearance'
import { Balance, Savings, Spending, Tour } from './Dashboard'
import { DeleteDialog, Dialog, EntryForm, GoalForm } from './Forms'
import { History } from './History'
import { jarLevel, type Change } from './jar/motion'
import { SavingsJar3D } from './jar/SavingsJar3D'

type Modal =
  | { type: 'entry'; kind?: Kind; entry?: Entry; purchase?: string }
  | { type: 'delete'; entry: Entry }
  | { type: 'goal' | 'help' | 'reset' }
const Explore = lazy(() => import('./Explore'))
const pages = { Overview: House, History: ClockCounterClockwise, 'What if': Scales, Explore: Compass }
type Page = keyof typeof pages

export function App() {
  const appearance = useAppearance()
  const [today, setToday] = useState(() => localDate())
  const [initial] = useState(() => {
    const tracker = readLedger()
    const example = readLedger(demoKey, sample(today))
    const personal = readProfile()
    const practice = readProfile(demoProfileKey)
    return { tracker, example, personal, practice }
  })
  const [saved, setSaved] = useState(initial.tracker.ledger)
  const [example, setExample] = useState(initial.example.ledger)
  const [demo, setDemo] = useState(() => !saved.entries.length && !saved.goal)
  const [profile, setProfile] = useState(initial.personal.profile)
  const [practice, setPractice] = useState(() => award(initial.practice.profile, example, today))
  const [demoError, setDemoError] = useState(initial.example.error)
  const [badgeError, setBadgeError] = useState(initial.practice.error)
  const ledger = demo ? example : saved
  const active = demo ? practice : profile
  const [version, restart] = useState(0)
  const prior = useRef(active)
  const [activity, setActivity] = useState(-1)
  const [historyFilters, setHistoryFilters] = useState(blankFilters)
  useEffect(() => {
    const earned = Object.keys(active.earned).filter((k) => !prior.current.earned[k])
    prior.current = active
    if (earned.length) {
      const badge = earned.map((k) => missions[+k][0]).join(' · ')
      setNotice((previous) => ({ ...previous, badge }))
    }
  }, [active])
  function mark(action: string) {
    const update = demo ? setPractice : setProfile
    update((p) => award(p, ledger, today, action))
  }
  // Each profile writes only after an actual change. Opening Demo never touches My tracker.
  const lastProfile = useRef(profile)
  const lastPractice = useRef<typeof practice | null>(practice)
  useEffect(() => {
    const previous = demo ? lastPractice : lastProfile
    if (previous.current === active || (demo ? badgeError : initial.personal.error)) return
    try {
      localStorage.setItem(demo ? demoProfileKey : profileKey, JSON.stringify(active))
      previous.current = active
    } catch {
      setWarning('Badge progress could not be saved.')
    }
  }, [active, demo, badgeError, initial, example])
  useEffect(() => {
    mark('')
  }, [ledger])
  function switchDemo(open: boolean) {
    close()
    setChange(undefined)
    setNotice(undefined)
    setStep(-1)
    setHistoryFilters(blankFilters)
    prior.current = open ? practice : profile
    setDemo(open)
    restart((n) => n + 1)
    window.scrollTo(0, 0)
  }
  function resetDemo() {
    const original = sample(today)
    const badges = award(fresh(), original, today)
    try {
      localStorage.removeItem(demoKey)
      localStorage.removeItem(demoProfileKey)
      setDemoError('')
      setBadgeError('')
      setWarning('')
    } catch {
      setWarning('The demo reset could not be saved. Check browser storage.')
    }
    switchDemo(true)
    prior.current = badges
    lastPractice.current = badges
    setExample(original)
    setPractice(badges)
  }
  const [warning, setWarning] = useState('')
  const storageWarning =
    initial.tracker.error && demoError && badgeError && initial.personal.error
      ? 'Browser storage is unavailable. Your changes will only last until you reload.'
      : [initial.tracker.error, initial.personal.error, demoError, badgeError, warning, appearance.error]
          .filter(Boolean)
          .join(' ')
  const [step, setStep] = useState(-1)
  const [page, setPage] = useState<Page>('Overview')
  const [modal, setModal] = useState<Modal | null>(null)
  const [notice, setNotice] = useState<{
    message?: string
    badge?: string
    added?: number
    miniJar?: boolean
  }>()
  const [change, setChange] = useState<Change>()
  const { entries, goal } = ledger
  const summary = totals(entries)
  const level = jarLevel(summary.balance, goal?.amount)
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

  function navigate(next: Page, filters: Filters = blankFilters) {
    if (next !== 'Explore') setActivity(-1)
    if (next === 'History' && next !== page) setHistoryFilters(filters)
    if (next !== page) {
      if (step >= 0) finishTour()
      setChange(undefined)
      setNotice(undefined)
    }
    setPage(next)
    if (next !== page)
      requestAnimationFrame(() => document.querySelector('h1')?.focus({ preventScroll: true }))
    window.scrollTo(0, 0)
  }

  function commit(next: Ledger, message?: string, added?: number) {
    if (!(demo ? demoError : initial.tracker.error))
      setWarning(
        writeLedger(next, demo ? demoKey : storageKey)
          ? ''
          : 'Storage is full or blocked. Changes may be lost on reload.',
      )
    const nextBalance = totals(next.entries).balance
    const celebrate = !!next.goal && nextBalance >= next.goal.amount && (!goal || level.percent < 100)
    const nextLevel = jarLevel(nextBalance, next.goal?.amount)
    const heroBottom = document.querySelector('.hero')?.getBoundingClientRect().bottom
    const miniJar = page === 'History' || (heroBottom !== undefined && heroBottom < 150)
    if (nextBalance !== summary.balance || nextLevel.target !== level.target) {
      setChange({
        from: level,
        to: nextLevel,
        celebrate,
      })
    } else setChange(undefined)
    if (demo) {
      // Store the starting badges too, even if the first edit drops progress below a milestone.
      lastPractice.current = null
      setExample(next)
    } else setSaved(next)
    setNotice(
      message ? { message: celebrate ? message + ' · Goal reached' : message, miniJar, added } : undefined,
    )
    close()
  }

  function finishTour() {
    setStep(-1)
    requestAnimationFrame(() => document.querySelector('h1')?.focus({ preventScroll: true }))
    window.scrollTo(0, 0)
    if (demo) return
    setProfile((p) => ({ ...p, introduced: true }))
    if (!saved.toured) {
      const next = { ...saved, toured: true }
      setSaved(next)
      if (!initial.tracker.error && !writeLedger(next)) setWarning('Tour preference could not be saved.')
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
    <div inert={step >= 0}>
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
        <div className="wrap mode-row">
          <div className="mode-switch" role="group" aria-label="Tracker mode">
            <button
              aria-pressed={demo}
              onClick={() => {
                if (!demo) switchDemo(true)
              }}
            >
              <Sparkle weight={demo ? 'fill' : 'regular'} />
              Demo
            </button>
            <button
              aria-pressed={!demo}
              onClick={() => {
                if (demo) switchDemo(false)
              }}
            >
              <Wallet weight={!demo ? 'fill' : 'regular'} />
              My tracker
            </button>
          </div>
          {demo && (
            <button className="link reset-demo" onClick={() => setModal({ type: 'reset' })}>
              Reset demo <ArrowCounterClockwise />
            </button>
          )}
        </div>
      </header>
      <main className="wrap" key={version}>
        {storageWarning && (
          <p className="warning" role="alert">
            {storageWarning}
          </p>
        )}
        <div className="row heading">
          <h1 tabIndex={-1}>{page}</h1>
          {page === 'Overview' &&
          !demo &&
          step < 0 &&
          !saved.toured &&
          !profile.introduced &&
          !entries.length &&
          !goal ? (
            <button className="link" onClick={() => setStep(0)}>
              Take tour
            </button>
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
                demo={
                  demo
                    ? undefined
                    : () => {
                        finishTour()
                        switchDemo(true)
                      }
                }
              />
            )}
            <div className="grid">
              <Savings
                balance={summary.balance}
                today={today}
                goal={goal}
                edit={() => setModal({ type: 'goal' })}
                preview={() => navigate('What if')}
              />
              <Spending
                summary={summary}
                add={() => actions.add('out')}
                view={(category) => navigate('History', { ...blankFilters, kind: 'out', category })}
              />
              <History {...actions} viewAll={() => navigate('History')} />
            </div>
          </>
        ) : page === 'Explore' ? (
          <Suspense fallback={<p>Opening Explore…</p>}>
            <Explore
              index={activity}
              open={setActivity}
              ledger={ledger}
              today={today}
              profile={active}
              mark={mark}
              demo={demo ? undefined : () => switchDemo(true)}
            />
          </Suspense>
        ) : page === 'History' ? (
          <History {...actions} initialFilters={historyFilters} />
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
      <footer className="wrap">
        <ShieldCheck />
        {demo
          ? 'Demo uses fictional data. Changes are saved separately in this browser.'
          : 'Stored in this browser only. Use fictional entries for practice.'}
      </footer>
      {notice && (
        <div role="status" className="notice">
          {notice.miniJar && change && <SavingsJar3D level={level} change={change} />}
          {notice.message ? <CheckCircle weight="fill" /> : <Medal />}
          <div>
            {notice.message}
            {notice.badge && <span>Unlocked · {notice.badge}</span>}
          </div>
        </div>
      )}
      {modal?.type === 'entry' && (
        <EntryForm
          close={close}
          today={today}
          entry={modal.entry}
          recent={modal.entry || modal.purchase ? [] : recentExpenses(entries)}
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
      {modal?.type === 'reset' && (
        <Dialog title="Reset demo?" close={close}>
          <p>
            Restore the 52 example entries, headphones goal and starting badges. This removes your demo
            changes and leaves My tracker untouched.
          </p>
          <div className="actions">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button className="danger" onClick={resetDemo}>
              Reset demo
            </button>
          </div>
        </Dialog>
      )}
      {modal?.type === 'help' && (
        <Dialog title="Help" close={close}>
          <Appearance {...appearance} />
          <p>
            Demo and My tracker save separately in this browser. MoneyWise opens My tracker when it has an
            entry or goal. Otherwise it opens Demo.
          </p>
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
