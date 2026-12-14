import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowRight,
  BookOpen,
  Bus,
  Cookie,
  FilmSlate,
  Gift,
  HandCoins,
  MagnifyingGlass,
  Money,
  PencilSimple,
  Plus,
  Receipt,
  ShoppingBag,
  Trash,
  Wallet,
  DotsThree,
  type Icon,
} from '@phosphor-icons/react'
import {
  blankFilters,
  categories,
  history,
  money,
  prettyDate,
  weekStart,
  type Category,
  type Entry,
  totals,
  type Filters,
} from './finance'

const icons: Record<Category, Icon> = {
  'Pocket money': Wallet,
  Gift,
  Earnings: Money,
  'Other income': HandCoins,
  Snacks: Cookie,
  Travel: Bus,
  Books: BookOpen,
  Entertainment: FilmSlate,
  Shopping: ShoppingBag,
  'Other expenses': DotsThree,
}
export const colors: Record<Category, string> = {
  'Pocket money': 'var(--green)',
  Gift: 'var(--category-travel)',
  Earnings: 'var(--category-earnings)',
  'Other income': 'var(--category-income)',
  Snacks: 'var(--category-snacks)',
  Travel: 'var(--category-travel)',
  Books: 'var(--category-books)',
  Shopping: 'var(--green)',
  Entertainment: 'var(--category-entertainment)',
  'Other expenses': 'var(--category-other)',
}

type Props = {
  entries: Entry[]
  today: string
  add: () => void
  edit: (entry: Entry) => void
  remove: (entry: Entry) => void
  viewAll?: () => void
  added?: number
  initialFilters?: Filters
}

export function History({ entries, today, add, edit, remove, viewAll, added, initialFilters }: Props) {
  const [expanded, toggle] = useState(false)
  const [filter, setFilter] = useState(initialFilters ?? blankFilters)
  const filtered = history(entries, filter)
  const subtotal = viewAll ? null : totals(filtered)
  const invalid = filter.from && filter.to && filter.from > filter.to
  const current = viewAll ? filtered.slice(0, 5) : filtered
  const EmptyHeading = viewAll ? 'h3' : 'h2'
  const week = filter.from === weekStart(today) && filter.to === today

  return (
    <section className="panel activity">
      {viewAll ? (
        <div className="row">
          <h2>Recent activity</h2>
          <button className="link" onClick={viewAll}>
            View all <ArrowRight />
          </button>
        </div>
      ) : (
        <>
          <div className={expanded ? 'filters open' : 'filters'}>
            <label className="search">
              Search
              <span>
                <MagnifyingGlass />
                <input
                  type="search"
                  placeholder="Search category or note"
                  value={filter.search}
                  onChange={(e) => setFilter({ ...filter, search: e.target.value })}
                />
              </span>
            </label>
            <button className="secondary reveal" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
              Filters {Object.values({ ...filter, search: '' }).filter(Boolean).length || ''}
            </button>
            <label>
              Type
              <select
                value={filter.kind}
                onChange={(e) => setFilter({ ...filter, kind: e.target.value, category: '' })}
              >
                <option value="">All types</option>
                <option value="in">Money in</option>
                <option value="out">Money out</option>
              </select>
            </label>
            <label>
              Category
              <select
                value={filter.category}
                onChange={(e) => setFilter({ ...filter, category: e.target.value })}
              >
                <option value="">All categories</option>
                {Object.entries(categories)
                  .filter(([kind]) => !filter.kind || kind === filter.kind)
                  .flatMap(([, list]) => list)
                  .map((name) => (
                    <option key={name}>{name}</option>
                  ))}
              </select>
            </label>
            <label>
              From
              <input
                type="date"
                value={filter.from}
                onChange={(e) => setFilter({ ...filter, from: e.target.value })}
              />
            </label>
            <label>
              To
              <input
                type="date"
                value={filter.to}
                onChange={(e) => setFilter({ ...filter, to: e.target.value })}
              />
            </label>
          </div>
          <div className="filter-actions">
            <b aria-live="polite">
              {invalid ? 0 : filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
            </b>
            {subtotal && !invalid && (
              <span className="subtotals">
                {filter.category && <strong>{filter.category}</strong>}
                {filter.kind !== 'out' && (
                  <span>
                    In <b>{money(subtotal.received)}</b>
                  </span>
                )}
                {filter.kind !== 'in' && (
                  <span>
                    Out <b>{money(subtotal.spent)}</b>
                  </span>
                )}
              </span>
            )}
            <button
              className="secondary"
              aria-pressed={week}
              onClick={() =>
                setFilter({ ...filter, from: week ? '' : weekStart(today), to: week ? '' : today })
              }
            >
              This week
            </button>
            <button className="link" onClick={() => setFilter(blankFilters)}>
              Clear all
            </button>
          </div>
        </>
      )}
      {invalid ? (
        <p role="alert">The end date must be on or after the start date.</p>
      ) : !current.length ? (
        <div className="empty">
          <Receipt size={36} />
          <EmptyHeading>{entries.length ? 'No matching entries' : 'No entries yet'}</EmptyHeading>
          {entries.length ? (
            <button className="link" onClick={() => setFilter(blankFilters)}>
              Reset filters
            </button>
          ) : (
            <button className="link" onClick={() => add()}>
              <Plus />
              Add your first entry
            </button>
          )}
        </div>
      ) : (
        <ul className="entries">
          {current.map((e) => {
            const Symbol = icons[e.category]
            return (
              <motion.li
                key={e.id}
                initial={added === e.id ? { y: -7, opacity: 0.2 } : false}
                animate={{ y: 0, opacity: 1 }}
              >
                <span className="entry-symbol" style={{ color: colors[e.category] }}>
                  <Symbol />
                </span>
                <div className="entry-description">
                  <b>{e.category}</b>
                  <span>
                    {e.date === today ? 'Today' : prettyDate(e.date)}
                    {e.note && ' · ' + e.note}
                  </span>
                </div>
                <strong className={e.kind}>
                  {e.kind === 'in' ? '+' : '−'}
                  {money(e.amount)}
                </strong>
                <div className="entry-actions">
                  <button className="icon" aria-label={'Edit ' + e.category} onClick={() => edit(e)}>
                    <PencilSimple />
                  </button>
                  <button
                    className="icon delete"
                    aria-label={'Delete ' + e.category}
                    onClick={() => remove(e)}
                  >
                    <Trash />
                  </button>
                </div>
              </motion.li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
