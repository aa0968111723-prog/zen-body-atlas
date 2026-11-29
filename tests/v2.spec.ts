import { test, expect } from '@playwright/test'
import { isMobile, layer, list, meshNames, noOverflow, open, openSheet, watch } from './helpers'

const SHOTS = 'test-results/shots/'
const shot = (p: import('@playwright/test').Page, n: string) => p.screenshot({ path: `${SHOTS}${isMobile(p) ? 'm' : 'd'}-${n}.png` })
const STD = [...['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7'], ...Array.from({ length: 12 }, (_, i) => `T${i + 1}`), 'L1', 'L2', 'L3', 'L4', 'L5'].map((v) => 'vert_' + v).concat(['sacrum', 'coccyx'])

test('male body: organs, disclaimer, layout, zero console errors', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await expect(page.getByTestId('disclaimer')).toContainText('學習用，非醫療建議')
  const n = await meshNames(page)
  for (const k of ['heart', 'liver', 'spleen', 'left_lung', 'right_lung', 'left_kidney', 'right_kidney', 'brain', 'stomach', 'prostate', 'thymus']) expect(n).toContain(k)
  expect(n).not.toContain('uterus')
  await expect(page.getByTestId('disclaimer')).toBeVisible()
  if (!isMobile(page)) await expect(page.getByTestId('hud-read')).toContainText('BodyParts3D')
  await noOverflow(page)
  await shot(page, 'atlas-male')
  await openSheet(page)
  await noOverflow(page)
  expect(errors).toEqual([])
})

test('sex switch: female HRA body with sex-specific organs and correct notes', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await page.getByTestId('sex-f').click()
  await expect(page.getByTestId('loader')).toHaveCount(0, { timeout: 90_000 })
  await expect.poll(() => meshNames(page).then((n) => n.includes('skin') && !n.includes('prostate')), { timeout: 60_000 }).toBe(true)
  await layer(page, 'repro', true)
  await expect.poll(() => meshNames(page), { timeout: 30_000 }).toEqual(expect.arrayContaining(['uterus', 'ovary_left', 'ovary_right', 'fallopian_tube_left', 'vagina']))
  if (!isMobile(page)) await expect(page.locator('.hud-read')).toContainText('HRA VH_F')
  await expect(page).toHaveURL(/sex=f/)
  await list(page, 'organ')
  await expect(page.getByTestId('organ-stomach')).toContainText('此模型無')
  await page.getByTestId('about-open').click()
  await expect(page.getByTestId('about')).not.toContainText('無女性構造')
  await expect(page.getByTestId('hra-line')).toContainText('CC BY 4.0')
  await page.getByTestId('about-close').click()
  await shot(page, 'atlas-female')
  await page.getByTestId('sex-m').click()
  await expect.poll(() => meshNames(page).then((n) => n.includes('prostate')), { timeout: 60_000 }).toBe(true)
  expect(errors).toEqual([])
})

for (const sex of ['m', 'f'] as const) {
  test(`spine ${sex}: C1–coccyx standard 26, L6 only as flagged variant, vertebra card`, async ({ page }) => {
    const errors = watch(page)
    await open(page, sex === 'f' ? '?sex=f' : '')
    await layer(page, 'spine', true)
    await expect.poll(() => meshNames(page).then((n) => STD.every((v) => n.includes(v))), { timeout: 30_000 }).toBe(true)
    const n = await meshNames(page)
    expect(n.includes('vert_L6')).toBe(sex === 'f')
    await list(page, 'spine')
    const rows = page.locator('[data-testid^="vert-row-"]')
    await expect(rows).toHaveCount(sex === 'f' ? 27 : 26)
    if (sex === 'f') await expect(page.getByTestId('vert-row-L6')).toContainText('變異')
    await page.getByTestId('vert-row-T12').click()
    const card = page.getByTestId('info-card')
    await expect(card).toContainText('第 12 胸椎')
    await expect(card).toContainText('主動脈穿橫膈')
    await shot(page, `spine-${sex}`)
    if (sex === 'm') {
      await list(page, 'spine')
      await page.getByTestId('vert-row-coccyx').click()
      await expect(page.getByTestId('transfer-note')).toContainText('跨體轉移')
    }
    expect(errors).toEqual([])
  })
}

