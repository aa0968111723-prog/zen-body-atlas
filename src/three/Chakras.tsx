import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Line } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { chakraById, type V3 } from '../data'
import { useGeo, type BodyGeo } from '../data/body'
import { useStore } from '../store'
import { discTexture, dashedRingTexture, dottedRingTexture, ringTexture, softHaloTexture } from './textures'
import { medSequence } from '../lib/meditation'
import { pick } from '../lib/select'

/** 天/人/地 group colours (used only on dots and side bars; text stays ink) */
export const GROUP_COLOR: Record<string, string> = { 地: '#c2410c', 人: '#be185d', 天: '#6d28d9' }
export const LABEL_IDS = ['wushi', 'wuming', 'mingse', 'ruyi', 'mingxin', 'fayan', 'zhihui', 'chanxin'] as const
/** label offsets (m, body frame) – spread the crowded head trio vertically */
const LABEL_OFFSET: Record<string, V3> = {
  chanxin: [0.2, 0.12, 0.02], zhihui: [0.2, 0.03, 0.02], fayan: [-0.21, -0.01, 0.02],
  mingxin: [-0.24, 0.03, 0.04], ruyi: [0.25, 0.0, 0.02], mingse: [-0.25, 0.0, 0.04], wuming: [0.25, -0.03, -0.03], wushi: [-0.23, -0.06, 0.0],
}
export const labelEls = new Map<string, HTMLElement>()
const leaderObjs = new Map<string, THREE.Object3D>()

export function chakraAnchor(g: BodyGeo, id: string): V3 | null {
  const a = g.chakras[id]
  if (!a) return null
  if (id === 'ruyi' && a.pair) return [(a.pair[0][0] + a.pair[1][0]) / 2, (a.pair[0][1] + a.pair[1][1]) / 2, (a.pair[0][2] + a.pair[1][2]) / 2]
  return a.pos ?? null
}
export function labelPos(g: BodyGeo, id: string): V3 | null {
  const a = id === 'ruyi' ? g.chakras.ruyi?.pair?.[0] ?? null : chakraAnchor(g, id)
  if (!a) return null
  const o = LABEL_OFFSET[id] ?? [0.2, 0, 0]
  return [a[0] + o[0], a[1] + o[1], a[2] + o[2]]
}

const _p = new THREE.Vector3()
function Marker({ id, pos, kind, color, size = 1 }: { id: string; pos: V3; kind: 'solid' | 'dashed' | 'dotted'; color: string; size?: number }) {
  const core = useRef<THREE.Sprite>(null)
  const ring = useRef<THREE.Sprite>(null)
  const halo = useRef<THREE.Sprite>(null)
  const mats = useMemo(() => {
    const c = new THREE.Color(color)
    const o = { depthTest: false, depthWrite: false, transparent: true }
    return {
      core: new THREE.SpriteMaterial({ map: discTexture(), color: c, ...o }),
      halo: new THREE.SpriteMaterial({ map: softHaloTexture(), color: c, opacity: 0.5, ...o }),
      ring: new THREE.SpriteMaterial({ map: kind === 'solid' ? ringTexture() : kind === 'dashed' ? dashedRingTexture() : dottedRingTexture(), color: c, ...o }),
    }
  }, [color, kind])
  useFrame(({ clock, camera }) => {
    const st = useStore.getState()
    const t = clock.getElapsedTime()
    const near = THREE.MathUtils.clamp(camera.position.distanceTo(_p.set(pos[0], pos[1], pos[2])) / 2.6, 0.3, 1)
    const sel = st.selection?.kind === 'chakra' && st.selection.id === id
    let a = 1, scale = 1, haloOn = 0
    if (st.mode === 'meditate') {
      const seq = medSequence(st.medOrder)
      const active = st.medIndex >= 0 ? seq[st.medIndex] : null
      const di = seq.indexOf(id)
      if (active === id) { scale = 1.45 + 0.15 * Math.sin(t * 1.4); haloOn = 1 }
      else if (st.medIndex >= 0 && di >= 0 && di < st.medIndex) { a = 0.6; scale = 0.85 }
      else a = st.medIndex < 0 ? 0.9 : 0.35
    } else if (sel) { scale = 1.3 + 0.1 * Math.sin(t * 3); haloOn = 1 }
    else if (st.selection?.kind === 'chakra') a = 0.55
    else if (st.selection) { a = 0.3; scale = 0.7 }
    const s = 0.034 * size * scale * near
    const solid = kind === 'solid'
    core.current?.scale.set(solid ? s : s * 0.55, solid ? s : s * 0.55, 1)
    mats.core.opacity = a * (solid ? 1 : 0.85)
    const h = s * (2.6 + 0.4 * Math.sin(t * 2.2))
    halo.current?.scale.set(h, h, 1)
    mats.halo.opacity = 0.45 * haloOn
    ring.current?.scale.set(s * 1.75, s * 1.75, 1)
    mats.ring.rotation = t * (solid ? 0.3 : -0.3)
    mats.ring.opacity = a
  })
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || useStore.getState().mode === 'micro') return
    e.stopPropagation()
    if (useStore.getState().mode === 'meditate') return
    pick('chakra', id)
  }
  return (
    <group position={pos} name={'chakra-' + id}>
      <sprite ref={halo} material={mats.halo} renderOrder={20} raycast={() => null} />
      <sprite ref={ring} material={mats.ring} renderOrder={22} raycast={() => null} />
      <sprite ref={core} material={mats.core} renderOrder={21} onClick={click} />
      {/* invisible enlarged hit target (>= 44 px on phones) */}
      <mesh onClick={click} visible={false}><sphereGeometry args={[0.03, 8, 6]} /></mesh>
    </group>
  )
}

