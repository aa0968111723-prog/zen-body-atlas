import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Line } from '@react-three/drei'
import { Tag } from './Tag'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { chakraById, geo, type V3 } from '../data'
import { useStore } from '../store'
import { dashedRingTexture, glowTexture, ringTexture } from './textures'
import { medSequence } from '../lib/meditation'

export const GROUP_COLOR: Record<string, string> = { 地: '#ffb547', 人: '#ff6f9f', 天: '#b896ff' }
const LABEL_OFFSET: Record<string, V3> = {
  chanxin: [0.17, 0.085, 0.02], zhihui: [0.17, 0.035, 0.02], fayan: [0.17, -0.015, 0.02],
  mingxin: [-0.21, 0.03, 0.04], ruyi: [0.22, 0.0, 0.02], mingse: [-0.22, 0.0, 0.04], wuming: [0.22, -0.02, -0.03],
  wushi: [-0.2, -0.05, 0.0],
}

const _p = new THREE.Vector3()
interface MarkerProps { id: string; pos: V3; status: 'confirmed' | 'partial'; color: string; size?: number; region?: [number, number] }

function Marker({ id, pos, status, color, size = 1, region }: MarkerProps) {
  const core = useRef<THREE.Sprite>(null)
  const ring = useRef<THREE.Sprite>(null)
  const halo = useRef<THREE.Sprite>(null)
  const mats = useMemo(() => {
    const c = new THREE.Color(color)
    return {
      core: new THREE.SpriteMaterial({ map: glowTexture(), color: c, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true }),
      halo: new THREE.SpriteMaterial({ map: glowTexture(), color: c, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, opacity: 0.35 }),
      ring: new THREE.SpriteMaterial({ map: status === 'confirmed' ? ringTexture() : dashedRingTexture(), color: c, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true }),
    }
  }, [color, status])
  useFrame(({ clock, camera }) => {
    const st = useStore.getState()
    const t = clock.getElapsedTime()
    const near = THREE.MathUtils.clamp(camera.position.distanceTo(_p.set(pos[0], pos[1], pos[2])) / 2.6, 0.32, 1)
    const sel = st.selection?.kind === 'chakra' && st.selection.id === id
    let intensity = 1
    let scale = 1
    if (st.mode === 'meditate') {
      const seq = medSequence(st.medOrder)
      const active = st.medIndex >= 0 ? seq[st.medIndex] : null
      const doneIdx = seq.indexOf(id)
      if (active === id) { intensity = 1.6; scale = 1.5 + 0.18 * Math.sin(t * 1.4) }
      else if (st.medIndex >= 0 && doneIdx >= 0 && doneIdx < st.medIndex) { intensity = 0.55; scale = 0.9 }
      else intensity = st.medIndex < 0 ? 0.8 : 0.22
    } else if (sel) { intensity = 1.5; scale = 1.35 + 0.12 * Math.sin(t * 3) }
    else if (st.selection && st.selection.kind === 'chakra') intensity = 0.45
    else if (st.selection) { intensity = 0.18; scale = 0.6 }
    const partial = status === 'partial'
    const s = 0.05 * size * scale * near
    if (core.current) {
      core.current.scale.set(partial ? s * 0.45 : s, (partial ? s * 0.45 : s) * (region ? 2.4 : 1), 1)
      mats.core.opacity = Math.min(1, (partial ? 0.55 : 0.95) * intensity)
    }
    if (halo.current) {
      const h = s * 3.2 * (1 + 0.06 * Math.sin(t * 2 + pos[1] * 9))
      halo.current.scale.set(h, h * (region ? 1.9 : 1), 1)
      mats.halo.opacity = 0.22 * intensity
    }
    if (ring.current) {
      const r = s * 2.1
      ring.current.scale.set(r, r, 1)
      mats.ring.rotation = t * (partial ? -0.35 : 0.5)
      mats.ring.opacity = Math.min(1, 0.85 * intensity)
    }
  })
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return
    e.stopPropagation()
    if (useStore.getState().mode === 'micro') return
    useStore.getState().select({ kind: 'chakra', id })
  }
  return (
    <group position={pos}>
      <sprite ref={halo} material={mats.halo} renderOrder={10} raycast={() => null} />
      <sprite ref={core} material={mats.core} renderOrder={11} onClick={onClick} />
      <sprite ref={ring} material={mats.ring} renderOrder={12} raycast={() => null} />
      {region && (
        <Line points={[[0, region[0] - pos[1], 0], [0, region[1] - pos[1], 0]]} color={color} lineWidth={1.4} dashed dashSize={0.012} gapSize={0.01} transparent opacity={0.7} depthTest={false} renderOrder={12} />
      )}
    </group>
  )
}

export const LABEL_IDS = ['wushi', 'wuming', 'mingse', 'ruyi', 'mingxin', 'fayan', 'zhihui', 'chanxin'] as const
/** DOM label elements, registered by ui/ChakraLabels; positioned every frame by LabelProjector. */
export const labelEls = new Map<string, HTMLElement>()

