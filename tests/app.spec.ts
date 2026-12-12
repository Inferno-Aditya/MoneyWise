import { test, expect, type Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const click = (page: Page, name: string) => button(page, name).click()
const dialog = (page: Page) => page.getByRole('dialog')
const amount = (page: Page) => dialog(page).getByLabel('Amount', { exact: true })
const noOverflow = async (page: Page) => {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= window.innerWidth &&
        [...document.querySelectorAll('dialog[open]')].every((d) => d.scrollWidth <= d.clientWidth),
    ),
  ).toBe(true)
}
const failures = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  failures.set(page, errors)
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.clock.setFixedTime(new Date('2026-12-12T08:00:00Z'))
  await page.goto('/')
  await expect(page.locator('.balance')).toHaveText('₹0')
  await noOverflow(page)
})
test.afterEach(async ({ page }) => {
  expect(failures.get(page)).toEqual([])
})

test('accessible dashboard, form, history and simulator', async ({ page }) => {
  async function scan() {
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.allSettled(document.getAnimations().map((animation) => animation.finished))
    })
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
  }
  await scan()
  await click(page, 'Money in')
  await scan()
  await click(page, 'Close')
  await click(page, 'History')
  await scan()
  await click(page, 'What if')
  await scan()
})

async function entry(page: Page, type: 'in' | 'out', category: string, value: string, note = '') {
  await click(page, 'Money ' + type)
  await expect(dialog(page).getByRole('button', { name: 'Money ' + type })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await amount(page).fill(value)
  await dialog(page).getByRole('combobox').selectOption(category)
  await dialog(page).getByLabel(/Note/).fill(note)
  await noOverflow(page)
  await click(page, 'Save entry')
  await expect(dialog(page)).toHaveCount(0)
}
async function setGoal(page: Page, date = '2027-01-01') {
  await click(page, 'Set goal')
  await page.getByPlaceholder(/Headphones/).fill('Headphones')
  await page.getByLabel('Target amount', { exact: true }).fill('2000')
  await page.getByLabel('Target date').fill(date)
  await click(page, 'Save goal')
}

test('walkthrough, skip, help and replay', async ({ page }) => {
  await click(page, 'Take tour')
  await click(page, 'Skip tour')
  await page.reload()
  await expect(button(page, 'Skip tour')).toHaveCount(0)
  await click(page, 'Help')
  await click(page, 'Replay tour')
  for (let i = 0; i < 9; i++) {
    await click(page, 'Next')
    await noOverflow(page)
  }
  await click(page, 'Previous step')
  await click(page, 'Next')
  await click(page, 'Finish')
  await page.reload()
  await expect(button(page, 'Next')).toHaveCount(0)
})

test('all six features, reopening and immediate recalculation', async ({ page }) => {
  await entry(page, 'in', 'Pocket money', '2000')
  await entry(page, 'out', 'Snacks', '450', 'Cookies')
  await entry(page, 'out', 'Travel', '250')
  await entry(page, 'out', 'Books', '200')
  await expect(page.locator('.balance')).toHaveText('₹1,100')
  await entry(page, 'out', 'Books', '100')
  await expect(page.getByText('Snacks are 45% of your spending.')).toBeVisible()
  await expect(page.locator('.recharts-pie-sector')).toHaveCount(3)
  await click(page, 'Snacks 45%')
  await expect(page.locator('.ring-text')).toContainText('₹450')
  await setGoal(page)
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
  await expect(page.locator('.insights')).toContainText('Save ₹50 a day')
  await page.reload()
  await expect(page.locator('.balance')).toHaveText('₹1,000')
  await expect(page.locator('.savings')).toContainText('Headphones')
  const other = await page.context().newPage()
  await other.goto('/')
  await expect(other.locator('.balance')).toHaveText('₹1,000')
  await other.close()
  await click(page, 'History')
  await noOverflow(page)
  await expect(page.getByRole('listitem').first()).toContainText('₹100')
  await page.getByRole('searchbox').fill('cook')
  if (await button(page, 'Filters').isVisible()) await click(page, 'Filters')
  await page.getByLabel('Type').selectOption('out')
  await page.getByLabel('Category').selectOption('Snacks')
  await page.getByLabel('From').fill('2026-12-12')
  await page.getByLabel('To', { exact: true }).fill('2026-12-12')
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await page.getByLabel('From').fill('2026-12-13')
  await expect(page.getByRole('alert')).toContainText('end date')
  await click(page, 'Clear all')
  await click(page, 'This week')
  await expect(page.getByLabel('From')).toHaveValue('2026-12-06')
  await click(page, 'Edit Travel')
  await amount(page).fill('350')
  await click(page, 'Save changes')
  await click(page, 'Overview')
  await expect(page.locator('.balance')).toHaveText('₹900')
  await expect(page.locator('.insights')).toContainText('Save ₹55 a day to reach your goal in 20 days.')
  await expect(page.locator('.insights')).toContainText('40.9%')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '45')
  await click(page, 'Delete Snacks')
  await click(page, 'Cancel')
  await click(page, 'Delete Snacks')
  await click(page, 'Delete entry')
  await expect(page.locator('.balance')).toHaveText('₹1,350')
  await expect(page.locator('.insights')).toContainText('Travel is 53.8%')
  await expect(page.locator('.recharts-pie-sector')).toHaveCount(2)
  await noOverflow(page)
})

