import { test, expect, type Page } from '@playwright/test'

// Console errors / page errors fail the test. Known third-party deprecation warnings are not errors.
function watch(page: Page) {
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
  page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()))
  return errors
}
async function open(page: Page, path = '') {
  await page.goto(path)
  await expect(page.getByTestId('loader')).toHaveCount(0, { timeout: 90_000 })
  // the GLB must have produced the skin mesh plus organs in the three.js scene
  await expect.poll(() => page.evaluate(() => {
    const a = (window as unknown as { __atlas?: { scene: { traverse: (f: (o: { isMesh?: boolean; name: string }) => void) => void } } }).__atlas
    let n = 0, skin = false
    a?.scene.traverse((o) => { if (o.isMesh) { n++; if (o.name === 'skin') skin = true } })
    return skin && n > 15
  }), { timeout: 60_000 }).toBe(true)
}
async function noOverflow(page: Page) {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight }))
  expect(o.sw).toBeLessThanOrEqual(o.cw)
  expect(o.sh).toBeLessThanOrEqual(o.ch)
}
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 760
async function openSheet(page: Page) {
  if (!isMobile(page)) return
  const panel = page.getByTestId('panel')
  if (!(await panel.evaluate((e) => e.classList.contains('open')))) await page.locator('.sheet-handle').click()
  await expect(panel).toHaveClass(/open/)
}

test('atlas: loads, layers toggle, disclaimer, no overflow', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await expect(page.getByTestId('disclaimer')).toContainText('學習用，非醫療建議')
  await openSheet(page)
  for (const k of ['skin', 'zang', 'fu', 'other', 'm12', 'm8', 'chakras', 'sanjiao', 'labels']) {
    const b = page.getByTestId('layer-' + k)
    const before = await b.getAttribute('aria-pressed')
    await b.click()
    await expect(b).not.toHaveAttribute('aria-pressed', before ?? '')
    await b.click()
    await expect(b).toHaveAttribute('aria-pressed', before ?? '')
  }
  await noOverflow(page)
  expect(errors).toEqual([])
})

test('organ: tap on the 3D heart opens its card', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  // project the heart centre to the screen and tap it (skin is click-through)
  await page.waitForTimeout(1500)
  const pt = await page.evaluate(() => {
    const a = (window as unknown as { __atlas: { scene: any; camera: any } }).__atlas
    const heart = a.scene.getObjectByName('heart')
    heart.geometry.computeBoundingBox()
    const box = new heart.geometry.boundingBox.constructor().setFromObject(heart)
    const c = box.getCenter(new heart.position.constructor()).project(a.camera)
    return { x: (c.x * 0.5 + 0.5) * innerWidth, y: (-c.y * 0.5 + 0.5) * innerHeight }
  })
  await page.mouse.click(pt.x, pt.y)
  const card = page.getByTestId('info-card')
  await expect(card).toBeVisible()
  await expect(card).toContainText('心')
  await page.getByTestId('card-close').click()
  await expect(card).toHaveCount(0)
  // list selection works too
  await openSheet(page)
  await page.getByTestId('organ-liver').click()
  await expect(page.getByTestId('info-card').last()).toContainText('肝')
  expect(errors).toEqual([])
})

test('chakras: cards open with sources and confidence; unconfirmed are not drawn', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  for (const id of ['wushi', 'wuming', 'mingse', 'mingxin', 'zhihui', 'chanxin', 'ruyi', 'fayan']) {
    await expect(page.getByTestId('chakra-label-' + id)).toBeAttached()
  }
  await expect(page.getByTestId('chakra-label-jixiang')).toHaveCount(0)
  await expect(page.getByTestId('chakra-label-erkong')).toHaveCount(0)
  await page.getByTestId('chakra-label-mingse').click()
  const card = page.getByTestId('info-card')
  await expect(card).toContainText('名色')
  await expect(card).toContainText('把握度')
  await page.getByTestId('more-toggle').click()
  await expect(card).toContainText(/出處|來源/)
  await page.getByTestId('card-close').click()
  // unconfirmed chakra still has a card (listed as 待確認) via the list
  await openSheet(page)
  await page.getByTestId('list-tab-chakra').click()
  await page.getByTestId('chakra-jixiang').click()
  await expect(page.getByTestId('info-card').last()).toContainText('待確認')
  expect(errors).toEqual([])
})

test('meridians: selecting a meridian shows its card and points', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await openSheet(page)
  await page.getByTestId('list-tab-meridian').click()
  await page.getByTestId('meridian-ST').click()
  await expect(page.getByTestId('info-card').last()).toContainText('足陽明胃經')
  await expect(page.locator('.tag.pt-label').first()).toBeAttached()
  expect(errors).toEqual([])
})

test('meditation: runs, steps, timer counts', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await page.getByTestId('mode-meditate').click()
  await page.getByTestId('med-start').click()
  await expect(page.getByTestId('med-focus')).toBeVisible()
  const t0 = await page.getByTestId('med-timer').innerText()
  await expect.poll(() => page.getByTestId('med-timer').innerText(), { timeout: 20_000 }).not.toBe(t0)
  await page.getByTestId('med-pause').click()
  await page.getByTestId('med-stop').click()
  await noOverflow(page)
  expect(errors).toEqual([])
})

test('micro: zooms down to the telomere at ~0.1 nm', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await page.getByTestId('mode-micro').click()
  await expect(page.getByTestId('micro-hud')).toBeVisible()
  await expect(page.getByTestId('micro-level')).toContainText('人體')
  for (let i = 0; i < 21; i++) await page.getByTestId('micro-in').click()
  await expect(page.getByTestId('micro-level')).toContainText('TTAGGG', { timeout: 30_000 })
  await expect(page.getByTestId('micro-scale')).toContainText(/pm|nm/)
  await page.getByTestId('micro-reset').click()
  await expect(page.getByTestId('micro-level')).toContainText('人體', { timeout: 30_000 })
  await noOverflow(page)
  expect(errors).toEqual([])
})

test('about: credits, exact BodyParts3D line, limits', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await page.getByTestId('about-open').click()
  await expect(page.getByTestId('bp3d-line')).toHaveText('BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International')
  const about = page.getByTestId('about')
  await expect(about).toContainText('CC BY-SA')
  await expect(about).toContainText('甲狀腺')
  await expect(about).toContainText('男性')
  await expect(about).toContainText('three.js')
  await page.getByTestId('about-close').click()
  await expect(about).toHaveCount(0)
  expect(errors).toEqual([])
})
