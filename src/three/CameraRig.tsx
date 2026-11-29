import { useEffect, useRef } from 'react'
import { CameraControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import type CameraControlsImpl from 'camera-controls'
import { organById, type V3 } from '../data'
import { useGeoStore, type BodyGeo } from '../data/body'
import { useAcu } from '../data/body'
import { chakraAnchor } from './Chakras'
import { useStore } from '../store'

function center(g: BodyGeo | null): V3 {
  if (!g) return [0, 0.8, 0.09]
  const s = g.parts.skin
  return [g.midlineX, (s.min[1] + s.max[1]) / 2, 0.09]
}
function box(g: BodyGeo, name: string) {
  const p = g.parts[name]
  if (!p) return null
  const c: V3 = [(p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2, (p.min[2] + p.max[2]) / 2]
  const size = Math.max(p.max[0] - p.min[0], p.max[1] - p.min[1], p.max[2] - p.min[2])
  return { c, size }
}
const POSTERIOR = new Set(['wuming', 'ruyi'])

function frameFor(g: BodyGeo): { pos: V3; target: V3 } | null {
  const s = useStore.getState()
  const sel = s.selection
  if (!sel) return null
  const front = (t: V3, d: number, back = false, side = 0.25): { pos: V3; target: V3 } => ({ target: t, pos: [t[0] + d * side, t[1] + d * 0.1, t[2] + (back ? -d : d)] })
  if (sel.kind === 'organ' || sel.kind === 'part') {
    const key = sel.kind === 'organ' ? organById.get(sel.id)?.mesh : sel.id
    const b = key ? box(g, key) : null
    if (!b) return null
    const spine = /^(vert_|disc_|sacrum|coccyx|cord_|spinal)/.test(key ?? '')
    return front(b.c, Math.max(0.55, b.size * 4.2), spine, spine ? -0.45 : 0.25)
  }
  if (sel.kind === 'chakra') {
    const p = chakraAnchor(g, sel.id)
    if (!p) return null
    const head = p[1] > g.parts.skin.max[1] - 0.25
    return front(p, head ? 0.6 : 1.0, POSTERIOR.has(sel.id), 0.35)
  }
  if (sel.kind === 'meridian') {
    const pts = Object.values(g.lines[sel.id] ?? {}).flat(2) as unknown as V3[]
    if (!pts.length) return null
    let lo = 9, hi = -9, z = 0
    for (const p of pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); z += p[2] }
    z /= pts.length
    const t: V3 = [g.midlineX, (lo + hi) / 2, 0.09]
    return front(t, Math.max(1.1, (hi - lo) * 1.9), z < 0.07, 0.18)
  }
  if (sel.kind === 'point') {
    const q = g.points[sel.id]
    const p = q?.[sel.side ?? 'L'] ?? q?.M ?? q?.L ?? q?.R
    if (!p) return null
    const ax: V3 = [g.midlineX, p[1], 0.09]
    const dx = p[0] - ax[0], dz = p[2] - ax[2]
    const n = Math.hypot(dx, dz) || 1
    const d = 0.55
    const head = p[1] > g.parts.skin.max[1] - 0.3
    return { target: p, pos: [p[0] + (dx / n) * d, p[1] + (head ? 0.08 : 0.05), p[2] + (dz / n) * d] }
  }
  if (sel.kind === 'sanjiao') {
    const z = g.sanjiao.zones.find((x) => x.id === sel.id)
    if (!z) return null
    return front([g.midlineX, (z.yMin + z.yMax) / 2, 0.09], 1.15, false, 0.2)
  }
  return null
}

export function CameraRig() {
  const ref = useRef<CameraControlsImpl | null>(null)
  const view = useStore((s) => s.view)
  const mode = useStore((s) => s.mode)
  const sex = useStore((s) => s.sex)
  const g = useGeoStore((s) => s[sex])
  const sheet = useStore((s) => s.sheet)
  const { size } = useThree()
  const mobile = size.width < 768
  const portrait = size.height > size.width
  const baseDist = portrait ? 4.6 : mobile ? 3.8 : 3.3
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const [x, y, z] = center(g)
    const d = baseDist
    // on phones the half-open sheet covers the lower half: aim lower so the subject sits in the upper 45 %
    const lift = mobile && sheet !== 'closed' ? 0.22 : 0
    switch (view.name) {
      case 'front': c.setLookAt(x, y, z + d, x, y - lift, z, true); break
      case 'back': c.setLookAt(x, y, z - d, x, y - lift, z, true); break
      case 'left': c.setLookAt(x + d, y, z, x, y - lift, z, true); break
      case 'right': c.setLookAt(x - d, y, z, x, y - lift, z, true); break
      case 'focus': {
        const f = g ? frameFor(g) : null
        if (f) {
          const dist = Math.hypot(f.pos[0] - f.target[0], f.pos[1] - f.target[1], f.pos[2] - f.target[2])
          const k = mobile && sheet !== 'closed' ? dist * 0.24 : 0
          c.setLookAt(f.pos[0], f.pos[1] - k, f.pos[2], f.target[0], f.target[1] - k, f.target[2], true)
        }
        break
      }
      default: c.setLookAt(x + d * 0.26, y + 0.12, z + d * 0.97, x, y - lift, z, true)
    }
  }, [view, baseDist, g, mobile, sheet])
  useEffect(() => {
    const c = ref.current
    if (!c || mode !== 'meditate') return
    const [x, y, z] = center(g)
    c.setLookAt(x, y + 0.02, z + baseDist * 0.92, x, y - (mobile ? 0.05 : 0), z, true)
  }, [mode, baseDist, g, mobile])
  const animKind = useStore((s) => s.animKind)
  useEffect(() => {
    const c = ref.current
    if (!c || mode !== 'anim' || !g) return
    const lu = g.parts.left_lung, ru = g.parts.right_lung, h = g.parts.heart
    const lift = mobile ? 0.12 : 0
    if (animKind === 'heart' && h) {
      const t: V3 = [(h.min[0] + h.max[0]) / 2, (h.min[1] + h.max[1]) / 2, (h.min[2] + h.max[2]) / 2]
      const d = portrait ? 1.1 : 0.8
      c.setLookAt(t[0] + d * 0.3, t[1] + 0.05, t[2] + d, t[0], t[1] - lift * 0.5, t[2], true)
    } else if (animKind === 'breath' && lu && ru) {
      const t: V3 = [g.midlineX, (Math.min(lu.min[1], ru.min[1]) + Math.max(lu.max[1], ru.max[1])) / 2, 0.08]
      const d = portrait ? 1.7 : 1.25
      c.setLookAt(t[0] + d * 0.25, t[1] + 0.05, t[2] + d, t[0], t[1] - lift * 0.6, t[2], true)
    } else {
      const [x, y, z] = center(g)
      const d = portrait ? 3.2 : 2.4
      c.setLookAt(x - d * 0.35, y + 0.2, z - d, x, y + 0.15 - lift, z, true)
    }
  }, [mode, animKind, g, mobile, portrait])
  useAcu((s) => s.data)
  return (
    <CameraControls ref={ref} makeDefault minDistance={0.22} maxDistance={7} smoothTime={0.45} draggingSmoothTime={0.12} dollySpeed={0.6} enabled={mode === 'atlas' || mode === 'anim'} />
  )
}