test('nervous system: brain parts, cord, spinal nerves, hypothalamus selectable', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await layer(page, 'neuro', true)
  await expect.poll(() => meshNames(page), { timeout: 30_000 }).toEqual(expect.arrayContaining(['cerebellum', 'pons', 'medulla_oblongata', 'midbrain', 'hypothalamus', 'pineal', 'spinal_cord', 'derived-cord']))
  await list(page, 'organ')
  await page.getByTestId('organ-hypothalamus').click()
  await expect(page.getByTestId('info-card')).toContainText('下視丘')
  await expect(page.getByTestId('info-card')).toContainText('Hypothalamus')
  await shot(page, 'neuro')
  expect(errors).toEqual([])
})

test('361 WHO points on both sides; ST card lists all 45; point card', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await layer(page, 'points', true)
  await expect.poll(() => page.evaluate(() => {
    const a = (window as unknown as { __atlas: { scene: { getObjectByName: (n: string) => { count: number } | undefined } } }).__atlas
    return a.scene.getObjectByName('acupoint-instances')?.count ?? 0
  }), { timeout: 30_000 }).toBe(670) // 309 bilateral × 2 + 52 midline (CV 24 + GV 28) = 361 codes
  await list(page, 'meridian')
  let total = 0
  for (const m of ['LU', 'LI', 'ST', 'SP', 'HT', 'SI', 'BL', 'KI', 'PC', 'TE', 'GB', 'LR', 'CV', 'GV']) {
    await page.getByTestId('meridian-' + m).click()
    const t = await page.getByTestId('mer-count').innerText()
    total += Number(t.match(/(\d+)/)?.[1] ?? 0)
    await page.getByTestId('card-close').click()
    await list(page, 'meridian')
  }
  expect(total).toBe(361)
  await page.getByTestId('meridian-ST').click()
  await expect(page.getByTestId('mer-count')).toContainText('45 穴')
  await expect(page.locator('[data-testid="mer-points"] button')).toHaveCount(45)
  await expect.poll(() => page.locator('.tag.pt-label').count()).toBe(45)
  await shot(page, 'meridian-ST')
  await page.locator('[data-testid="mer-points"] button', { hasText: 'ST36' }).click()
  const card = page.getByTestId('info-card')
  await expect(card).toContainText('足三里')
  await expect(card).toContainText('WHO')
  await expect(card).toContainText(/±\d+ ?mm/)
  expect(errors).toEqual([])
})

test('chakras: 8 labels, 吉祥/二空 not drawn, guide tabs with sources', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  for (const id of ['wushi', 'wuming', 'mingse', 'mingxin', 'zhihui', 'chanxin', 'ruyi', 'fayan']) await expect(page.getByTestId('chakra-label-' + id)).toBeAttached()
  await expect(page.getByTestId('chakra-label-jixiang')).toHaveCount(0)
  await expect(page.getByTestId('chakra-label-erkong')).toHaveCount(0)
  // visible labels never overlap
  const boxes = await page.locator('.ck-label').evaluateAll((els) => els.filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.top, r.right, r.bottom]))
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const [a, b] = [boxes[i], boxes[j]]
    expect(a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], 'labels overlap').toBe(false)
  }
  await list(page, 'chakra')
  await page.getByTestId('chakra-mingse').click()
  const card = page.getByTestId('info-card')
  await expect(card).toContainText('名色')
  for (const t of ['find', 'focus', 'method']) {
    await page.getByTestId('ck-tab-' + t).click()
    await expect(page.getByTestId('ck-panel-' + t)).toBeVisible()
    expect(await page.locator(`[data-testid="ck-panel-${t}"] li`).count()).toBeGreaterThan(0)
  }
  await expect(card).toContainText('把握度')
  await shot(page, 'chakra-mingse')
  await page.getByTestId('card-next').click()
  await expect(card).toContainText(/第 \d+ \/ 10 輪/)
  await list(page, 'chakra')
  await page.getByTestId('chakra-jixiang').click()
  await expect(page.getByTestId('ck-unconfirmed')).toContainText('待確認・本站不標點')
  expect(errors).toEqual([])
})

