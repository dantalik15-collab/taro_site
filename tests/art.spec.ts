import { test, expect, type Page } from '@playwright/test'

async function checkTextures(page: Page, height: 1080 | 1440) {
  const width = height === 1080 ? 1920 : 2560
  const face = height === 1080 ? 390 : 520
  for (const [id, name, w, h] of [
    ['wood', 'forest', width, height],
    ['room', 'room', width, height],
    ['portrait', 'witch', face * 4, face * 3],
  ] as const) {
    const layer = page.locator('#' + id)
    await expect(layer).toHaveCSS('background-image', new RegExp(name + '-' + height + '\\.webp'))
    const size = await layer.evaluate(async (el) => {
      const image = new Image()
      image.src = getComputedStyle(el).backgroundImage.slice(5, -2)
      await image.decode()
      return [image.naturalWidth, image.naturalHeight]
    })
    expect(size).toEqual([w, h])
  }
}

for (const height of [1080, 1440] as const) {
  test('Load only the ' + height + 'p set at 125% display scaling', async ({ browser }) => {
    const page = await browser.newPage({
      viewport: { width: height === 1080 ? 1536 : 2048, height: height / 1.25 },
      deviceScaleFactor: 1.25,
      reducedMotion: 'reduce',
    })
    const art: string[] = []
    page.on('request', (r) => {
      if (r.url().endsWith('.webp')) art.push(r.url())
    })
    await page.goto('/')
    await checkTextures(page, height)
    await page.locator('#enter').click()
    await expect(page.locator('.back')).toHaveCount(3)
    expect(art.some((url) => url.includes(height === 1080 ? '-1440.' : '-1080.'))).toBe(false)
    await page.close()
  })
}

test('Keep reading and expression when changing resolution', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto('/')
  await checkTextures(page, 1080)
  await page.locator('#enter').click()
  await page.locator('.card').first().click()
  await expect(page.locator('dialog')).toBeVisible()
  const name = await page.locator('#modal-title').innerText()
  await page.setViewportSize({ width: 2560, height: 1440 })
  await checkTextures(page, 1440)
  await expect(page.locator('#modal-title')).toHaveText(name)
  await page.locator('#continue').click()
  await page.setViewportSize({ width: 1920, height: 1080 })
  await checkTextures(page, 1080)
  await expect(page.locator('.open')).toHaveCount(1)
  await expect(page.locator('#portrait')).toHaveAttribute('data-cel', '8')
})

test('Fall back to Full HD if a 2K texture fails', async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  await page.route('**/room-1440.webp', (route) => route.abort())
  await page.goto('/')
  await checkTextures(page, 1080)
})