function LabelLeaders({ g }: { g: BodyGeo }) {
  const sel = useStore((s) => (s.selection?.kind === 'chakra' ? s.selection.id : null))
  return (
    <>
      {LABEL_IDS.map((id) => {
        const a = id === 'ruyi' ? g.chakras.ruyi?.pair?.[0] : chakraAnchor(g, id)
        const at = labelPos(g, id)
        if (!a || !at) return null
        const c = GROUP_COLOR[chakraById.get(id)?.group ?? '地']
        const elbow: V3 = [at[0] - Math.sign(at[0] - a[0]) * 0.035, at[1], at[2]]
        return <Line key={id} ref={(o) => { if (o) leaderObjs.set(id, o as unknown as THREE.Object3D); else leaderObjs.delete(id) }} points={[a, elbow, at]} color={c} lineWidth={1} transparent opacity={sel === id ? 0.95 : 0.45} depthTest={false} renderOrder={19} />
      })}
    </>
  )
}

const _v = new THREE.Vector3()
function LabelProjector({ g }: { g: BodyGeo }) {
  const pts = useMemo(() => Object.fromEntries(LABEL_IDS.map((id) => [id, labelPos(g, id)])), [g])
  useFrame(({ camera, size }) => {
    // project, then greedy de-overlap: the selected label wins, then anatomical order; hidden labels also hide their leader
    const sel = useStore.getState().selection
    const selId = sel?.kind === 'chakra' ? sel.id : null
    const order = [...LABEL_IDS].sort((a, b) => (a === selId ? -1 : b === selId ? 1 : 0))
    const placed: { x0: number; y0: number; x1: number; y1: number }[] = []
    for (const id of order) {
      const el = labelEls.get(id)
      const p = pts[id]
      const leader = leaderObjs.get(id)
      if (!el || !p) { if (leader) leader.visible = false; continue }
      _v.set(p[0], p[1], p[2]).project(camera)
      const x = (_v.x * 0.5 + 0.5) * size.width, y = (-_v.y * 0.5 + 0.5) * size.height
      let vis = _v.z < 1 && Math.abs(_v.x) < 1.25 && Math.abs(_v.y) < 1.25
      const w = el.offsetWidth || 60, h = el.offsetHeight || 26
      const r = { x0: x - w / 2 - 2, y0: y - h / 2 - 2, x1: x + w / 2 + 2, y1: y + h / 2 + 2 }
      if (vis && (r.x0 < 0 || r.x1 > size.width)) vis = false
      if (vis && placed.some((q) => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0)) vis = false
      if (vis) placed.push(r)
      el.style.visibility = vis ? 'visible' : 'hidden'
      el.dataset.hidden = vis ? '' : 'overlap'
      if (leader) leader.visible = vis
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
    }
  })
  return null
}

