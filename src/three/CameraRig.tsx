import { useEffect, useRef } from 'react'
import { CameraControls } from '@react-three/drei'
import type CameraControlsImpl from 'camera-controls'
import { geo, organById, meridianGeoById, type V3 } from '../data'
import { VIRTUAL_POS } from './VirtualOrgans'
import { useStore } from '../store'

const CENTER: V3 = [0, 0.8, 0.09]
function frameFor(): { pos: V3; target: V3 } | null {
  const s = useStore.getState()
  const sel = s.selection
  if (!sel) return null
  if (sel.kind === 'organ') {
    const o = organById.get(sel.id)
    const g = o?.mesh ? geo.organs[o.mesh] : null
    if (!g) {
      const v = VIRTUAL_POS[sel.id]
      if (!v) return null
      return { target: v, pos: [v[0] + 0.15, v[1] + 0.04, v[2] + 0.5] }
    }
    const size = Math.max(g.max[0] - g.min[0], g.max[1] - g.min[1], g.max[2] - g.min[2])
    const d = Math.max(0.45, size * 3.2)
    const t = g.center
    return { target: t, pos: [t[0] + d * 0.25, t[1] + d * 0.12, t[2] + d] }
  }
  if (sel.kind === 'chakra') {
    const c = geo.chakras[sel.id]
    const p = c?.pos ?? c?.pair?.[0]
    if (!p) return null
    const back = sel.id === 'wuming' || sel.id === 'ruyi'
    const head = p[1] > 1.45
    const d = head ? 0.55 : 0.95
    const t: V3 = sel.id === 'ruyi' ? [0, p[1], p[2]] : p
    return { target: t, pos: [t[0] + d * 0.35, t[1] + 0.05, t[2] + (back ? -d : d)] }
  }
  if (sel.kind === 'meridian') {
    const g = meridianGeoById.get(sel.id)
    if (!g) return null
    const pts = Object.values(g.lines).flat()
    let minY = 9, maxY = -9, z = 0
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); z += p[2] }
    z /= pts.length
    const back = z < 0.05
    const h = maxY - minY
    const t: V3 = [0, (minY + maxY) / 2, 0.09]
    const d = Math.max(1.1, h * 1.9)
    return { target: t, pos: [d * 0.18, t[1] + 0.05, back ? 0.09 - d : 0.09 + d] }
  }
  return null
}

export function CameraRig() {
  const ref = useRef<CameraControlsImpl | null>(null)
  const view = useStore((s) => s.view)
  const mode = useStore((s) => s.mode)
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 760
  const baseDist = isMobile ? 4.3 : 3.3
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const [x, y, z] = CENTER
    const d = baseDist
    switch (view.name) {
      case 'front': c.setLookAt(x, y, z + d, x, y, z, true); break
      case 'back': c.setLookAt(x, y, z - d, x, y, z, true); break
      case 'left': c.setLookAt(x + d, y, z, x, y, z, true); break
      case 'right': c.setLookAt(x - d, y, z, x, y, z, true); break
      case 'focus': {
        const f = frameFor()
        if (f) c.setLookAt(...f.pos, ...f.target, true)
        break
      }
      default: c.setLookAt(x + d * 0.28, y + 0.12, z + d * 0.96, x, y, z, true)
    }
  }, [view, baseDist])
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const [x, y, z] = CENTER
    if (mode === 'meditate') c.setLookAt(x, y + 0.05, z + baseDist * 0.95, x, y + 0.05, z, true)
  }, [mode, baseDist])
  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={0.25}
      maxDistance={7}
      smoothTime={0.45}
      draggingSmoothTime={0.12}
      dollySpeed={0.6}
      enabled={mode === 'atlas'}
    />
  )
}
