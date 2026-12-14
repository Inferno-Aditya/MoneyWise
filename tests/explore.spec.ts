import { test, expect } from '@playwright/test'
test('Explore keeps practice isolated, plays history and exports a monthly recap', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()

  const snapshot = () =>
    page.evaluate(() => [localStorage.getItem('moneywise.v1'), localStorage.getItem('moneywise.explore.v1')])
  const before = await snapshot()
  await click('Explore')
  await expect(page.getByRole('button', { name: 'Demo', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.tiles')).toBeVisible()
  const tile = async (i: number) => {
    await page.locator('.tile').nth(i).click()
    await expect(page.locator('.experience')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  const back = () => page.locator('.explore>.link').click()
  await tile(0)
  await page.getByRole('slider').fill('50')
  await page.getByLabel('Playback speed').selectOption('2')
  await click('Play')
  await expect(page.getByRole('slider')).toHaveValue('51')
  await click('Restart')
  await expect(page.getByRole('slider')).toHaveValue('0')
  await back()
  await tile(1)
  for (let i = 0; i < 3; i++) await page.locator('summary').nth(i).click()
  await back()
  await tile(2)
  await expect(page.locator('.won')).toContainText(['Time Traveller', 'Money Detective'])
  await page.locator('.playbar button').first().click()
  await expect(page.locator('.experience [role=status]')).toBeVisible()
  await back()
  await tile(3)
  await page.getByLabel('Rewind month').selectOption({ index: 1 })
  await page.locator('.story').press('ArrowRight')
  for (let i = 0; i < 5; i++) await click('Next')
  const download = page.waitForEvent('download')
  await click('Download PNG')
  const png = await download
  expect(png.suggestedFilename()).toBe('MoneyWise-Rewind.png')
  const chunks: Buffer[] = []
  for await (const chunk of await png.createReadStream()) chunks.push(chunk)
  const matches = await page.evaluate(async (data) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const bg = ctx.getImageData(100, 100, 1, 1).data
    return (
      'rgb(' + [...bg.slice(0, 3)].join(', ') + ')' ===
      getComputedStyle(document.querySelector('.experience')!).backgroundColor
    )
  }, Buffer.concat(chunks).toString('base64'))
  expect(matches).toBe(true)
  await click('My tracker')
  await expect(page.locator('.experience')).toContainText('Monthly Rewind')
  await click('Overview')
  await expect(page.locator('.balance')).toHaveText('₹0')
  expect(await snapshot()).toEqual(before)
  expect(errors).toEqual([])
})

test('demo opens in the requested Explore activity', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'My tracker' }).click()
  await page.getByRole('button', { name: 'Explore', exact: true }).click()
  await page.locator('.tile').first().click()
  await page.getByRole('button', { name: 'Try demo' }).click()
  await expect(page.getByRole('slider')).toBeVisible()
  await expect(page.locator('.experience')).toContainText('Entry 1 of 52')
})
