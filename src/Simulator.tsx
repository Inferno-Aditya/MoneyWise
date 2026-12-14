import { jarLevel } from './jar/motion'
import { useEffect, useState } from 'react'
import { ArrowRight, ShoppingBag, Target } from '@phosphor-icons/react'
import { amountError, AmountField } from './Forms'
import { money, parseAmount, percentage, progress, type Goal } from './finance'
import { SavingsJar3D } from './jar/SavingsJar3D'

type Props = {
  onPrice?: (n: number) => void
  balance: number
  goal: Goal | null
  today: string
  setGoal: () => void
  record: (purchase: string) => void
}

function dailyText(value: ReturnType<typeof progress>) {
  if (value.daily !== null) return money(value.daily)
  return value.days < 0 ? 'Past due' : 'Due today'
}

type Progress = ReturnType<typeof progress>
function impact(before: Progress, after: Progress, name: string) {
  if (!after.remaining) return 'Your balance would still cover ' + name + '.'
  if (after.daily === null || before.daily === null) {
    return (
      (after.days < 0 ? 'The target date has passed. ' : 'Your goal is due today. ') +
      'You’d be ' +
      money(after.remaining) +
      ' short.'
    )
  }
  const difference = after.daily - before.daily
  if (!difference) return 'Your daily target would stay at ' + money(after.daily) + '.'
  return (
    <>
      Your daily savings target would increase by <b>{money(difference)}</b> for{' '}
      {after.days === 1 ? 'the next day' : 'the next ' + after.days + ' days'}.
    </>
  )
}

// All projections derive from the current ledger. Only the entry form can save a purchase.
export function Simulator({ onPrice, balance, goal, today, setGoal, record }: Props) {
  const [raw, setRaw] = useState('')
  const cost = parseAmount(raw)
  useEffect(() => {
    if (!cost) return
    const timer = setTimeout(() => onPrice?.(cost), 450)
    return () => clearTimeout(timer)
  }, [cost])
  const after = balance - (cost ?? 0)
  const beforeGoal = goal && progress(balance, goal, today)
  const afterGoal = goal && progress(after, goal, today)
  const short = cost && after < 0
  return (
    <div className="simulator">
      <section className="panel scenario">
        <h2>
          <ShoppingBag />
          Try a purchase
        </h2>
        <p>Try a price. Your entries stay the same until you save a purchase.</p>
        <AmountField
          label="Purchase price"
          value={raw}
          change={setRaw}
          error={raw && !cost ? amountError : ''}
        />
        <div className="prices">
          {[50, 100, 300, 500].map((price) => (
            <button
              className="secondary"
              key={price}
              aria-pressed={price * 100 === cost}
              onClick={() => setRaw(String(price))}
            >
              {money(price * 100)}
            </button>
          ))}
        </div>
        <div className="jar-preview">
          <SavingsJar3D preview level={jarLevel(after, goal?.amount)} />
          <div className="projection" aria-live="polite" aria-atomic="true">
            <span>Projected balance</span>
            <strong className={short ? 'out' : ''}>{money(after)}</strong>
            {!!short && <p className="out">{money(-after)} below zero.</p>}
            {goal && beforeGoal && afterGoal ? (
              <p className="impact">
                {cost
                  ? impact(beforeGoal, afterGoal, goal.name)
                  : 'Enter a price to see the effect on ' + goal.name + '.'}
              </p>
            ) : (
              <>
                <p>Set a goal to see how your daily savings would change.</p>
                <button className="link" onClick={setGoal}>
                  Set goal <ArrowRight />
                </button>
              </>
            )}
          </div>
        </div>
      </section>
      <section className="panel comparison">
        <h2>
          <Target />
          Purchase impact
        </h2>
        <div>
          <table>
            <thead>
              <tr>
                <th scope="col">Metric</th>
                <th scope="col">Now</th>
                <th scope="col">After</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Balance</th>
                <td>{money(balance)}</td>
                <td className={short ? 'out' : ''}>{money(after)}</td>
              </tr>
              {beforeGoal && afterGoal && (
                <>
                  <tr>
                    <th scope="row">Goal progress</th>
                    <td>{percentage(beforeGoal.percent)}</td>
                    <td>{percentage(afterGoal.percent)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Left to save</th>
                    <td>{money(beforeGoal.remaining)}</td>
                    <td>{money(afterGoal.remaining)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Daily savings</th>
                    <td>{dailyText(beforeGoal)}</td>
                    <td>{dailyText(afterGoal)}</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
          {goal && afterGoal && !!cost && afterGoal.remaining > 0 && (
            <p>
              You’d have {money(afterGoal.remaining)} left to save for {goal.name}.
            </p>
          )}
        </div>
        <div className="actions">
          <button className="link" disabled={!raw} onClick={() => setRaw('')}>
            Reset
          </button>
          <button className="primary" disabled={!cost} onClick={() => record(raw)}>
            Record purchase
            <ArrowRight />
          </button>
        </div>
      </section>
    </div>
  )
}
