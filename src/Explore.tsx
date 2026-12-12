import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ClockCounterClockwise,
  MagnifyingGlass,
  Medal,
  FilmSlate,
  ArrowRight,
  Star,
  Coins,
  Flag,
  Lightbulb,
  Books,
  Target,
  Trophy,
} from '@phosphor-icons/react'
import { LineChart, Line, ResponsiveContainer } from 'recharts'
import { money, prettyDate, progress, percentage, type Ledger } from './finance'
import { AnimatedMoney, SavingsJar3D } from './jar/SavingsJar3D'
import { timeline, detective, questions, monthData, missions, type Profile } from './discover'

type Props = { ledger: Ledger; today: string; profile: Profile; mark: (s: string) => void; demo?: () => void }
const tools = [
  ['Financial Time Machine', 'Replay every change in your balance.'],
  ['Spending Detective', 'Follow clues hidden in your expenses.'],
  ['MoneyWise Missions', 'Earn badges and test your money maths.'],
  ['MoneyWise Rewind', 'Turn a month of entries into a story.'],
]
const icons = [ClockCounterClockwise, MagnifyingGlass, Medal, FilmSlate]
export default function Explore(props: Props) {
  const [index, open] = useState(-1)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [index])
  const View = index < 0 ? undefined : [Machine, Detective, Missions, Rewind][index]
  return (
    <div className="explore">
      {View ? (
        <button className="link" onClick={() => open(-1)}>
          ← All experiences
        </button>
      ) : (
        <div className="row">
          <h2>Your money story</h2>
          {props.demo && (
            <button className="secondary" onClick={props.demo}>
              Try demo
            </button>
          )}
        </div>
      )}
      <motion.div
        key={index}
        initial={{ opacity: 0.4, y: 7 }}
        animate={{ opacity: 1, y: 0 }}
        className={View ? 'panel experience tone' + index : 'tiles'}
      >
        {View ? (
          <>
            <h2>{tools[index][0]}</h2>
            <View {...props} />
          </>
        ) : (
          tools.map(([name, copy], i) => {
            const Icon = icons[i]
            return (
              <button key={name} className={'tile tone' + i} onClick={() => open(i)}>
                <div className="art" aria-hidden="true">
                  <Star weight="fill" />
                  <Icon weight="duotone" />
                  <Star weight="fill" />
                </div>
                <div>
                  <h3>{name}</h3>
                  <p>{copy}</p>
                </div>
                <ArrowRight />
              </button>
            )
          })
        )}
      </motion.div>
    </div>
  )
}
function Empty({ demo }: { demo?: () => void }) {
  return (
    <div className="empty">
      <p>Add fictional entries to unlock this experience.</p>
      {demo && (
        <button className="secondary" onClick={demo}>
          Try demo
        </button>
      )}
    </div>
  )
}

