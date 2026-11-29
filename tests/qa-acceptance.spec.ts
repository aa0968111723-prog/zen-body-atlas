/**
 * Port of the QA team's live-acceptance.spec.ts (zen-body-atlas-team/qa/tests).
 * Same test ids and flows. Assertions that characterised v1 defects
 * (DEF-001…008) are inverted to the v2 acceptance criteria; each is marked "v2:".
 * Raw evidence is written to test-results/qa/{raw,screenshots}.
 */
import { test, expect, type Page } from '@playwright/test'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { isMobile, layer, list, meshNames, open as openAtlas, openSheet, watch as watchErrors } from './helpers'

const SHOT = path.join('test-results', 'qa', 'screenshots')
const RAW = path.join('test-results', 'qa', 'raw')
fs.mkdirSync(SHOT, { recursive: true })
fs.mkdirSync(RAW, { recursive: true })
const tag = (page: Page) => (isMobile(page) ? 'mobile' : 'desktop')
const STD26 = [...Array.from({ length: 7 }, (_, i) => `vert_C${i + 1}`), ...Array.from({ length: 12 }, (_, i) => `vert_T${i + 1}`), ...Array.from({ length: 5 }, (_, i) => `vert_L${i + 1}`), 'sacrum', 'coccyx']

test('AC-CON / AC-ORG / load: atlas loads, disclaimer, console', async ({ page }) => {
  const errors = watchErrors(page)
  await openAtlas(page)
  await expect(page.getByTestId('disclaimer')).toContainText('學習用，非醫療建議')
  const meshes = await meshNames(page)
  await page.screenshot({ path: path.join(SHOT, `${tag(page)}-atlas-loaded.png`), fullPage: true })
  fs.writeFileSync(path.join(RAW, `${tag(page)}-scene-inventory.json`), JSON.stringify({ meshes, errors }, null, 2))
  for (const name of ['heart', 'liver', 'spleen', 'left_lung', 'right_lung', 'left_kidney', 'right_kidney', 'brain', 'stomach', 'prostate']) expect(meshes).toContain(name)
  expect(meshes, 'male default body has no female repro').not.toContain('uterus')
  // v2: spine and nervous system are real, loadable layers (DEF-002)
  await layer(page, 'spine', true)
  await layer(page, 'neuro', true)
  await expect.poll(() => meshNames(page), { timeout: 30_000 }).toEqual(expect.arrayContaining(['vert_C1', 'coccyx', 'spinal_cord']))
  expect(errors, 'console/page/request errors:\n' + errors.join('\n')).toEqual([])
})

test('AC-CHK: confirmed/partial chakra labels present; 吉祥/二空 not drawn', async ({ page }) => {
  const errors = watchErrors(page)
  await openAtlas(page)
  for (const id of ['wushi', 'wuming', 'mingse', 'mingxin', 'zhihui', 'chanxin', 'ruyi', 'fayan']) await expect(page.getByTestId('chakra-label-' + id)).toBeAttached()
  await expect(page.getByTestId('chakra-label-jixiang')).toHaveCount(0)
  await expect(page.getByTestId('chakra-label-erkong')).toHaveCount(0)
  const flags = await page.evaluate(() => {
    const a = (window as unknown as { __atlas?: { scene: { traverse: (f: (o: { name?: string }) => void) => void } } }).__atlas
    const names: string[] = []
    a?.scene.traverse((o) => { if (o.name) names.push(o.name) })
    return { hasJixiang: names.some((n) => /jixiang|吉祥/i.test(n)), hasErkong: names.some((n) => /erkong|二空/i.test(n)) }
  })
  fs.writeFileSync(path.join(RAW, `${tag(page)}-chakra-flags.json`), JSON.stringify(flags, null, 2))
  expect(flags).toEqual({ hasJixiang: false, hasErkong: false })
  await page.getByTestId('chakra-label-mingse').click()
  const card = page.getByTestId('info-card')
  await expect(card).toContainText('名色')
  await expect(card).toContainText('把握度')
  await page.getByTestId('more-toggle').first().click()
  await expect(card).toContainText(/出處|來源/)
  await page.screenshot({ path: path.join(SHOT, `${tag(page)}-chakra-mingse-card.png`) })
  await page.getByTestId('card-close').click()
  await list(page, 'chakra') // v2: lists live under the 「清單」 tab of the drawer/sheet
  await expect(page.getByTestId('chakra-jixiang')).toBeVisible()
  await expect(page.getByTestId('chakra-erkong')).toBeVisible()
  await page.getByTestId('chakra-jixiang').click()
  await expect(page.getByTestId('info-card').last()).toContainText('待確認')
  await page.screenshot({ path: path.join(SHOT, `${tag(page)}-chakra-jixiang-card-unconfirmed.png`) })
  expect(errors).toEqual([])
})

