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
