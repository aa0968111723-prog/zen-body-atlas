import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Line } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import type { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { Tag } from './Tag'
import { MERIDIAN_COLOR, type V3 } from '../data'
import { loadAcu, useAcu, useGeo, type BodyGeo } from '../data/body'
import { useStore } from '../store'

export const M8 = ['GV', 'CV', 'CHONG', 'DAI', 'YINQIAO', 'YANGQIAO', 'YINWEI', 'YANGWEI']
const M14_CODES = ['LU', 'LI', 'ST', 'SP', 'HT', 'SI', 'BL', 'KI', 'PC', 'TE', 'GB', 'LR', 'GV', 'CV']

function MeridianLines({ id, lines, selected, dim, hovered }: { id: string; lines: Record<string, V3[][]>; selected: boolean; dim: boolean; hovered: boolean }) {
  const color = MERIDIAN_COLOR[id] ?? '#0f766e'
  const flow = useRef<(Line2 | null)[]>([])
  useFrame((_, dt) => {
    for (const r of flow.current) if (r) (r.material as unknown as { dashOffset: number }).dashOffset -= dt * 0.1
  })
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (useStore.getState().mode !== 'atlas' || e.delta > 8) return
    e.stopPropagation()
    useStore.getState().pick('meridian', id)
  }
  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); useStore.getState().setHover('mer:' + id); document.body.style.cursor = 'pointer' }
  const out = () => { useStore.getState().setHover(null); document.body.style.cursor = '' }
  const polys = Object.values(lines).flat()
  return (
    <group name={'meridian-' + id}>
      {polys.map((pts, i) => (
        <group key={i}>
          <Line points={pts} color={color} lineWidth={selected ? 3.4 : hovered ? 2.6 : 1.7} transparent opacity={dim ? 0.18 : 0.95}
            depthWrite={false} renderOrder={0} onClick={click} onPointerOver={over} onPointerOut={out} />
          {selected && useStore.getState().layers.anim && (
            <Line ref={(r) => { flow.current[i] = r as unknown as Line2 | null }} points={pts} color="#ffffff" lineWidth={4.2} dashed dashSize={0.02} gapSize={0.08}
              transparent opacity={0.95} depthWrite={false} renderOrder={0} raycast={() => null} />
          )}
        </group>
      ))}
    </group>
  )
}

const _m = new THREE.Matrix4()
const _c = new THREE.Color()
interface Inst { code: string; side: 'L' | 'R' | 'M'; mer: string; p: V3 }
function AcuPoints({ g }: { g: BodyGeo }) {
  const acu = useAcu((s) => s.data)
  const sel = useStore((s) => s.selection)
  const showAll = useStore((s) => s.layers.points)
  const labels = useStore((s) => s.layers.labels)
  useEffect(() => { loadAcu() }, [])
  const insts = useMemo<Inst[]>(() => {
    if (!acu) return []
    const out: Inst[] = []
    for (const p of acu.points) {
      const q = g.points[p.code]
      if (!q) continue
      for (const side of ['L', 'R', 'M'] as const) { const v = q[side]; if (v) out.push({ code: p.code, side, mer: p.mer, p: v }) }
    }
    return out
  }, [acu, g])
  const selMer = sel?.kind === 'meridian' ? sel.id : sel?.kind === 'point' ? acu?.points.find((p) => p.code === sel.id)?.mer ?? null : null
  const ref = useRef<THREE.InstancedMesh>(null)
  const geom = useMemo(() => new THREE.SphereGeometry(1, 12, 10), [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0, transparent: true, depthWrite: false }), [])
  const visible = insts.filter((i) => showAll || i.mer === selMer)
  useEffect(() => {
    const m = ref.current
    if (!m) return
    visible.forEach((it, k) => {
      const isSel = sel?.kind === 'point' && sel.id === it.code
      const r = isSel ? 0.0075 : it.mer === selMer ? 0.0042 : 0.0034
      _m.makeScale(r, r, r).setPosition(it.p[0], it.p[1], it.p[2])
      m.setMatrixAt(k, _m)
      _c.set(isSel ? '#0f172a' : MERIDIAN_COLOR[it.mer] ?? '#0f766e')
      m.setColorAt(k, _c)
    })
    m.count = visible.length
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [visible, sel, selMer])
  if (!acu || !visible.length) return null
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (useStore.getState().mode !== 'atlas' || e.delta > 8 || e.instanceId === undefined) return
    e.stopPropagation()
    const it = visible[e.instanceId]
    if (it) useStore.getState().pick('point', it.code, it.side)
  }
  const selPt = sel?.kind === 'point' ? insts.filter((i) => i.code === sel.id) : []
  const merPts = labels && sel?.kind === 'meridian' ? insts.filter((i) => i.mer === sel.id && (i.side !== 'R')) : []
  const meta = (code: string) => acu.points.find((p) => p.code === code)
  return (
    <group name="acupoints">
      <instancedMesh name="acupoint-instances" ref={ref} args={[geom, mat, Math.max(1, insts.length)]} onClick={click} renderOrder={0} frustumCulled={false} />
      {merPts.map((i) => <Tag key={'mp' + i.code + i.side} position={i.p} className="pt-tag pt-label" text={i.code} />)}
      {selPt.map((i) => <Tag key={'sp' + i.side} position={i.p} className="pt-tag sel" text={`${i.code} ${meta(i.code)?.zh ?? ''}`} sub={i.side === 'M' ? undefined : i.side === 'L' ? '左' : '右'} dy={-18} />)}
    </group>
  )
}

export function Meridians() {
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const layers = useStore((s) => s.layers)
  const sel = useStore((s) => s.selection)
  const hover = useStore((s) => s.hover)
  const mode = useStore((s) => s.mode)
  const acu = useAcu((s) => s.data)
  if (!g || mode === 'micro') return null
  const selMer = sel?.kind === 'meridian' ? sel.id : sel?.kind === 'point' ? acu?.points.find((p) => p.code === sel.id)?.mer : null
  const ids = Object.keys(g.lines)
  const shown = ids.filter((id) => id === selMer || (M8.includes(id) ? layers.m8 : layers.m12))
  return (
    <group name="meridians" visible={mode === 'atlas'}>
      {shown.map((id) => (
        <MeridianLines key={sex + id} id={id} lines={g.lines[id] as unknown as Record<string, V3[][]>} selected={id === selMer} dim={!!selMer && id !== selMer} hovered={hover === 'mer:' + id} />
      ))}
      {(layers.points || sel?.kind === 'meridian' || sel?.kind === 'point') && <AcuPoints key={sex} g={g} />}
    </group>
  )
}
export { M14_CODES }
