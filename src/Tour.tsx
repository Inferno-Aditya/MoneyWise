import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
const steps = [
  ['.hero-text h2', 'Meet your balance', 'Money in minus money out gives you the amount available.'],
  [
    '.top .primary',
    'Make your first entry',
    'Log pocket money or an expense with a date, amount and category.',
  ],
  ['.hero .jar', 'Watch your jar', 'Coins move in and out as your balance changes against your target.'],
  ['.savings', 'Give your savings a goal', 'Choose an amount and a date for something on your wishlist.'],
  ['.spending', 'Follow the money', 'Select a category to find its share of your spending.'],
  ['.insights', 'Read your insights', 'See your daily savings gap and biggest spending category.'],
  ['nav button:nth-child(2)', 'Find any entry', 'Search, filter, edit or remove entries in History.'],
  [
    'nav button:nth-child(3)',
    'Try before you spend',
    'Compare your balance before and after a pretend purchase.',
  ],
  [
    'nav button:nth-child(4)',
    'Explore your story',
    'Replay your timeline, investigate spending, earn badges and rewind a month.',
  ],
  [
    '',
    'Ready to explore?',
    'Try two months of fictional entries, or continue with your own tracker. You can switch in Help.',
  ],
]
export function Tour({
  step,
  go,
  finish,
  demo,
}: {
  step: number
  go: (n: number) => void
  finish: () => void
  demo?: () => void
}) {
  const [selector, title, copy] = steps[step]
  const box = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const end = step === steps.length - 1
  useLayoutEffect(() => {
    const target = selector ? document.querySelector<HTMLElement>(selector) : null
    const card = box.current!,
      outline = ring.current!
    function position() {
      const w = innerWidth,
        h = innerHeight,
        b = card.offsetHeight
      const rect = target?.getBoundingClientRect()
      if (rect && step === 0) {
        const value = document.querySelector('.balance')!.getBoundingClientRect()
        rect.width = Math.min(value.width, 300)
        rect.height = value.bottom - rect.top
      }
      if (!rect) {
        card.style.left = (w - card.offsetWidth) / 2 + 'px'
        card.style.top = Math.max(8, (h - b) / 2) + 'px'
        return
      }
      const above = rect.top > h - rect.bottom
      const left = Math.max(
        10,
        Math.min(w - card.offsetWidth - 10, rect.left + rect.width / 2 - card.offsetWidth / 2),
      )
      const top = Math.max(8, Math.min(h - b - 8, above ? rect.top - b - 22 : rect.bottom + 22))
      Object.assign(card.style, { left: left + 'px', top: top + 'px' })
      card.dataset.side = above ? 'above' : 'below'
      card.style.setProperty(
        '--tip',
        Math.min(card.offsetWidth - 30, Math.max(30, rect.left + rect.width / 2 - left)) + 'px',
      )
      Object.assign(outline.style, {
        left: rect.left - 4 + 'px',
        top: rect.top - 4 + 'px',
        width: rect.width + 8 + 'px',
        height: rect.height + 8 + 'px',
      })
    }
    if (target && !target.closest('nav,header')) {
      const r = target.getBoundingClientRect()
      if (r.top < 75 || r.bottom > innerHeight - card.offsetHeight - 30) window.scrollBy(0, r.top - 84)
    }
    position()
    if (demo) card.focus({ preventScroll: true })
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(position) : null
    if (target) observer?.observe(target)
    observer?.observe(card)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position)
    }
  }, [step, selector])
  return createPortal(
    <div className={'guide-layer' + (end ? ' last' : '')}>
      <div ref={ring} className="spot" aria-hidden="true" />
      <div
        ref={box}
        tabIndex={-1}
        className="bubble"
        role="complementary"
        aria-label="Quick tour"
        onKeyDown={(e) => {
          if (e.key === 'Escape') finish()
          if (e.key === 'ArrowLeft' && step > 0) go(step - 1)
          if (e.key === 'ArrowRight' && !end) go(step + 1)
        }}
      >
        <div className="row">
          <img alt="" src="./sprout.svg" width="43" />
          <div aria-live="polite">
            <small>
              Quick tour · {step + 1} of {steps.length}
            </small>
            <h3>{title}</h3>
          </div>
        </div>
        <progress max={steps.length} value={step + 1} aria-label="Tour progress" />
        <p>{copy}</p>
        <div className="row">
          <button className="link" onClick={finish}>
            Skip tour
          </button>
          {step > 0 && (
            <button className="link" aria-label="Previous step" onClick={() => go(step - 1)}>
              Back
            </button>
          )}
          <button className="primary" onClick={() => (end ? finish() : go(step + 1))}>
            {end ? 'Finish' : 'Next'}
          </button>
        </div>
        {end && (
          <button className="secondary" onClick={demo}>
            Try demo
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}