test('reject invalid input and show large and negative balances', async ({ page }) => {
  await click(page, 'Money in')
  await click(page, 'Save entry')
  await expect(dialog(page).getByRole('alert')).toHaveCount(2)
  for (const s of ['-9', '0', '9.999', ' ', '2e3']) {
    await amount(page).fill(s)
    await expect(dialog(page).getByText(/positive amount/)).toBeVisible()
  }
  await dialog(page).getByLabel('Date').fill('2026-12-13')
  await expect(dialog(page).getByText(/valid date/)).toBeVisible()
  await page.keyboard.press('Escape')
  await entry(page, 'out', 'Entertainment', '999999999.99', 'x'.repeat(100))
  await expect(page.locator('.balance')).toHaveText('−₹99,99,99,999.99')
  await noOverflow(page)
  await setGoal(page, '2026-12-12')
  await expect(page.locator('.insights')).toContainText('due today')
  await noOverflow(page)
  await click(page, 'History')
  await noOverflow(page)
})

test('preview has no side effects, then explicitly save the purchase', async ({ page }) => {
  await entry(page, 'in', 'Gift', '1500')
  await expect
    .poll(async () => Number(await page.locator('main .jar').getAttribute('data-fill')))
    .toBeCloseTo(30, 5)
  await setGoal(page, '2026-12-22')
  const saved = () => page.evaluate(() => localStorage.getItem('moneywise.v1'))
  const before = await saved()
  await click(page, 'What if')
  await click(page, '₹300')
  await expect(page.getByRole('row', { name: 'Balance ₹1,500 ₹1,200' })).toBeVisible()
  await expect(page.getByRole('row', { name: 'Goal progress 75% 60%' })).toBeVisible()
  await expect(page.getByRole('row', { name: 'Daily savings ₹50 ₹80' })).toBeVisible()
  await noOverflow(page)
  await click(page, 'Record purchase')
  await expect(amount(page)).toHaveValue('300')
  await click(page, 'Close')
  expect(await saved()).toBe(before)
  await click(page, 'Record purchase')
  await dialog(page).getByRole('combobox').selectOption('Shopping')
  await click(page, 'Save entry')
  await expect(page.locator('.balance')).toHaveText('₹1,200')
  await expect(page.locator('.insights')).toContainText('Save ₹80 a day')
  await click(page, 'Edit goal')
  await page.getByLabel('Target amount', { exact: true }).fill('1000')
  await click(page, 'Save goal')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  await expect(page.locator('.insights')).toContainText('Goal reached!')
})
