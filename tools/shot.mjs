import { chromium } from '@playwright/test'
const url = process.argv[2] || 'http://localhost:4173/'
const out = process.argv[3] || '/workspace/calib/shots/a.png'
const w = +(process.argv[4] || 1440), h = +(process.argv[5] || 900)
const actions = process.argv[6] || ''
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
const logs = []
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text()) })
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message))
await page.goto(url)
await page.waitForSelector('[data-testid=loader]', { state: 'detached', timeout: 60000 }).catch(() => logs.push('loader still there'))
await page.waitForTimeout(2500)
for (const a of actions.split(';').filter(Boolean)) {
  if (a.startsWith('click:')) await page.click(a.slice(6))
  else if (a.startsWith('wait:')) await page.waitForTimeout(+a.slice(5))
  else if (a.startsWith('eval:')) await page.evaluate(a.slice(5))
  else if (a.startsWith('shot:')) await page.screenshot({ path: a.slice(5) })
}
await page.waitForTimeout(800)
await page.screenshot({ path: out })
console.log(logs.join('\n') || 'no console errors')
await browser.close()