function labelAnchor(id: string): V3 {
  const G = geo.chakras
  if (id === 'ruyi') return (G.ruyi.pair ?? [[0, 1, 0]])[0]
  return G[id as 'wushi'].pos as V3
}
export function labelPos(id: string): V3 {
  const a = labelAnchor(id)
  const off = LABEL_OFFSET[id] ?? [0.2, 0, 0]
  return [a[0] + off[0], a[1] + off[1], a[2] + off[2]]
}

function Label({ id }: { id: string }) {
  const c = chakraById.get(id)
  const anchor = labelAnchor(id)
  const at = labelPos(id)
  const off = LABEL_OFFSET[id] ?? [0.2, 0, 0]
  const color = GROUP_COLOR[c?.group ?? '地']
  const selected = useStore((s) => s.selection?.kind === 'chakra' && s.selection.id === id)
  if (!c) return null
  const elbow: V3 = [at[0] - Math.sign(off[0]) * 0.03, at[1], at[2]]
  return <Line points={[anchor, elbow, at]} color={color} lineWidth={1} transparent opacity={selected ? 0.95 : 0.5} depthTest={false} renderOrder={9} />
}

const _v = new THREE.Vector3()
function LabelProjector() {
  const pts = useMemo(() => Object.fromEntries(LABEL_IDS.map((id) => [id, labelPos(id)])), [])
  useFrame(({ camera, size }) => {
    for (const id of LABEL_IDS) {
      const el = labelEls.get(id)
      if (!el) continue
      const p = pts[id]
      _v.set(p[0], p[1], p[2]).project(camera)
      const vis = _v.z < 1 && Math.abs(_v.x) < 1.3 && Math.abs(_v.y) < 1.3
      el.style.visibility = vis ? 'visible' : 'hidden'
      const x = (_v.x * 0.5 + 0.5) * size.width
      const y = (-_v.y * 0.5 + 0.5) * size.height
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
    }
  })
  return null
}

export function Chakras() {
  const show = useStore((s) => s.layers.chakras)
  const labels = useStore((s) => s.layers.labels)
  const mode = useStore((s) => s.mode)
  const selection = useStore((s) => s.selection)
  if (mode === 'micro') return null
  if (!show && mode !== 'meditate') return null
  const G = geo.chakras
  const col = (id: string) => GROUP_COLOR[chakraById.get(id)?.group ?? '地']
  const ms = G.mingse
  const selMingse = selection?.kind === 'chakra' && selection.id === 'mingse'
  const selFayan = selection?.kind === 'chakra' && selection.id === 'fayan'
  return (
    <group name="chakras">
      {(['wushi', 'mingse', 'mingxin', 'zhihui', 'chanxin'] as const).map((id) => (
        <Marker key={id} id={id} pos={G[id].pos as V3} status="confirmed" color={col(id)} size={id === 'zhihui' || id === 'chanxin' ? 0.62 : 1} />
      ))}
      <Marker id="wuming" pos={G.wuming.pos as V3} status="confirmed" color={col('wuming')} region={[G.wuming.region!.yMin, G.wuming.region!.yMax]} />
      <Marker id="fayan" pos={G.fayan.pos as V3} status="partial" color={col('fayan')} size={0.62} />
      {(G.ruyi.pair ?? []).map((p, i) => <Marker key={i} id="ruyi" pos={p} status="partial" color={col('ruyi')} size={0.9} />)}
      {/* 名色 depth: navel skin -> two disputed depth candidates */}
      {ms.navel && ms.depthCandidates && (
        <group>
          <Line points={[ms.navel, [ms.navel[0], ms.navel[1], ms.navel[2] - 0.065]]} color={col('mingse')} lineWidth={1.2} dashed dashSize={0.006} gapSize={0.005} transparent opacity={0.75} depthTest={false} renderOrder={9} />
          {ms.depthCandidates.map((d, di) => (
            <group key={d.label} position={[ms.navel![0], ms.navel![1], ms.navel![2] - d.depth_m]}>
              <mesh renderOrder={12}>
                <sphereGeometry args={[0.004, 10, 8]} />
                <meshBasicMaterial color="#fff2c8" depthTest={false} transparent />
              </mesh>
              {selMingse && (
                <Tag className="depth-tag" text={d.label + '？'} dx={di ? 64 : -64} dy={di ? 12 : -12} />
              )}
            </group>
          ))}
        </group>
      )}
      {selFayan && G.fayan.alt && (
        <group>
          <Marker id="fayan" pos={G.fayan.alt.pos} status="partial" color="#8fa0ff" size={0.4} />
          <Tag position={[G.fayan.alt.pos[0] + 0.1, G.fayan.alt.pos[1] - 0.04, G.fayan.alt.pos[2]]} className="depth-tag" text="腦下垂體（爭議）" />
        </group>
      )}
      {labels && mode === 'atlas' && (!selection || selection.kind === 'chakra') && (
        <group>
          {LABEL_IDS.map((id) => <Label key={id} id={id} />)}
          <LabelProjector />
        </group>
      )}
    </group>
  )
}