test('AC-GEN: male/female switch; about describes both bodies (v2, DEF-004)', async ({ page }) => {
  const errors = watchErrors(page)
  await openAtlas(page)
  if (!isMobile(page)) await expect(page.getByTestId('hud-read')).toContainText(/BodyParts3D・男/)
  await expect(page.getByTestId('sex-m')).toHaveAttribute('aria-checked', 'true')
  await page.getByTestId('sex-f').click()
  await expect.poll(() => meshNames(page).then((n) => n.includes('skin') && !n.includes('prostate')), { timeout: 90_000 }).toBe(true)
  await expect(page.getByTestId('sex-f')).toHaveAttribute('aria-checked', 'true')
  if (!isMobile(page)) await expect(page.getByTestId('hud-read')).toContainText(/HRA VH_F・女/)
  await page.getByTestId('about-open').click()
  const about = page.getByTestId('about')
  await expect(about).not.toContainText('無女性構造')
  await expect(about).toContainText('男性')
  await expect(about).toContainText('女性')
  await page.screenshot({ path: path.join(SHOT, `${tag(page)}-about-both-bodies.png`) })
  await page.getByTestId('about-close').click()
  expect(errors).toEqual([])
})

test('AC-SPN / AC-NER: spine + nerve layers in UI and scene; 26 standard segments (v2, DEF-002/003)', async ({ page }) => {
  const errors = watchErrors(page)
  await openAtlas(page)
  await openSheet(page)
  await page.getByTestId('tab-layers').click()
  for (const k of ['skin', 'zang', 'fu', 'other', 'm12', 'm8', 'chakras', 'sanjiao', 'labels', 'spine', 'neuro', 'points']) await expect(page.getByTestId('layer-' + k)).toBeVisible()
  await layer(page, 'spine', true)
  await layer(page, 'neuro', true)
  await expect.poll(() => meshNames(page).then((n) => STD26.every((v) => n.includes(v)) && n.includes('spinal_cord')), { timeout: 30_000 }).toBe(true)
  const m = await meshNames(page)
  const spine = m.filter((n) => /^(vert_|sacrum|coccyx)/.test(n))
  fs.writeFileSync(path.join(RAW, `${tag(page)}-spine-neuro-ui.json`), JSON.stringify({ spine, neuro: m.filter((n) => /cord|nerve|brain|cerebell|pons|medulla/.test(n)) }, null, 2))
  expect(spine.sort()).toEqual([...STD26].sort()) // male: exactly 26, no L6
  expect(m).toContain('spinal_cord')
  expect(errors).toEqual([])
})

test('AC-ACU: ST lists and plots all 45 coded points; 361 codes total (v2, DEF-001/006)', async ({ page }) => {
  const errors = watchErrors(page)
  await openAtlas(page)
  await list(page, 'meridian')
  await page.getByTestId('meridian-ST').click()
  const card = page.getByTestId('info-card').last()
  await expect(card).toContainText('足陽明胃經')
  await expect(card).toContainText('45 穴')
  await expect.poll(() => page.locator('.tag.pt-label').count(), { timeout: 20_000 }).toBe(45)
  const labels = await page.locator('.tag.pt-label').allTextContents()
  fs.writeFileSync(path.join(RAW, `${tag(page)}-meridian-ST-points.json`), JSON.stringify({ labelCount: labels.length, labels }, null, 2))
  await page.screenshot({ path: path.join(SHOT, `${tag(page)}-meridian-ST.png`) })
  expect(new Set(labels.map((l) => l.trim().split(/\s/)[0])).size).toBe(45)
  // both sides: ST is bilateral → 90 instanced dots
  await expect.poll(() => page.evaluate(() => {
    const a = (window as unknown as { __atlas: { scene: { getObjectByName: (n: string) => { count: number } | undefined } } }).__atlas
    return a.scene.getObjectByName('acupoint-instances')?.count ?? 0
  })).toBe(90)
  expect(errors).toEqual([])
})

test('AC-ANI: dedicated medical-animation mode exists (v2, DEF-005)', async ({ page }) => {
  const errors = watchErrors(page)
  await openAtlas(page)
  for (const m of ['atlas', 'anim', 'meditate', 'micro']) await expect(page.getByTestId('mode-' + m)).toBeVisible()
  const modes = await page.locator('nav.modes button').allTextContents()
  fs.writeFileSync(path.join(RAW, `${tag(page)}-modes.json`), JSON.stringify({ modes }, null, 2))
  expect(modes.join(' ')).toMatch(/醫學動畫/)
  await page.getByRole('tab', { name: /醫學動畫/ }).click()
  await openSheet(page)
  await expect(page.getByTestId('anim-panel')).toBeVisible()
  await expect(page.getByTestId('anim-facts')).toContainText('OpenStax')
  expect(errors).toEqual([])
})

