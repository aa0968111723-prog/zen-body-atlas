import { test, expect, type Page } from '@playwright/test'
import { isMobile, meshNames, open, openSheet, watch } from './helpers'

const SHOTS = 'test-results/shots/'
const shot = (p: Page, n: string) => p.screenshot({ path: `${SHOTS}${isMobile(p) ? 'm' : 'd'}-${n}.png` })

/** NDC of a world point through the live camera (column-major three.js matrices) */
function ndc(page: Page, p: [number, number, number]) {
  return page.evaluate((p) => {
    const c = (window as unknown as { __atlas: { camera: { updateMatrixWorld: () => void; matrixWorldInverse: { elements: number[] }; projectionMatrix: { elements: number[] } } } }).__atlas.camera
    c.updateMatrixWorld()
    const mul = (m: number[], v: number[]) => [0, 1, 2, 3].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3])
    const q = mul(c.projectionMatrix.elements, mul(c.matrixWorldInverse.elements, [...p, 1]))
    return { x: q[0] / q[3], y: q[1] / q[3], w: q[3] }
  }, p)
}
const selfState = (page: Page) => page.evaluate(() => (window as unknown as { __self: { yaw: number; pitch: number; eye: [number, number, number] } }).__self)
async function enterSelf(page: Page) {
  await page.getByTestId('mode-self').click()
  await openSheet(page)
  await expect(page.getByTestId('self-panel')).toBeVisible()
  await expect.poll(() => page.evaluate(() => !!(window as unknown as { __self?: object }).__self)).toBe(true)
}
async function pickTarget(page: Page, id: string) {
  await openSheet(page)
  await page.getByTestId('self-t-' + id).click()
  await expect(page.getByTestId('self-steps')).toBeVisible()
  await page.waitForTimeout(1600) // camera eases toward the target
}

for (const q of ['', '?sex=f']) {
  test(`first person ${q || '?sex=m'}: eye camera, my-left on screen-left, guided steps`, async ({ page }) => {
    const errors = watch(page)
    await open(page, q)
    await enterSelf(page)
    await expect(page.getByTestId('self-hud')).toContainText('我的左')
    await expect(page.getByTestId('self-hud')).toContainText('我的右')
    const s0 = await selfState(page)
    const cam = await page.evaluate(() => { const c = (window as unknown as { __atlas: { camera: { position: { x: number; y: number; z: number }; fov: number } } }).__atlas.camera; return { x: c.position.x, y: c.position.y, z: c.position.z, fov: c.fov } })
    // camera sits at (or, when looking down, slightly in front of / below) this model's eyes
    expect(Math.abs(cam.x - s0.eye[0])).toBeLessThan(0.005)
    expect(cam.y).toBeGreaterThan(s0.eye[1] - 0.06); expect(cam.y).toBeLessThanOrEqual(s0.eye[1] + 0.001)
    expect(cam.z).toBeGreaterThanOrEqual(s0.eye[2] - 0.001); expect(cam.z).toBeLessThan(s0.eye[2] + 0.06)
    expect(cam.fov).toBeGreaterThan(60)
    expect(s0.pitch).toBeLessThan(-0.5) // looking down at the body

    // NO MIRROR: a point on the subject's LEFT (+X) projects left of a point on the subject's RIGHT
    const y = s0.eye[1] - 0.45, z = s0.eye[2] + 0.06
    const L = await ndc(page, [s0.eye[0] + 0.15, y, z]), R = await ndc(page, [s0.eye[0] - 0.15, y, z])
    expect(L.w).toBeGreaterThan(0); expect(R.w).toBeGreaterThan(0)
    expect(L.x).toBeLessThan(R.x)
    const lx = await page.locator('.tag.self-dir', { hasText: '我的左' }).boundingBox()
    const rx = await page.locator('.tag.self-dir', { hasText: '我的右' }).boundingBox()
    expect(lx!.x).toBeLessThan(rx!.x)

    // heart: on my left, guided 4 steps, target highlighted and in view
    await pickTarget(page, 'heart')
    await expect(page.getByTestId('self-title')).toContainText('心')
    for (const n of [1, 2, 3, 4]) await expect(page.getByTestId('self-step-' + n)).toBeVisible()
    await expect(page.getByTestId('self-step-1')).toContainText('劍突')
    await expect(page.getByTestId('self-step-2')).toContainText('我的左側')
    await expect(page.getByTestId('self-step-2')).toContainText(/\d+(\.5)? 指（[\d.]+ 寸，約 \d+ cm）/)
    await expect(page.getByTestId('self-step-3')).toContainText(/約 \d+ cm/)
    await expect(page.locator('.tag.self-target')).toContainText(/深 \d+ cm/)
    const names = await page.evaluate(() => { const n: string[] = []; (window as unknown as { __atlas: { scene: { traverse: (f: (o: { name: string }) => void) => void } } }).__atlas.scene.traverse((o) => { if (o.name) n.push(o.name) }); return n })
    expect(names).toContain('self-target-heart')
    const heart = await page.evaluate(() => {
      const a = (window as unknown as { __atlas: { scene: { getObjectByName: (n: string) => { geometry: { computeBoundingSphere: () => void; boundingSphere: { center: { x: number; y: number; z: number } } }; localToWorld: (v: unknown) => { x: number; y: number; z: number } } | undefined } } }).__atlas
      const m = a.scene.getObjectByName('heart')!
      m.geometry.computeBoundingSphere()
      const c = m.geometry.boundingSphere.center
      const v = m.localToWorld(Object.assign(Object.create(Object.getPrototypeOf(c)), { x: c.x, y: c.y, z: c.z }))
      return [v.x, v.y, v.z] as [number, number, number]
    })
    const h = await ndc(page, heart)
    console.log('heart ndc', JSON.stringify(h))
    expect(Math.abs(h.x)).toBeLessThan(1); expect(Math.abs(h.y)).toBeLessThan(1); expect(h.w).toBeGreaterThan(0)
    // the heart (on my left) projects left of the screen point straight ahead of my midline at that depth
    const mid = await ndc(page, [s0.eye[0], heart[1], heart[2]])
    expect(h.x).toBeLessThan(mid.x)
    await shot(page, `self-heart${q ? '-f' : ''}`)

    // liver: on my right -> right of the midline on screen
    await pickTarget(page, 'liver')
    await expect(page.getByTestId('self-step-2')).toContainText('我的右側')
    const st = await page.evaluate(() => (window as unknown as { __atlas: { store: { getState: () => { sex: string } } } }).__atlas.store.getState().sex)
    void st
    // inner view off -> organs hidden, skin solid; on -> organs back
    await page.getByTestId('self-inner').click()
    await expect(page.getByTestId('self-inner')).not.toBeChecked()
    await expect.poll(() => page.evaluate(() => (window as unknown as { __atlas: { scene: { getObjectByName: (n: string) => { visible: boolean } | undefined } } }).__atlas.scene.getObjectByName('stomach')?.visible ?? false)).toBe(false)
    await shot(page, `self-outer${q ? '-f' : ''}`)
    await page.getByTestId('self-inner').click()
    await expect.poll(() => page.evaluate(() => (window as unknown as { __atlas: { scene: { getObjectByName: (n: string) => { visible: boolean } | undefined } } }).__atlas.scene.getObjectByName('liver')?.visible ?? false)).toBe(true)

    // 名色: navel anchor, both source depths shown, sourced focus lines
    await pickTarget(page, 'mingse')
    await expect(page.getByTestId('self-step-1')).toContainText('肚臍')
    await expect(page.getByTestId('self-step-3')).toContainText('一寸三分')
    await expect(page.getByTestId('self-step-4')).toContainText('依出處')
    expect(await page.locator('[data-testid="self-step-4"] .guide li').count()).toBeGreaterThan(0)
    await shot(page, `self-mingse${q ? '-f' : ''}`)
    // head chakra: honest "cannot be seen from the eyes"
    await pickTarget(page, 'zhihui')
    await expect(page.getByTestId('self-hidden')).toBeVisible()
    // unconfirmed chakras are not targets
    await expect(page.getByTestId('self-t-jixiang')).toContainText('待確認')
    expect(await page.getByTestId('self-t-jixiang').evaluate((e) => e.tagName)).not.toBe('BUTTON')
    expect(errors).toEqual([])
  })
}

