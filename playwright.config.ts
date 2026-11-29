import { defineConfig, devices } from '@playwright/test'

/** Smoke tests run against the production build (vite preview) with SwiftShader WebGL. */
const BASE = process.env.ATLAS_URL ?? 'http://localhost:4173/'
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results/pw',
  timeout: 120_000,
  expect: { timeout: 30_000 },
  workers: 2,
  reporter: [['list']],
  use: { baseURL: BASE, launchOptions: { args: gl } },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: false } },
  ],
  webServer: process.env.ATLAS_URL
    ? undefined
    : { command: 'npm run preview -- --port 4173 --strictPort', url: BASE, reuseExistingServer: true, timeout: 60_000 },
})
