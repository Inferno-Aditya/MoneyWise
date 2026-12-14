import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { Simulator } from '../src/Simulator'
import { Tour } from '../src/Dashboard'
import { storageKey } from '../src/storage'

afterEach(cleanup)

it('keeps purchase previews separate and sends the value to the form only on request', async () => {
  const record = vi.fn()
  const user = userEvent.setup()
  render(
    <Simulator
      balance={150000}
      goal={{ amount: 200000, date: '2026-12-22', name: 'Headphones' }}
      today="2026-12-12"
      record={record}
      setGoal={vi.fn()}
    />,
  )
  await user.click(screen.getByRole('button', { name: '₹300' }))
  expect(screen.getByRole('row', { name: 'Goal progress 75% 60%' })).toBeVisible()
  expect(screen.getByRole('row', { name: 'Daily savings ₹50 ₹80' })).toBeVisible()
  expect(screen.getByRole('row', { name: 'Balance ₹1,500 ₹1,200' })).toBeVisible()
  expect(record).not.toHaveBeenCalled()
  expect(localStorage.getItem(storageKey)).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Record purchase' }))
  expect(record).toHaveBeenCalledWith('300')
  await user.click(screen.getByRole('button', { name: 'Reset' }))
  expect(screen.getByRole('button', { name: 'Record purchase' })).toBeDisabled()
})

it('provides keyboard accessible next and skip actions', async () => {
  const finish = vi.fn()
  const go = vi.fn()
  const user = userEvent.setup()
  render(<Tour step={0} go={go} finish={finish} />)
  await user.tab()
  expect(screen.getByRole('button', { name: 'Skip tour' })).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(finish).toHaveBeenCalledOnce()
  await user.tab()
  await user.keyboard('{Enter}')
  expect(go).toHaveBeenCalledWith(1)
})

it('explains covered, due, expired and negative projections without changing the goal', async () => {
  const props = { balance: 150000, today: '2026-12-12', record: vi.fn(), setGoal: vi.fn() }
  const goal = { name: 'Bicycle', amount: 110000, date: '2026-12-22' }
  const screenView = render(<Simulator {...props} goal={goal} />)
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: '₹300' }))
  expect(screen.getByText(/would still cover Bicycle/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: '₹500' }))
  expect(screenView.container.querySelector('.impact')).toHaveTextContent(
    'increase by ₹10 for the next 10 days',
  )
  screenView.rerender(<Simulator {...props} goal={{ ...goal, date: props.today }} />)
  expect(screen.getByText(/due today.*₹100 short/)).toBeVisible()
  screenView.rerender(<Simulator {...props} goal={{ ...goal, date: '2026-12-11' }} />)
  expect(screen.getByText(/date has passed.*₹100 short/)).toBeVisible()
  screenView.rerender(<Simulator {...props} balance={0} goal={null} />)
  expect(screen.getByText('₹500 below zero.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Set goal' }))
  expect(props.setGoal).toHaveBeenCalledOnce()
  expect(props.record).not.toHaveBeenCalled()
})