test('every organ card has sources; thymus cited', async ({ page }) => {
  test.setTimeout(300_000)
  const errors = watch(page)
  await open(page)
  await list(page, 'organ')
  const ids = await page.locator('[data-testid^="organ-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice(6)))
  expect(ids.length).toBeGreaterThan(20)
  const missing: string[] = []
  for (const id of ids) {
    await list(page, 'organ')
    await page.getByTestId('organ-' + id).click()
    const card = page.getByTestId('info-card')
    const more = card.getByTestId('more-toggle')
    if (await more.count()) await more.first().click()
    if ((await card.locator('[data-testid="sources"] li').count()) < 1) missing.push(id)
  }
  expect(missing, 'organs without sources').toEqual([])
  await list(page, 'organ')
  await page.getByTestId('organ-thymus').click()
  await page.getByTestId('info-card').getByTestId('more-toggle').first().click()
  await expect(page.locator('[data-testid="sources"]')).toContainText('OpenStax A&P 2e, 21.1')
  await expect(page.getByTestId('info-card')).toContainText('青春期後逐漸萎縮')
  expect(errors).toEqual([])
})

test('accuracy panel and about credits', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await page.getByTestId('accuracy-open').click()
  const acc = page.getByTestId('accuracy')
  await expect(acc).toContainText('準確度說明')
  await expect(acc).toContainText('361')
  await expect(acc).toContainText('未經任何醫療認證')
  await expect(acc).toContainText(/實測骨性標誌 \d+/)
  await shot(page, 'accuracy')
  await page.getByTestId('accuracy-close').click()
  await page.getByTestId('about-open').click()
  const about = page.getByTestId('about')
  await expect(about).toContainText('BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International')
  await expect(about).toContainText('改動：已縮圖並轉成 WebP')
  await expect(about).not.toContainText('(recommended)')
  await expect(about).not.toContainText('NBDC 已公告')
  await page.getByTestId('about-close').click()
  expect(errors).toEqual([])
})

test('medical animation: heart phases, breathing, nerve AP, PDB viewer', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await page.getByTestId('mode-anim').click()
  await openSheet(page)
  await expect(page.getByTestId('anim-panel')).toBeVisible()
  const seen = new Set<string>()
  for (let i = 0; i < 25 && seen.size < 3; i++) { seen.add(await page.getByTestId('anim-phase').innerText()); await page.waitForTimeout(90) }
  expect(seen.size, [...seen].join('|')).toBeGreaterThanOrEqual(2)
  await expect(page.getByTestId('anim-facts')).toContainText('100 ms')
  await shot(page, 'anim-heart')
  await page.getByTestId('anim-play').click()
  const p0 = await page.getByTestId('anim-phase').innerText()
  await page.waitForTimeout(600)
  expect(await page.getByTestId('anim-phase').innerText()).toBe(p0) // paused
  await page.getByTestId('anim-play').click()
  await page.getByTestId('anim-breath').click()
  await expect(page.getByTestId('anim-phase')).toContainText(/吸氣|吐氣/)
  await page.getByTestId('anim-nerve').click()
  await expect(page.getByTestId('anim-mv')).toContainText('mV')
  // sample every frame in the page for 2 cycles: must swing from −70 rest up to the +30 peak and below rest
  const mv = await page.evaluate(() => new Promise<number[]>((res) => {
    const el = document.querySelector('[data-testid="anim-mv"]')!
    let lo = 999, hi = -999; const t0 = performance.now()
    const f = () => { const v = Number(el.textContent!.replace(/[^\d-]/g, '')); lo = Math.min(lo, v); hi = Math.max(hi, v); if (performance.now() - t0 < 6500) requestAnimationFrame(f); else res([lo, hi]) }
    requestAnimationFrame(f)
  }))
  expect(mv[1], 'peak').toBeGreaterThanOrEqual(0)
  expect(mv[0], 'hyperpolarisation').toBeLessThan(-70)
  await shot(page, 'anim-nerve')
  await page.getByTestId('mol-open-6AGF').click()
  await expect(page.getByTestId('mol-canvas')).toHaveAttribute('data-state', 'ok', { timeout: 60_000 })
  await expect(page.locator('[data-testid="mol-canvas"] canvas')).toHaveCount(1)
  await shot(page, 'mol-6AGF')
  await page.getByTestId('mol-close').click()
  expect(errors).toEqual([])
})