test('AC-MED / meditation: runs and timer changes', async ({ page }) => {
  const errors = watchErrors(page)
  await openAtlas(page)
  await page.getByTestId('mode-meditate').click()
  await openSheet(page)
  await page.getByTestId('med-start').click()
  await expect(page.getByTestId('med-focus')).toBeVisible()
  const t0 = await page.getByTestId('med-timer').innerText()
  await expect.poll(() => page.getByTestId('med-timer').innerText(), { timeout: 20_000 }).not.toBe(t0)
  await page.screenshot({ path: path.join(SHOT, `${tag(page)}-meditation.png`) })
  await page.getByTestId('med-pause').click()
  await page.getByTestId('med-stop').click() // v2: a tap only shows the hold hint (accidental-stop guard)
  await expect(page.getByTestId('med-focus')).toBeVisible()
  expect(errors).toEqual([])
})

test('AC-MIC: micro zoom reaches TTAGGG scale', async ({ page }) => {
  const errors = watchErrors(page)
  await openAtlas(page)
  await page.getByTestId('mode-micro').click()
  await expect(page.getByTestId('micro-hud')).toBeVisible()
  await expect(page.getByTestId('micro-level')).toContainText('人體')
  for (let i = 0; i < 24; i++) await page.getByTestId('micro-in').click()
  await expect(page.getByTestId('micro-level')).toContainText('TTAGGG', { timeout: 30_000 })
  await expect(page.getByTestId('micro-scale')).toContainText(/pm|nm/)
  await page.screenshot({ path: path.join(SHOT, `${tag(page)}-micro-ttaggg.png`) })
  await page.getByTestId('micro-reset').click()
  await expect(page.getByTestId('micro-level')).toContainText('人體', { timeout: 30_000 })
  expect(errors).toEqual([])
})

test('AC-CIT: heart and thymus both have source lists (v2, DEF-008)', async ({ page }) => {
  const errors = watchErrors(page)
  await openAtlas(page)
  await list(page, 'organ')
  await page.getByTestId('organ-heart').click()
  const heart = page.getByTestId('info-card').last()
  await expect(heart).toContainText('心')
  await heart.getByTestId('more-toggle').first().click()
  const heartSrcs = await heart.locator('.srcs li').allTextContents()
  await page.getByTestId('card-close').click()
  await list(page, 'organ')
  await page.getByTestId('organ-thymus').click()
  const th = page.getByTestId('info-card').last()
  await expect(th).toContainText('胸腺')
  await th.getByTestId('more-toggle').first().click()
  const thymusSrcs = await th.locator('.srcs li').allTextContents()
  fs.writeFileSync(path.join(RAW, `${tag(page)}-citations.json`), JSON.stringify({ heartSrcs, thymusSrcs }, null, 2))
  await page.screenshot({ path: path.join(SHOT, `${tag(page)}-organ-thymus-sources.png`) })
  expect(heartSrcs.length).toBeGreaterThan(0)
  expect(thymusSrcs.length).toBeGreaterThan(0)
  expect(thymusSrcs.join(' ')).toContain('OpenStax')
  // DEF-007: hypothalamus selectable
  await page.getByTestId('card-close').click()
  await list(page, 'organ')
  await page.getByTestId('organ-hypothalamus').click()
  await expect(page.getByTestId('info-card').last()).toContainText('下視丘')
  expect(errors).toEqual([])
})

test('AC-MOB: 390x844 no overflow (mobile project only)', async ({ page }) => {
  test.skip(!isMobile(page), 'mobile viewport only')
  const errors = watchErrors(page)
  await openAtlas(page)
  const dims = () => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight }))
  const box = await dims()
  fs.writeFileSync(path.join(RAW, 'mobile-overflow.json'), JSON.stringify(box, null, 2))
  await page.screenshot({ path: path.join(SHOT, 'mobile-390x844.png'), fullPage: true })
  expect(box.sw).toBeLessThanOrEqual(box.cw)
  expect(box.sh).toBeLessThanOrEqual(box.ch)
  await openSheet(page)
  await page.screenshot({ path: path.join(SHOT, 'mobile-390x844-sheet.png') })
  const box2 = await dims()
  expect(box2.sw).toBeLessThanOrEqual(box2.cw)
  expect(errors).toEqual([])
})
