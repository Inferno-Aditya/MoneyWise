import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowDownLeft, ArrowUpRight, X, Trash, Check } from '@phosphor-icons/react'
import {
  categories,
  money,
  parseAmount,
  validDate,
  type Entry,
  type Goal,
  type Kind,
  type Category,
} from './finance'

export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLInputElement>('form input')?.focus()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="dialog-title">
      <div className="row dialog-head">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}

export const amountError = 'Enter a positive amount with up to 9 digits and 2 decimal places.'
export function AmountField({
  value,
  change,
  error,
  label = 'Amount',
}: {
  value: string
  change: (s: string) => void
  error?: string
  label?: string
}) {
  return (
    <label>
      {label}
      <span className="amount-input">
        <b>₹</b>
        <input
          aria-label={label}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          required
          value={value}
          onChange={(e) => change(e.target.value)}
          aria-invalid={!!error}
        />
      </span>
      {error && <small role="alert">{error}</small>}
    </label>
  )
}

function DateField({
  label,
  value,
  change,
  error,
  min,
  max,
}: {
  label: string
  value: string
  change: (s: string) => void
  error?: string
  min?: string
  max?: string
}) {
  return (
    <label>
      {label}
      <input
        type="date"
        min={min}
        max={max}
        value={value}
        required
        onChange={(e) => change(e.target.value)}
        aria-invalid={!!error}
      />
      {error && <small role="alert">{error}</small>}
    </label>
  )
}

const examples: Record<Category, string> = {
  'Pocket money': 'Monthly allowance',
  Gift: 'Birthday gift',
  Earnings: 'Art sale',
  'Other income': 'Prize',
  Snacks: 'Canteen lunch',
  Travel: 'Bus fare',
  Books: 'Maths workbook',
  Entertainment: 'Movie ticket',
  Shopping: 'Pencil case',
  'Other expenses': 'Printing',
}

function focusInvalid(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
}

type Common = { today: string; close: () => void }
export function EntryForm({
  today,
  close,
  entry,
  save,
  initialKind,
  purchase,
  recent = [],
}: Common & {
  entry?: Entry
  save: (e: Omit<Entry, 'id'>) => void
  initialKind?: Kind
  purchase?: string
  recent?: Entry[]
}) {
  const [kind, setKind] = useState<Kind>(entry?.kind ?? (purchase ? 'out' : (initialKind ?? 'in')))
  const [amount, setAmount] = useState(entry ? String(entry.amount / 100) : (purchase ?? ''))
  const [category, setCategory] = useState<Category | ''>(entry?.category ?? '')
  const [date, setDate] = useState(entry?.date ?? today)
  const [note, setNote] = useState(entry?.note ?? '')
  const [check, setCheck] = useState(false)
  const paise = parseAmount(amount)
  const dateOK = validDate(date) && date <= today
  return (
    <Dialog title={entry ? 'Edit entry' : 'Add entry'} close={close}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          setCheck(true)
          if (paise && dateOK && category) save({ amount: paise, kind, category, date, note: note.trim() })
          else focusInvalid(e.currentTarget)
        }}
      >
        <div className="segment">
          {(['in', 'out'] as const).map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={kind === type}
              className={type}
              onClick={() => {
                if (kind !== type) {
                  setKind(type)
                  setCategory('')
                }
              }}
            >
              {type === 'in' ? <ArrowDownLeft /> : <ArrowUpRight />} Money {type}
            </button>
          ))}
        </div>
        {kind === 'out' && !entry && !purchase && recent.length > 0 && (
          <div className="recent" role="group" aria-label="Recent expenses">
            <span className="fine">Repeat an expense</span>
            <div>
              {recent.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setAmount(String(row.amount / 100))
                    setCategory(row.category)
                    setDate(today)
                    setNote(row.note)
                  }}
                >
                  <span>{row.category}</span> <b>{money(row.amount)}</b>
                </button>
              ))}
            </div>
          </div>
        )}
        <AmountField value={amount} change={setAmount} error={check && !paise ? amountError : ''} />
        <div className="form-pair">
          <label>
            Category
            <select
              required
              value={category}
              aria-invalid={check && !category}
              onChange={(e) => setCategory(e.target.value as Category)}
            >
              <option value="">Choose category</option>
              {categories[kind].map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            {check && !category && <small role="alert">Choose a category.</small>}
          </label>
          <DateField
            label="Date"
            value={date}
            change={setDate}
            max={today}
            error={check && !dateOK ? 'Use a valid date up to today.' : ''}
          />
        </div>
        <label>
          <span>
            Note <span className="muted">(optional)</span>
          </span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={100}
            placeholder={
              'e.g. ' + (category ? examples[category] : kind === 'in' ? 'Monthly allowance' : 'Bus fare')
            }
          />
        </label>
        <p className="fine">Use fictional entries only. Leave out personal details.</p>
        <button className="primary">
          <Check />
          {entry ? 'Save changes' : 'Save entry'}
        </button>
      </form>
    </Dialog>
  )
}

export function GoalForm({
  today,
  close,
  goal,
  save,
}: Common & { goal: Goal | null; save: (g: Goal) => void }) {
  const [name, setName] = useState(goal?.name ?? '')
  const [amount, setAmount] = useState(goal ? String(goal.amount / 100) : '')
  const [date, setDate] = useState(goal?.date ?? '')
  const [check, setCheck] = useState(false)
  const paise = parseAmount(amount)
  const dateOK = validDate(date) && date >= today
  return (
    <Dialog title={goal ? 'Edit savings goal' : 'Set savings goal'} close={close}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          setCheck(true)
          if (paise && dateOK) save({ name: name.trim() || 'My savings', amount: paise, date })
          else focusInvalid(e.currentTarget)
        }}
      >
        <label>
          What are you saving for?
          <input
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Headphones (optional)"
          />
        </label>
        <AmountField
          label="Target amount"
          value={amount}
          change={setAmount}
          error={check && !paise ? amountError : ''}
        />
        <DateField
          label="Target date"
          min={today}
          value={date}
          change={setDate}
          error={check && !dateOK ? 'Choose today or a future date.' : ''}
        />
        <p className="fine">Your current balance counts towards this goal.</p>
        <button className="primary">
          <Check />
          Save goal
        </button>
      </form>
    </Dialog>
  )
}

export function DeleteDialog({
  entry,
  close,
  remove,
}: {
  entry: Entry
  close: () => void
  remove: () => void
}) {
  return (
    <Dialog title="Delete this entry?" close={close}>
      <p>
        Remove {entry.category} ({money(entry.amount)}) from your history? This can’t be undone.
      </p>
      <div className="actions">
        <button className="secondary" onClick={close}>
          Cancel
        </button>
        <button className="danger" onClick={remove}>
          <Trash />
          Delete entry
        </button>
      </div>
    </Dialog>
  )
}