function Machine({ ledger, today, mark, demo }: Props) {
  const frames = useMemo(() => timeline(ledger.entries), [ledger.entries])
  const [at, set] = useState(0),
    [playing, play] = useState(false),
    [speed, rate] = useState(1)
  const chart = useMemo(
    () => frames.map((f, i) => ({ balance: f.balance, shown: i <= at ? f.balance : null })),
    [frames, at],
  )
  const row = frames[at],
    last = frames.length - 1
  const balance = row?.balance ?? 0
  const pct = ledger.goal ? progress(balance, ledger.goal, today).percent : 0
  const [day, choose] = useState('')
  useEffect(() => {
    if (at > last) set(Math.max(0, last))
  }, [last, at])
  useEffect(() => {
    if (!playing) return
    if (at >= last) {
      play(false)
      mark('time')
      return
    }
    const timer = setTimeout(() => set(at + 1), 1600 / speed)
    return () => clearTimeout(timer)
  }, [playing, at, last, speed])
  if (!row) return <Empty demo={demo} />
  const date = day || row.entry.date
  function seek(i: number) {
    play(false)
    choose('')
    set(i)
  }
  return (
    <>
      <div className="past">
        <div>
          <p>
            {prettyDate(row.entry.date)} · Entry {at + 1} of {frames.length}
          </p>
          <h3>{money(balance)}</h3>
          <b>
            {row.entry.category} {row.entry.kind === 'in' ? '+' : '−'}
            {money(row.entry.amount)}
          </b>
          <p>
            In {money(row.received)} · Out {money(row.spent)}
          </p>
          <p>
            {ledger.goal
              ? percentage(pct) + ' of today’s ' + money(ledger.goal.amount) + ' goal'
              : 'No savings goal set'}
          </p>
        </div>
        <SavingsJar3D preview level={{ balance, percent: pct, target: ledger.goal?.amount ?? 0 }} />
      </div>
      <div className="plot" aria-label="Balance by transaction">
        <ResponsiveContainer width="100%" height={120}>
          <LineChart data={chart} margin={{ top: 12, right: 12, bottom: 12, left: 12 }}>
            <Line dataKey="balance" stroke="#a8d4bb" dot={{ r: 1.75 }} isAnimationActive={false} />

            <Line dataKey="shown" stroke="#096849" strokeWidth={3} dot={{ r: 3 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <input
        type="range"
        aria-label="Transaction timeline"
        min="0"
        max={last}
        value={at}
        onChange={(e) => seek(+e.target.value)}
      />
      <div className="row">
        <small>{prettyDate(frames[0].entry.date)}</small>
        <small>{prettyDate(frames[last].entry.date)}</small>
      </div>
      <div className="playbar">
        <button onClick={() => seek(0)}>Restart</button>
        <button disabled={!at} onClick={() => seek(at - 1)}>
          Previous
        </button>
        <button
          className="primary"
          onClick={() => {
            choose('')
            if (!playing && at === last) set(0)
            play(!playing)
          }}
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button disabled={at === last} onClick={() => seek(at + 1)}>
          Next
        </button>
        <select aria-label="Playback speed" value={speed} onChange={(e) => rate(+e.target.value)}>
          {[0.5, 1, 2].map((n) => (
            <option value={n} key={n}>
              {n}×
            </option>
          ))}
        </select>
      </div>
      <label>
        Inspect a date
        <input
          type="date"
          min={frames[0].entry.date}
          max={today}
          value={date}
          onChange={(e) => {
            const d = e.target.value
            if (!d) return
            choose(d)
            play(false)
            const num = frames.filter((f) => f.entry.date <= d).length
            set(Math.max(0, num - 1))
          }}
        />
      </label>
      {frames
        .filter((f) => f.entry.date === date)
        .map(({ entry: e }) => (
          <p key={e.id}>
            {e.category} · {e.kind === 'in' ? '+' : '−'}
            {money(e.amount)}
          </p>
        ))}
      {!frames.some((f) => f.entry.date === date) && <p>No entries on this date.</p>}
    </>
  )
}

function Detective({ ledger, today, mark, demo }: Props) {
  const findings = useMemo(() => detective(ledger.entries, today), [ledger.entries, today])
  if (!findings.length)
    return (
      <>
        <p>Record expenses to reveal clues.</p>
        <Empty demo={demo} />
      </>
    )
  return (
    <>
      <p>Open a clue to check the maths behind it.</p>
      {findings.map(({ id, title, why, rows }, i) => {
        const Icon = [MagnifyingGlass, Lightbulb, Coins][i % 3]
        return (
          <details
            key={id}
            onToggle={(e) => {
              if (e.currentTarget.open) mark('case:' + id)
            }}
          >
            <summary>
              <Icon weight="duotone" /> {title}
              <small>How did we find this?</small>
            </summary>
            <p>{why}</p>
            {rows.map((e) => (
              <p key={e.id}>
                {prettyDate(e.date)} · {e.category} · {money(e.amount)}
              </p>
            ))}
          </details>
        )
      })}
    </>
  )
}
const badges = [
  Star,
  Flag,
  Coins,
  ClockCounterClockwise,
  MagnifyingGlass,
  Books,
  Target,
  Trophy,
  Lightbulb,
  FilmSlate,
]
function Missions({ profile, mark, ledger, today }: Props) {
  const quiz = questions(ledger, today)
  const [index, select] = useState(0),
    [answer, set] = useState('')
  const q = quiz[index % quiz.length]
  return (
    <>
      <p>{Object.keys(profile.earned).length} of 10 badges collected</p>
      <progress max={10} value={Object.keys(profile.earned).length} aria-label="Badges earned" />
      <div className="badges">
        {missions.map(([name, copy], i) => {
          const Icon = badges[i],
            earned = profile.earned[i]
          return (
            <div key={name} className={earned ? 'won' : ''}>
              <Icon weight="duotone" />
              <b>{name}</b>
              <p>{copy}</p>
              <small>{earned ? 'Earned ' + prettyDate(earned) : 'Locked'}</small>
            </div>
          )
        })}
      </div>
      <h3>Money maths</h3>
      {q ? (
        <>
          <p>{q.text}</p>
          <div className="playbar">
            {q.options.map((option) => (
              <button
                key={option}
                className="secondary"
                aria-pressed={answer === option}
                onClick={() => {
                  set(option)
                  if (option === q.answer) mark('quiz:' + q.id)
                }}
              >
                {option}
              </button>
            ))}
          </div>
          {answer && (
            <p role="status">
              {answer === q.answer ? 'Correct! ' : 'Try again. '}
              {q.why}
            </p>
          )}
          <button
            className="link"
            onClick={() => {
              select(index + 1)
              set('')
            }}
          >
            Next question →
          </button>
        </>
      ) : (
        <p>Record your first entry to start a quiz.</p>
      )}
    </>
  )
}
function download(lines: string[]) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1200
  const pen = canvas.getContext('2d')!
  pen.fillStyle = '#103f34'
  pen.fillRect(0, 0, 1080, 1200)
  pen.fillStyle = '#e3fae9'
  pen.beginPath()
  pen.roundRect(48, 48, 984, 1104, 58)
  pen.fill()
  pen.fillStyle = '#125741'
  pen.font = 'bold 52px sans-serif'
  pen.fillText('MoneyWise   /   REWIND', 110, 168)
  lines.forEach((line, i) => {
    pen.font = i ? 'bold 45px sans-serif' : 'bold 70px sans-serif'
    pen.fillText(line, 110, 318 + i * 116, 860)
  })
  pen.font = '32px sans-serif'
  pen.fillText('Fictional data · Educational demo', 110, 1080)
  const a = document.createElement('a')
  a.download = 'MoneyWise-Rewind.png'
  a.href = canvas.toDataURL()
  a.click()
}
function Rewind({ ledger, profile, today, mark, demo }: Props) {
  const months = [...new Set(historyDates(ledger))].sort().reverse()
  const [choice, select] = useState(''),
    [i, set] = useState(0)
  const reduced = useReducedMotion()
  const [playing, play] = useState(!reduced)
  const start = useRef(0)
  const month = months.includes(choice) ? choice : months[0]
  const m = monthData(ledger.entries, month)
  const label = month
    ? new Date(month + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    : ''
  const earned = missions.filter((_, n) => profile.earned[n]?.startsWith(month))
  const top = m.spending[0]
  const lines = [
    label,
    'Money in   ' + money(m.received),
    'Money out   ' + money(m.spent),
    'Balance change   ' + money(m.balance),
    'Closing balance   ' + money(m.closing),
    'Top category   ' + (top?.category ?? 'None'),
    'Badges earned   ' + earned.length,
  ]
  const title = [
    'Your month in MoneyWise',
    'Money came in',
    'Where it went',
    'Your biggest discovery',
    'Your savings journey',
    'Badges earned',
    'Your monthly summary',
  ][i]
  function move(n: number) {
    set(Math.max(0, Math.min(n, 6)))
  }
  useEffect(() => {
    if (!month) return
    if (i === 6) {
      play(false)
      mark('rewind')
      return
    }
    if (!playing) return
    const t = setTimeout(() => set(i + 1), 4500)
    return () => clearTimeout(t)
  }, [i, playing, month])
  if (!month) return <Empty demo={demo} />
  return (
    <>
      <select
        aria-label="Rewind month"
        value={month}
        onChange={(e) => {
          select(e.target.value)
          set(0)
        }}
      >
        {months.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <div
        tabIndex={0}
        className="story"
        aria-label="Monthly story"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(i + 1)
          if (e.key === 'ArrowLeft') move(i - 1)
        }}
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - start.current
          if (Math.abs(dx) > 50) move(i - Math.sign(dx))
        }}
      >
        <progress value={i + 1} max="7" aria-label="Story progress" />
        <motion.div key={i + month} initial={{ opacity: 0.3, x: 16 }} animate={{ opacity: 1, x: 0 }}>
          <small>
            {label} · {i + 1} / 7
          </small>
          <h3>{title}</h3>
          {i === 0 && (
            <>
              <FilmSlate weight="duotone" />
              <p>{m.rows.length} entries. One month to remember.</p>
            </>
          )}
          {i === 1 && (
            <>
              <AnimatedMoney
                className="big"
                value={m.received}
                change={{
                  from: { balance: 0, percent: 0, target: 0 },
                  to: { balance: m.received, percent: 0, target: 0 },
                  celebrate: false,
                }}
              />
              {m.received > 0 &&
                Array.from({ length: 12 }, (_, n) => (
                  <i key={n} style={{ left: n * 8 + '%', animationDelay: n * 0.08 + 's' }}>
                    ₹
                  </i>
                ))}
            </>
          )}
          {i === 2 && (
            <>
              <b>{money(m.spent)} spent</b>
              {m.spending.map((s) => (
                <p key={s.category}>
                  {s.category} · {money(s.amount)}{' '}
                  <progress max="100" value={s.share} aria-label={s.category} />
                </p>
              ))}
            </>
          )}
          {i === 3 && (
            <p>
              {detective(m.rows, today).find((f) => !['week', 'average'].includes(f.id))?.title ??
                'No expenses recorded this month.'}
            </p>
          )}
          {i === 4 && (
            <>
              <SavingsJar3D
                preview
                level={level(m.closing)}
                change={{ from: level(m.opening), to: level(m.closing), celebrate: false }}
              />
              <p>
                {money(m.opening)} → {money(m.closing)}
              </p>
              <small>{ledger.goal ? 'Shown against your current target' : 'No target set'}</small>
            </>
          )}
          {i === 5 && (
            <>
              <Medal weight="duotone" />
              <p>{earned.map((b) => b[0]).join(' · ') || 'No badges recorded this month.'}</p>
            </>
          )}
          {i === 6 && (
            <>
              {lines.slice(1).map((line) => (
                <p key={line}>{line}</p>
              ))}
              <button className="secondary" onClick={() => download(lines)}>
                Download PNG
              </button>
            </>
          )}
        </motion.div>
      </div>
      <div className="playbar">
        <button disabled={!i} onClick={() => move(i - 1)}>
          Previous
        </button>
        <button
          className="primary"
          onClick={() => {
            if (i === 6) set(0)
            play(!playing)
          }}
        >
          {i === 6 ? 'Replay' : playing ? 'Pause' : 'Play'}
        </button>
        <button disabled={i === 6} onClick={() => move(i + 1)}>
          Next
        </button>
      </div>
    </>
  )
  function level(balance: number) {
    return {
      balance,
      target: ledger.goal?.amount ?? 0,
      percent: ledger.goal ? progress(balance, ledger.goal, today).percent : 0,
    }
  }
}
function historyDates(l: Ledger) {
  return l.entries.map((e) => e.date.slice(0, 7))
}
