import { expect, test, type Page } from '@playwright/test'

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const jar = (page: Page) => page.locator('main .jar')
const errors = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  const messages: string[] = []
  errors.set(page, messages)
  page.on('pageerror', (error) => messages.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') messages.push(message.text())
  })
  await page.addInitScript(() => {
    if (localStorage.getItem('moneywise.v1')) return
    localStorage.setItem(
      'moneywise.v1',
      JSON.stringify({
        toured: true,
        entries: [{ id: 1, amount: 499000, category: 'Gift', note: '', date: '2026-01-01', kind: 'in' }],
        goal: { name: 'Headphones', date: '2030-12-20', amount: 1000000 },
      }),
    )
  })
})
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([])
})

async function checkFill(page: Page, pct: number) {
  await expect(jar(page)).toHaveAttribute('data-phase', 'idle')
  await expect.poll(async () => Number(await jar(page).getAttribute('data-fill'))).toBeCloseTo(pct, 8)
}
async function editGift(page: Page, value: string) {
  await press(page, 'Edit Gift')
  await page.getByLabel('Amount', { exact: true }).fill(value)
  await press(page, 'Save changes')
}

test('3D jar, tiny changes, completion and no replay after reopening', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(jar(page)).toHaveAttribute('data-renderer', 'webgl')
  await checkFill(page, 49.9)
  await editGift(page, '4990.01')
  await expect(jar(page).locator('.jar-effects b')).toHaveText('+₹0.01')
  await checkFill(page, 49.9001)
  await editGift(page, '3300')
  await expect(jar(page).locator('.jar-effects b')).toHaveText('−₹1,690.01')
  await checkFill(page, 33)
  await editGift(page, '10000')
  await expect(jar(page).locator('.jar-effects i')).toHaveCount(16)
  expect(await page.locator('.balance').innerText()).toBe('₹10,000')
  await checkFill(page, 100)
  await editGift(page, '10001')
  await expect(jar(page).locator('.jar-effects i')).toHaveCount(0)
  await expect(jar(page).locator('.jar-effects b')).toHaveText('+₹1')
  await checkFill(page, 100)
  await page.reload()
  await checkFill(page, 100)
  await expect(page.locator('.jar-effects')).toHaveCount(0)
  await expect(page.locator('.balance')).toHaveText('₹10,001')
})

test('rapid preview changes settle in the right direction and leave the ledger intact', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const read = () => page.evaluate(() => localStorage.getItem('moneywise.v1'))
  const saved = await read()
  await press(page, 'What if')
  await expect(jar(page)).toHaveAttribute('data-renderer', 'webgl')
  await press(page, '₹300')
  await expect(jar(page)).toHaveAttribute('data-phase', 'withdrawal')
  expect(await page.locator('.projection strong').innerText()).toBe('₹4,690')
  await press(page, '₹500')
  await press(page, '₹50')
  await page.getByLabel('Purchase price', { exact: true }).fill('4260')
  await checkFill(page, 7.3)
  await press(page, 'Reset')
  await expect(jar(page)).toHaveAttribute('data-phase', 'deposit')
  await checkFill(page, 49.9)
  expect(await read()).toEqual(saved)
})

test('SVG fallback and reduced motion still reflect current progress', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
  })
  await page.goto('/')
  await checkFill(page, 49.9)
  await expect(jar(page).locator('.jar-flat')).toBeVisible()
  await editGift(page, '6740')
  await checkFill(page, 67.4)
  await expect(jar(page).locator('.jar-effects')).toHaveCount(0)
  await expect(page.locator('.balance')).toHaveText('₹6,740')
})
