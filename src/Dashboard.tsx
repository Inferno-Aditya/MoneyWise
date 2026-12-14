import { lazy, Suspense, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarBlank,
  ChartDonut,
  Flag,
  Lightbulb,
  PencilSimple,
  Plus,
  Target,
  ArrowRight,
  Scales,
} from '@phosphor-icons/react'
import {
  goalInsight,
  money,
  percentage,
  prettyDate,
  progress,
  spendingInsight,
  type Goal,
  type Category,
  type Summary,
} from './finance'
import { GoalArt } from './Illustrations'
import { SavingsJar3D } from './jar/SavingsJar3D'
import type { Change, Level } from './jar/motion'
import { colors } from './History'

const Donut = lazy(() => import('./Donut'))

export function Balance({ summary, level, change }: { summary: Summary; level: Level; change?: Change }) {
  const balance = money(summary.balance)
  return (
    <section className="hero" aria-label="Balance summary">
      <div aria-hidden="true" className="landscape" key={Math.floor(level.percent / 25)} />
      <SavingsJar3D level={level} change={change} />
      <div className="hero-text">
        <h2>Total balance</h2>
        <strong className={'balance' + (balance.length > 9 ? ' long' : '')}>{balance}</strong>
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

export { Tour } from './Tour'

type SavingsProps = {
  balance: number
  today: string
  goal: Goal | null
  edit: () => void
  preview: () => void
}
export function Savings({ balance, today, goal, edit, preview }: SavingsProps) {
  const reduce = useReducedMotion()
  const status = goal && progress(balance, goal, today)
  return (
    <section className="panel savings">
      <div className="row">
        <h2>
          <Target />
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
            <h3>What are you saving for?</h3>
            <p>Choose a target and date to see your daily amount. Until then the jar uses a ₹5,000 scale.</p>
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
              animate={{ scaleX: status.percent / 100 }}
              transition={{ duration: reduce ? 0 : 0.24 }}
            />
          </div>
          <div className="row progress">
            <span>{status.remaining ? money(status.remaining) + ' to go' : 'Target covered'}</span>
            <b>{percentage(status.percent)}</b>
          </div>
          <div className="card-foot">
            <p className="insight" aria-live="polite">
              <Flag />
              {goalInsight(balance, goal, today)}
            </p>
            <button className="link" onClick={preview}>
              <Scales />
              Try a purchase <ArrowRight />
            </button>
          </div>
        </>
      )}
    </section>
  )
}

export function Spending({
  summary,
  view,
  add,
}: {
  summary: Summary
  view: (c: Category) => void
  add: () => void
}) {
  const { spent, spending } = summary
  const [selected, select] = useState('')
  const [hovered, hover] = useState('')
  const active = spending.find((s) => s.category === selected)
  const shown = active ?? spending.find((s) => s.category === hovered)
  function choose(name: string) {
    hover('')
    select(selected === name ? '' : name)
  }
  const data = spending.map((s) => ({ ...s, fill: colors[s.category] }))
  return (
    <section className="panel spending">
      <div className="row">
        <h2>
          <ChartDonut />
          Spending by category
        </h2>
      </div>
      <div className="chart-body">
        <div className={'ring' + (!spent ? ' no-spend' : '')}>
          {!!spent && (
            <Suspense fallback={null}>
              <Donut data={data} choose={choose} hover={hover} />
            </Suspense>
          )}
          <div className="ring-text">
            <span>{shown?.category ?? 'Total spent'}</span>
            <b>{money(shown?.amount ?? spent)}</b>
          </div>
        </div>
        {spent ? (
          <div className="legend">
            {data.map((s) => (
              <button
                key={s.category}
                onClick={() => choose(s.category)}
                aria-pressed={active?.category === s.category}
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
            <p>Log a purchase to see your spending by category.</p>
            <button className="link" onClick={add}>
              <Plus />
              Add an expense
            </button>
          </div>
        )}
      </div>
      {!!spent && (
        <div className="card-foot">
          <p className="insight" aria-live="polite">
            <Lightbulb />
            {spendingInsight(summary)}
          </p>
          {active ? (
            <div className="row selection">
              <span aria-live="polite">
                {active.category} · {money(active.amount)} ({percentage(active.share)}) · {active.count}{' '}
                {active.count === 1 ? 'entry' : 'entries'}
              </span>
              <button className="link" onClick={() => view(active.category)}>
                View transactions <ArrowRight />
              </button>
            </div>
          ) : (
            <p className="fine">Select a category to see its transactions.</p>
          )}
        </div>
      )}
    </section>
  )
}