export function Chakras() {
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const show = useStore((s) => s.layers.chakras)
  const labels = useStore((s) => s.layers.labels)
  const mode = useStore((s) => s.mode)
  const selection = useStore((s) => s.selection)
  const selfInner = useStore((s) => s.selfInner)
  if (!g || mode === 'micro' || (mode === 'self' && !selfInner) || (!show && mode !== 'meditate' && mode !== 'self')) return null
  const C = g.chakras
  const col = (id: string) => GROUP_COLOR[chakraById.get(id)?.group ?? '地']
  const sel = selection?.kind === 'chakra' ? selection.id : null
  const m = C.mingse
  return (
    <group name="chakras">
      {(['wushi', 'mingxin', 'zhihui', 'chanxin'] as const).map((id) => C[id]?.pos && <Marker key={id} id={id} pos={C[id].pos as V3} kind="solid" color={col(id)} />)}
      {m?.pos && m.navel && (
        <>
          <Marker id="mingse" pos={m.pos} kind="solid" color={col('mingse')} />
          {/* navel (skin) -> depth candidates: 一寸三分 / 三指寬 */}
          <Line points={[m.navel, [m.navel[0], m.navel[1], m.navel[2] - (m.depthCandidates?.[1]?.depth_m ?? 0.055)]]} color={col('mingse')} lineWidth={1.2} dashed dashSize={0.006} gapSize={0.005} depthTest={false} renderOrder={19} transparent opacity={sel === 'mingse' ? 0.95 : 0.5} />
          {sel === 'mingse' && m.depthCandidates?.map((d) => (
            <mesh key={d.label} position={[m.navel![0], m.navel![1], m.navel![2] - d.depth_m]} renderOrder={23}>
              <sphereGeometry args={[0.0045, 12, 10]} /><meshBasicMaterial color="#ffffff" depthTest={false} transparent />
            </mesh>
          ))}
        </>
      )}
      {C.ruyi?.pair?.map((p, i) => <Marker key={'ruyi' + i} id="ruyi" pos={p} kind="dashed" color={col('ruyi')} size={0.85} />)}
      {C.fayan?.pos && <Marker id="fayan" pos={C.fayan.pos} kind="dashed" color={col('fayan')} size={0.85} />}
      {C.fayan?.alt && sel === 'fayan' && <Marker id="fayan" pos={C.fayan.alt.pos} kind="dotted" color={col('fayan')} size={0.7} />}
      {C.chanxin?.ref && sel === 'chanxin' && (
        <Line points={[C.chanxin.ref, C.chanxin.pos as V3]} color={col('chanxin')} lineWidth={1.2} dashed dashSize={0.008} gapSize={0.006} depthTest={false} renderOrder={19} transparent opacity={0.85} />
      )}
      {C.wuming?.region && C.wuming.pos && (
        <>
          <Marker id="wuming" pos={C.wuming.pos} kind="dashed" color={col('wuming')} size={0.9} />
          <Line points={[[C.wuming.pos[0] - 0.02, C.wuming.region.yMax, C.wuming.pos[2]], [C.wuming.pos[0], C.wuming.region.yMax, C.wuming.pos[2]], [C.wuming.pos[0], C.wuming.region.yMin, C.wuming.pos[2]], [C.wuming.pos[0] - 0.02, C.wuming.region.yMin, C.wuming.pos[2]]]}
            color={col('wuming')} lineWidth={2} depthTest={false} renderOrder={19} transparent opacity={sel === 'wuming' ? 1 : 0.6} />
        </>
      )}
      {labels && mode === 'atlas' && <LabelLeaders g={g} />}
      <LabelProjector g={g} />
    </group>
  )
}