test('first person: limited look-around and back to third person', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await enterSelf(page)
  await page.evaluate(() => (window as unknown as { __atlas: { store: { getState: () => { setSheet: (s: string) => void } } } }).__atlas.store.getState().setSheet('closed'))
  const box = await page.locator('canvas').boundingBox()
  const cx = box!.x + box!.width * 0.4, cy = box!.y + box!.height * 0.45
  const a = await selfState(page)
  await page.mouse.move(cx, cy); await page.mouse.down()
  await page.mouse.move(cx + 60, cy, { steps: 4 }); await page.mouse.up()
  await expect.poll(async () => (await selfState(page)).yaw).toBeGreaterThan(a.yaw + 0.05) // drag right = turn toward my left
  await page.mouse.move(cx, cy); await page.mouse.down()
  await page.mouse.move(cx + 4000, cy - 4000, { steps: 8 }); await page.mouse.up()
  await page.waitForTimeout(1200)
  const b = await selfState(page)
  expect(b.yaw).toBeLessThanOrEqual(1.151)
  expect(b.pitch).toBeGreaterThanOrEqual(-1.551)
  expect(b.pitch).toBeLessThan(0) // can never look up past the horizon / behind the head
  await page.keyboard.press('ArrowRight')
  await openSheet(page)
  await page.getByTestId('self-reset').click()
  await page.getByTestId('self-t-stomach').click()
  await page.getByTestId('self-third').click()
  await expect(page.getByTestId('mode-atlas')).toHaveAttribute('aria-selected', 'true')
  await openSheet(page)
  await expect(page.getByTestId('info-card')).toContainText('胃')
  await page.getByTestId('to-self').click()
  await expect(page.getByTestId('mode-self')).toHaveAttribute('aria-selected', 'true')
  await openSheet(page)
  await expect(page.getByTestId('self-title')).toContainText('胃')
  const n = await meshNames(page)
  expect(n).toContain('stomach')
  expect(errors).toEqual([])
})
