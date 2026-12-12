import { lazy, Suspense, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowsLeftRight,
  CalendarBlank,
  ChartDonut,
  CheckCircle,
  Flag,
  Lightbulb,
  PencilSimple,
  Plus,
  Sparkle,
  Target,
  Wallet,
  ArrowRight,
  ArrowLeft,
  ShoppingCart,
} from '@phosphor-icons/react'
import {
  goalInsight,
  money,
  percentage,
  prettyDate,
  progress,
  spendingInsight,
  type Goal,
  type Summary,
} from './finance'
import { GoalArt, Landscape } from './Illustrations'
import { AnimatedMoney, SavingsJar3D } from './jar/SavingsJar3D'
import type { Change, Level } from './jar/motion'
import { colors } from './History'

const Donut = lazy(() => import('./Donut'))

export function Balance({ summary, level, change }: { summary: Summary; level: Level; change?: Change }) {
  const balance = money(summary.balance)
  return (
    <section className="hero" aria-label="Balance summary">
      <Landscape />
      <SavingsJar3D level={level} change={change} />
      <div className="hero-text">
        <h2>Total balance</h2>
        <AnimatedMoney
          value={summary.balance}
          change={change}
          className={'balance' + (balance.length > 9 ? ' long' : '')}
        />
        <div className="flow">
          <div>
            <span className="flow-icon in">
              <ArrowDownLeft weight="bold" />
            </span>
            <div>
              Money in<b>{money(summary.received)}</b>
            </div>
          </div>
          <div>
            <span className="flow-icon out">
              <ArrowUpRight weight="bold" />
            </span>
            <div>
              Money out<b>{money(summary.spent)}</b>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const guide = [
  {
    title: 'Meet your balance',
    copy: 'Money in minus money out. Watch your balance change with every entry.',
    icon: Wallet,
  },
  {
    title: 'Add your first entry',
    copy: 'Tap Add entry, choose money in or out, then enter the amount, category and date.',
    icon: ArrowsLeftRight,
  },
  {
    title: 'Fill your savings jar',
    copy: 'Set a savings goal and a target date. Your balance fills the jar as you get closer.',
    icon: Target,
  },
  {
    title: 'Try a purchase first',
    copy: 'Open What if to see how a purchase would change your goal without saving an entry.',
    icon: ShoppingCart,
  },
]

export function Tour({ step, go, finish }: { step: number; go: (n: number) => void; finish: () => void }) {
  const item = guide[step]
  const Icon = item.icon
  const last = step === guide.length - 1
  return (
    <aside className="tour" aria-label="Quick tour">
      <motion.div
        className="tour-icon"
        key={item.title}
        initial={{ scale: 0.8, rotate: -12 }}
        animate={{ scale: 1, rotate: 0 }}
      >
        <Icon size={30} weight="duotone" />
      </motion.div>
      <div aria-live="polite" aria-atomic="true">
        <motion.div key={step} initial={{ opacity: 0.2, x: 6 }} animate={{ opacity: 1, x: 0 }}>
          <div className="tour-label">
            Quick tour <span>{step + 1} of 4</span>
          </div>
          <h3>{item.title}</h3>
          <p>{item.copy}</p>
        </motion.div>
      </div>
      <div className="controls">
        <button className="link" onClick={finish}>
          Skip tour
        </button>
        {step > 0 && (
          <button className="icon" aria-label="Previous step" onClick={() => go(step - 1)}>
            <ArrowLeft />
          </button>
        )}
        <button className="primary" onClick={() => (last ? finish() : go(step + 1))}>
          {last ? 'Finish' : 'Next'}
          {last ? <CheckCircle /> : <ArrowRight />}
        </button>
      </div>
    </aside>
  )
}

type SavingsProps = { balance: number; today: string; goal: Goal | null; edit: () => void }
export function Savings({ balance, today, goal, edit }: SavingsProps) {
  const reduce = useReducedMotion()
  const status = goal && progress(balance, goal, today)
  return (
    <section className="panel savings">
      <div className="row">
        <h2>
          <Target weight="duotone" />
          Savings goal
        </h2>
        {goal && (
          <button className="link" onClick={edit}>
            <PencilSimple />
            Edit goal
          </button>
        )}
      </div>
      <div className="goal-body">
        {goal && status ? (
          <div>
            <h3>{goal.name}</h3>
            <p>
              <CalendarBlank />
              {prettyDate(goal.date)}
            </p>
            <b>
              {money(balance)} <span className="muted">of {money(goal.amount)}</span>
            </b>
          </div>
        ) : (
          <div>
            <h3>What’s on your wishlist?</h3>
            <p>Pick a target and watch your jar fill up.</p>
            <button className="secondary" onClick={edit}>
              <Plus />
              Set goal
            </button>
          </div>
        )}
        <GoalArt />
      </div>
      {status && (
        <>
          <div
            className="track"
            role="progressbar"
            aria-label="Savings progress"
            aria-valuenow={Number(status.percent.toFixed(2))}
          >
            <motion.div
              initial={false}
              animate={{ width: status.percent + '%' }}
              transition={{ duration: reduce ? 0 : 0.48 }}
            />
          </div>
          <div className="row progress">
            <span>{status.remaining ? money(status.remaining) + ' to go' : 'Goal reached!'}</span>
            <b>{percentage(status.percent)}</b>
          </div>
        </>
      )}
    </section>
  )
}

export function Insights({ summary, goal, today }: { summary: Summary; goal: Goal | null; today: string }) {
  return (
    <section className="panel insights">
      <h2>
        <Sparkle weight="duotone" />
        Smart insights
      </h2>
      <div aria-live="polite">
        <p>
          <span>
            <Flag weight="duotone" />
          </span>
          {goalInsight(summary.balance, goal, today)}
        </p>
        <p>
          <span>
            <Lightbulb weight="duotone" />
          </span>
          {spendingInsight(summary)}
        </p>
      </div>
    </section>
  )
}

export function Spending({ summary: { spent, spending } }: { summary: Summary }) {
  const [focus, setFocus] = useState('')
  const active = spending.find((s) => s.category === focus)
  const data = spending.map((s) => ({ ...s, fill: colors[s.category] }))
  return (
    <section className="panel spending">
      <div className="row">
        <h2>
          <ChartDonut weight="duotone" />
          Spending by category
        </h2>
      </div>
      <div className="chart-body">
        <div className={'ring' + (!spent ? ' no-spend' : '')}>
          {!!spent && (
            <Suspense fallback={null}>
              <Donut data={data} choose={setFocus} />
            </Suspense>
          )}
          <div className="ring-text">
            <span>{active?.category ?? 'Total spent'}</span>
            <b>{money(active?.amount ?? spent)}</b>
          </div>
        </div>
        {spent ? (
          <div className="legend">
            {data.map((s) => (
              <button
                key={s.category}
                onClick={() => setFocus(focus === s.category ? '' : s.category)}
                aria-pressed={focus === s.category}
              >
                <i style={{ background: s.fill }} />
                <span>{s.category}</span>
                <b>{percentage(s.share)}</b>
              </button>
            ))}
          </div>
        ) : (
          <div>
            <h3>No spending yet</h3>
            <p>Add a money out entry to see where your pocket money goes.</p>
          </div>
        )}
      </div>
    </section>
  )
}
