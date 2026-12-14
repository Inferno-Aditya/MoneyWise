import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
const steps = [
  [
    '.hero-text h2',
    'Your balance',
    'Receive ₹500 and spend ₹60 on snacks. Your balance is ₹440, and the coins show how much you have.',
  ],
  [
    '.quick',
    'Record an entry',
    'Choose Money in for pocket money or Money out for a purchase. Correct entries in History.',
  ],
  [
    '.savings h2',
    'Set a goal',
    'For ₹2,000 headphones, a ₹1,500 balance leaves ₹500. With 10 days left, that’s ₹50 a day.',
  ],
  [
    '.spending h2',
    'Where did it go?',
    'Select a category like Snacks to see its share of spending. View transactions opens the entries behind it.',
  ],
  [
    'nav button:nth-child(3)',
    'Try a purchase',
    'Preview a ₹300 purchase to see how your goal changes. Only Save entry records it.',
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
      const top = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 64) + 18
      const r = target.getBoundingClientRect()
      if (r.top < top || r.bottom > innerHeight - card.offsetHeight - 30) window.scrollBy(0, r.top - top)
    }
    position()
    card.focus({ preventScroll: true })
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
    <div className="guide-layer">
      <div ref={ring} className="spot" aria-hidden="true" />
      <div
        ref={box}
        tabIndex={-1}
        className="bubble"
        role="dialog"
        aria-modal="true"
        aria-label="Quick tour"
        onKeyDown={(e) => {
          if (e.key === 'Tab') {
            const items = e.currentTarget.querySelectorAll('button')
            const first = items[0],
              last = items[items.length - 1]
            if (e.shiftKey && (e.target === first || e.target === e.currentTarget)) {
              e.preventDefault()
              last.focus()
            }
            if (!e.shiftKey && e.target === last) {
              e.preventDefault()
              first.focus()
            }
          }
          if (e.key === 'Escape') finish()
          if (e.key === 'ArrowLeft' && step > 0) go(step - 1)
          if (e.key === 'ArrowRight' && !end) go(step + 1)
        }}
      >
        <div className="row">
          <img alt="" src="./sprout.webp" width="36" height="36" />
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
        {end && demo && (
          <button className="secondary" onClick={demo}>
            Try demo
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}
