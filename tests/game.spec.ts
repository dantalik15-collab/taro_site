import { test, expect } from '@playwright/test'
import { deck, positions, detail } from '../src/reading.ts'

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 1024],
  [640, 320],
  [1366, 768],
  [1920, 1080],
  [2560, 1440],
]) {
  test('Play through at ' + width + '×' + height, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.locator('#audio').click()
    await expect(page.locator('#audio')).toHaveAccessibleName('Включить звук')
    await page.locator('#help').click()
    await expect(page.locator('#modal-title')).toHaveText('Как играть')
    await expect(page.locator('#content b')).toHaveText([...positions])
    await page.keyboard.press('Escape')
    await page.locator(width > 768 ? '#enter' : '#hut').click()
    await expect(page.locator('.back')).toHaveCount(3)
    await expect(page.locator('.caption')).toHaveText([...positions])
    const room = await page.locator('#room').boundingBox()
    expect(Math.abs(room!.x + room!.width / 2 - width / 2)).toBeLessThan(1)
    for (const [k, i] of [2, 0, 2, 1].entries()) {
      await expect(page.locator('#result')).toBeHidden()
      const card = page.locator('.card').nth(i)
      await card.focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('dialog')).toBeVisible()
      await expect(page.locator('.open')).toHaveCount([1, 2, 2, 3][k])
      const name = await card.locator('strong').innerText()
      const arcana = deck.find((c) => c.name === name)!
      await expect(page.locator('#modal-title')).toHaveText(name)
      await expect(page.locator('#content .label')).toHaveText(positions[i])
      await expect(page.locator('.meaning')).toHaveText(arcana.meaning)
      await expect(page.locator('.interpretation')).toHaveText(detail(arcana, i))
      await page.locator('#continue').click()
    }
    await expect(page.locator('.trio .tile')).toHaveCount(3)
    await expect(page.locator('.trio small')).toHaveText([...positions])
    await page.keyboard.press('Escape')
    const result = await page.locator('#result').boundingBox()
    const table = await page.locator('#table').boundingBox()
    expect(result!.y).toBeGreaterThanOrEqual(table!.y + table!.height - 1)
    await page.locator('#result').click()
    await page.locator('#continue').click()
    await expect(page.locator('.back')).toHaveCount(3)
    await expect(page.locator('#result')).toBeHidden()
    await page.locator('#leave').click()
    await expect(page.locator('#forest')).toBeVisible()
    expect(errors).toEqual([])
  })
}

test('Animated transition, quick clicks and rotation on a touch device', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
  await page.locator('#hut').tap()
  await expect(page.locator('#inside')).toBeVisible({ timeout: 15000 })
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForTimeout(1000)
  const room = await page.locator('#room').boundingBox()
  expect(Math.abs(room!.x + room!.width / 2 - 422)).toBeLessThan(1)
  await page.locator('.card').first().tap()
  await page.locator('.card').last().dispatchEvent('click')
  await expect(page.locator('dialog')).toBeVisible()
  await expect(page.locator('.open')).toHaveCount(1)
  await page.close()
})

test('All six reveal orders produce the same result without WebGL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(type: string, ...args: unknown[]) {
        if (type.includes('webgl')) return null
        return Reflect.apply(original, this, [type, ...args])
      },
    })
  })
  await page.goto('/')
  await page.locator('#audio').click()
  // Keep the deal identical while varying only the player's actions.
  await page.evaluate(() => {
    Math.random = () => 0.1
  })
  await page.locator('#enter').click()
  const results = new Set()
  for (const order of ['012', '021', '102', '120', '201', '210']) {
    for (const index of order) {
      await page.locator('.card').nth(Number(index)).click()
      await page.locator('#continue').click()
    }
    await expect(page.locator('.trio')).toBeVisible()
    results.add(await page.locator('#content').innerText())
    await page.locator('#continue').click()
  }
  expect(results.size).toBe(1)
})

