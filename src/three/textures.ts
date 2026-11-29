import * as THREE from 'three'

function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d') as CanvasRenderingContext2D
  draw(g, size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
let glow: THREE.Texture | null = null
export function glowTexture() {
  if (!glow)
    glow = canvasTex(128, (g, s) => {
      const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
      r.addColorStop(0, 'rgba(255,255,255,1)')
      r.addColorStop(0.18, 'rgba(255,255,255,0.85)')
      r.addColorStop(0.45, 'rgba(255,255,255,0.25)')
      r.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = r
      g.fillRect(0, 0, s, s)
    })
  return glow
}
let ring: THREE.Texture | null = null
export function ringTexture() {
  if (!ring)
    ring = canvasTex(256, (g, s) => {
      g.strokeStyle = 'white'
      g.lineWidth = s * 0.035
      g.beginPath(); g.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2); g.stroke()
      g.lineWidth = s * 0.012
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2
        g.beginPath()
        g.moveTo(s / 2 + Math.cos(a) * s * 0.30, s / 2 + Math.sin(a) * s * 0.30)
        g.lineTo(s / 2 + Math.cos(a) * s * 0.37, s / 2 + Math.sin(a) * s * 0.37)
        g.stroke()
      }
    })
  return ring
}
let dashed: THREE.Texture | null = null
export function dashedRingTexture() {
  if (!dashed)
    dashed = canvasTex(256, (g, s) => {
      g.strokeStyle = 'white'
      g.lineWidth = s * 0.03
      g.setLineDash([s * 0.07, s * 0.05])
      g.beginPath(); g.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2); g.stroke()
      g.setLineDash([])
      g.lineWidth = s * 0.012
      g.beginPath(); g.arc(s / 2, s / 2, s * 0.2, 0, Math.PI * 2); g.stroke()
    })
  return dashed
}
export function labelTexture(text: string, color = '#bff8ef', font = 'bold 64px system-ui, sans-serif') {
  const c = document.createElement('canvas')
  const g = c.getContext('2d') as CanvasRenderingContext2D
  g.font = font
  const w = Math.ceil(g.measureText(text).width) + 24
  c.width = w; c.height = 88
  g.font = font
  g.fillStyle = color
  g.textBaseline = 'middle'
  g.fillText(text, 12, 46)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return { tex: t, aspect: w / 88 }
}
