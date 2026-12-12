import { useEffect, useState } from 'react'
import { ArrowRight, ShoppingBag, Target } from '@phosphor-icons/react'
import { amountError, AmountField } from './Forms'
import { money, parseAmount, percentage, progress, type Goal } from './finance'
import { AnimatedMoney, SavingsJar3D } from './jar/SavingsJar3D'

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
          <ShoppingBag weight="duotone" />
          Try a purchase
        </h2>
        <p>See what changes before you spend. Nothing is saved until you confirm an entry.</p>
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
          <SavingsJar3D
            preview
            level={{ balance: after, percent: afterGoal?.percent ?? 0, target: goal?.amount ?? 0 }}
          />
          <div>
            <span>Projected balance</span>
            <AnimatedMoney className={short ? 'out' : ''} value={after} />
          </div>
        </div>
      </section>
      <section className="panel comparison">
        <h2>
          <Target weight="duotone" />
          Purchase impact
        </h2>
        <div aria-live="polite">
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
                <td>{money(after)}</td>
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
          {!!short && <p className="shortfall">Your balance would be {money(-after)} below zero.</p>}
          {!goal ? (
            <p>
              Set a savings goal to compare progress and daily savings.{' '}
              <button className="link" onClick={setGoal}>
                Set goal <ArrowRight />
              </button>
            </p>
          ) : (
            <p>
              {!cost
                ? 'Enter a price to preview your progress towards ' + goal.name + '.'
                : !afterGoal?.remaining
                  ? 'Your balance would still cover ' + goal.name + '.'
                  : 'You’d have ' + money(afterGoal.remaining) + ' left to save for ' + goal.name + '.'}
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