test('The witch laughs, settles, grows angry once per new card and resets', async ({ page }) => {
  test.setTimeout(45000)
  await page.setViewportSize({ width: 800, height: 650 })
  await page.goto('/')
  await page.locator('#enter').click()
  const room = page.locator('#room')
  const portrait = page.locator('#portrait')
  await expect(room).toHaveAttribute('data-action', 'laugh')
  const frames = await page.locator('#laugh-poses').evaluate((stack) => {
    const animations = stack.getAnimations({ subtree: true })
    // Seek both within and between holds, without relying on renderer FPS.
    const layers = [stack, stack.querySelector('.grin')!, stack.querySelector('.fangs')!]
    const sample = [450, 810, 1030, 1300, 1900, 2120, 2500, 3400, 3640].map((time) => {
      for (const animation of animations) {
        animation.pause()
        animation.currentTime = time
      }
      return layers.map((layer) => Number(getComputedStyle(layer).opacity))
    })
    animations.forEach((animation) => animation.play())
    return sample
  })
  expect(frames).toEqual([
    [1, 0, 0],
    [1, 0, 0],
    [1, 0.5, 0],
    [1, 1, 0],
    [1, 1, 0],
    [1, 1, 0.5],
    [1, 1, 1],
    [1, 1, 1],
    [0.5, 1, 1],
  ])
  await expect(room).toHaveAttribute('data-action', 'idle', { timeout: 7000 })
  await expect(portrait).toHaveAttribute('data-cel', '0')
  await expect(page.locator('#laugh-poses')).toHaveCSS('opacity', '0')
  // Observe changes throughout an interval longer than the old 5.7 s blink
  // timer. A snapshot at the end would miss a short face swap.
  const changes = await page.locator('#hood').evaluate(async (head) => {
    let count = 0
    const observer = new MutationObserver((records) => {
      count += records.length
    })
    observer.observe(head, { attributes: true, childList: true, subtree: true })
    await new Promise((resolve) => setTimeout(resolve, 6200))
    observer.disconnect()
    return count + head.getAnimations({ subtree: true }).length
  })
  expect(changes).toBe(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [i, cel] of [
    [2, 8],
    [2, 8],
    [0, 9],
    [1, 11],
  ]) {
    await page.locator('.card').nth(i).click()
    await expect(portrait).toHaveAttribute('data-cel', String(cel))
    await page.locator('#continue').click()
    if (cel === 9) await expect(room).toHaveAttribute('data-action', 'warning')
  }
  await page.locator('#continue').click()
  await expect(room).toHaveAttribute('data-action', 'idle')
  await expect(portrait).toHaveAttribute('data-cel', '0')
})

for (const dismiss of ['continue', 'close', 'escape']) {
  test('Warning plays only after the second unique card closes via ' + dismiss, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // Record which decoded buffers actually start, including short plays.
    await page.addInitScript(() => {
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        const duration = this.buffer?.duration ?? 0
        if (duration > 4.25 && duration < 4.35) {
          const root = document.documentElement
          root.dataset.warnings = String(Number(root.dataset.warnings ?? 0) + 1)
        }
        return start.apply(this, args)
      }
    })
    await page.goto('/')
    await page.locator('#enter').click()
    const root = page.locator('html')
    const cards = page.locator('.card')
    await cards.nth(1).click()
    await page.locator('#continue').click()
    await cards.nth(1).click()
    await page.keyboard.press('Escape')
    await cards.nth(0).click()
    await expect(page.locator('dialog')).toBeVisible()
    await expect(root).not.toHaveAttribute('data-warnings', '1')
    if (dismiss === 'escape') await page.keyboard.press('Escape')
    else await page.locator('#' + dismiss).click()
    await expect(root).toHaveAttribute('data-warnings', '1')
    await expect(page.locator('#invitation')).toHaveText('Стой… подумай…')
    await cards.nth(0).click()
    await page.locator('#continue').click()
    await cards.nth(2).click()
    await page.locator('#continue').click()
    await expect(root).toHaveAttribute('data-warnings', '1')
  })
}