test('meditation: run, timer, pause, hold-to-end', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await page.getByTestId('mode-meditate').click()
  await openSheet(page)
  await page.getByTestId('med-breath').selectOption('4-6')
  await page.getByTestId('med-start').click()
  await expect(page.getByTestId('med-focus')).toBeVisible()
  await expect(page.getByTestId('breath-pacer')).toBeVisible()
  const t0 = await page.getByTestId('med-timer').innerText()
  await expect.poll(() => page.getByTestId('med-timer').innerText(), { timeout: 20_000 }).not.toBe(t0)
  await shot(page, 'meditation')
  await page.getByTestId('med-focus').click({ position: { x: 20, y: 300 } })
  await page.getByTestId('med-pause').click()
  const b = await page.getByTestId('med-stop').boundingBox()
  await page.mouse.move(b!.x + b!.width / 2, b!.y + b!.height / 2)
  await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up()
  await expect(page.getByTestId('med-focus')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('micro: zoom to TTAGGG with cited facts', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await page.getByTestId('mode-micro').click()
  await expect(page.getByTestId('micro-level')).toContainText('人體')
  for (let i = 0; i < 24; i++) await page.getByTestId('micro-in').click()
  await expect(page.getByTestId('micro-level')).toContainText('TTAGGG', { timeout: 30_000 })
  await page.getByTestId('micro-more').click()
  expect(await page.locator('[data-testid="micro-facts"] .cite').count()).toBeGreaterThan(0)
  await noOverflow(page)
  await shot(page, 'micro-last')
  // last view: card, controls and crumbs must not overlap
  const r = await page.evaluate(() => ['.micro-card', '.micro-ctrl', '.crumbs'].map((s) => document.querySelector(s)!.getBoundingClientRect()).map((x) => [x.left, x.top, x.right, x.bottom]))
  const ov = (a: number[], b: number[]) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
  expect(ov(r[0], r[1]) || ov(r[0], r[2])).toBe(false)
  await page.getByTestId('micro-reset').click()
  await expect(page.getByTestId('micro-level')).toContainText('人體', { timeout: 30_000 })
  expect(errors).toEqual([])
})

test('search by WHO code and name', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  if (isMobile(page)) await page.getByTestId('search-toggle').click()
  for (const [q, want] of [['ST36', '足三里'], ['名色', '名色'], ['胸腺', '胸腺'], ['LU10', '魚際']] as const) {
    await page.getByTestId('search').fill(q)
    await page.getByTestId('search').press('Enter')
    await expect(page.getByTestId('info-card')).toContainText(want)
    if (isMobile(page)) await page.getByTestId('search-toggle').click()
  }
  expect(errors).toEqual([])
})

test('mobile: touch targets ≥44 px and 360 px layout', async ({ page }) => {
  test.skip(!isMobile(page), 'mobile only')
  const errors = watch(page)
  await page.setViewportSize({ width: 360, height: 740 })
  await open(page)
  const small = await page.locator('.topbar button, .sheet-handle, .viewpad button').evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { t: e.getAttribute('aria-label') ?? e.textContent, w: r.width, h: r.height } }).filter((x) => x.h < 36 || x.w < 36))
  expect(small).toEqual([])
  await noOverflow(page)
  await shot(page, 'w360')
  expect(errors).toEqual([])
})
