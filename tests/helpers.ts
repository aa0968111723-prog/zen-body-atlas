import { expect, type Page } from '@playwright/test'

export const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 768
/** console errors / page errors / failed requests fail the test; THREE.Clock deprecation is a warning, not an error */
export function watch(page: Page) {
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
  page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText ?? ''}`))
  return errors
}
export async function open(page: Page, query = '') {
  const base = process.env.ATLAS_URL ?? 'http://localhost:4173/'
  await page.goto(base + query)
  await expect(page).toHaveTitle(/氣脈人體圖譜/)
  await expect(page.getByTestId('loader')).toHaveCount(0, { timeout: 90_000 })
  await expect.poll(() => meshNames(page).then((n) => n.includes('skin') && n.length > 15), { timeout: 60_000 }).toBe(true)
}
export function meshNames(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const a = (window as unknown as { __atlas?: { scene: { traverse: (f: (o: { isMesh?: boolean; name: string; visible: boolean }) => void) => void } } }).__atlas
    const n: string[] = []
    a?.scene.traverse((o) => { if (o.isMesh && o.name) n.push(o.name) })
    return [...new Set(n)].sort()
  })
}
export async function openSheet(page: Page) {
  if (!isMobile(page)) return
  const panel = page.getByTestId('panel')
  if (!(await panel.evaluate((e) => e.classList.contains('open')))) await page.locator('.sheet-handle').click()
  await expect(panel).toHaveClass(/open/)
}
export async function layer(page: Page, k: string, on: boolean) {
  await openSheet(page)
  if (await page.getByTestId('info-card').count()) await page.getByTestId('card-close').click()
  await page.getByTestId('tab-layers').click()
  const sw = page.getByTestId('layer-' + k)
  if ((await sw.isChecked()) !== on) await sw.click()
  await expect(sw).toBeChecked({ checked: on })
}
export async function list(page: Page, tab: string) {
  await openSheet(page)
  if (await page.getByTestId('info-card').count()) await page.getByTestId('card-close').click()
  await page.getByTestId('tab-list').click()
  await page.getByTestId('list-tab-' + tab).click()
}
export async function noOverflow(page: Page) {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight }))
  expect(o.sw, JSON.stringify(o)).toBeLessThanOrEqual(o.cw)
  expect(o.sh, JSON.stringify(o)).toBeLessThanOrEqual(o.ch)
}
