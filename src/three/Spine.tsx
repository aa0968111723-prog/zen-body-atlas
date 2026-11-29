import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Tag } from './Tag'
import { useGeo, type BodyGeo } from '../data/body'
import { useStore } from '../store'
import type { V3 } from '../data'
import { animClock, NERVE_CYCLE } from '../lib/physio'

const SHOW_LEVEL = new Set(['C1', 'C7', 'T1', 'T6', 'T12', 'L1', 'L5'])

/** BodyParts3D male has only an upper-cervical cord stub: draw a derived cord through the canal to the conus (L1/L2). */
function DerivedCord({ path }: { path: V3[] }) {
  const geom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)))
    const g = new THREE.TubeGeometry(curve, 200, 0.0045, 10, false)
    // taper toward the conus
    const pos = g.attributes.position as THREE.BufferAttribute
    const n = 200 + 1, r = 11
    const c = new THREE.Vector3(), v = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      curve.getPointAt(Math.min(1, t), c)
      const k = t > 0.82 ? Math.max(0.25, 1 - (t - 0.82) / 0.18 * 0.75) : 1
      for (let j = 0; j < r; j++) {
        const idx = i * r + j
        v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(k).add(c)
        pos.setXYZ(idx, v.x, v.y, v.z)
      }
    }
    g.computeVertexNormals()
    return { g, curve }
  }, [path])
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#f0c24a', roughness: 0.4, clearcoat: 0.6, transparent: true, opacity: 0.95 }), [])
  return (
    <group>
      <mesh geometry={geom.g} material={mat} name="derived-cord" raycast={() => null} />
      <Impulse curve={geom.curve} />
    </group>
  )
}

function Impulse({ curve }: { curve: THREE.Curve<THREE.Vector3> }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m) return
    const st = useStore.getState()
    const am = st.mode === 'anim'
    const on = am ? st.animKind === 'nerve' : st.layers.anim
    m.visible = on
    if (!on) return
    const t = am ? Math.min(1, (animClock.t % NERVE_CYCLE) / (NERVE_CYCLE * 0.8)) : (clock.getElapsedTime() * 0.35) % 1
    curve.getPointAt(t, m.position)
    m.scale.setScalar(1 + 0.3 * Math.sin(clock.getElapsedTime() * 12))
  })
  return (
    <mesh ref={ref} renderOrder={25}>
      <sphereGeometry args={[0.0065, 14, 12]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthTest={false} />
    </mesh>
  )
}

function MeshCordImpulse({ g }: { g: BodyGeo }) {
  const curve = useMemo(() => {
    const pts = Object.values(g.spine.cord).map((c) => new THREE.Vector3(...c.c)).sort((a, b) => b.y - a.y)
    return pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : null
  }, [g])
  return curve ? <Impulse curve={curve} /> : null
}

function Nerves({ g }: { g: BodyGeo }) {
  const sel = useStore((s) => s.selection)
  const labels = useStore((s) => s.layers.labels)
  const selLevel = sel?.kind === 'part' && sel.id.startsWith('vert_') ? sel.id.slice(5) : null
  const lv = g.spine.levels
  return (
    <group name="spinal-nerves">
      {Object.entries(g.spine.nerves).map(([n, e]) => {
        const hi = selLevel !== null && (e.between.split('/')[0] === selLevel || e.between.split('/')[1] === selLevel)
        const from = lv[e.between.split('/')[0]]?.canal
        return (['L', 'R'] as const).map((s) => {
          const p = e[s]
          const out: V3 = [p[0] + (p[0] - g.midlineX) * 1.4, p[1] - 0.006, p[2] + 0.004]
          return (
            <group key={n + s}>
              <Line points={from ? [[from[0], p[1], from[2]], p, out] : [p, out]} color={hi ? '#b45309' : '#d4a017'} lineWidth={hi ? 3 : 1.6} transparent opacity={0.95} renderOrder={2} />
              {hi && labels && s === 'L' && <Tag position={out} className="nv-tag" text={`${n} 脊神經`} sub={`${e.between} 椎間孔`} dx={46} />}
            </group>
          )
        })
      })}
    </group>
  )
}

function LevelTags({ g }: { g: BodyGeo }) {
  const entries = Object.entries(g.spine.levels).filter(([k, v]) => SHOW_LEVEL.has(k) && v.spinous)
  return (
    <group name="spine-levels">
      {entries.map(([k, v]) => <Tag key={k} position={[g.midlineX - 0.05, v.body[1], v.spinous![2] - 0.01]} className="lv-tag" text={k} />)}
    </group>
  )
}

export function SpineExtras() {
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const spine = useStore((s) => s.layers.spine)
  const neuro = useStore((s) => s.layers.neuro)
  const labels = useStore((s) => s.layers.labels)
  const mode = useStore((s) => s.mode)
  const animNerve = useStore((s) => s.mode === 'anim' && s.animKind === 'nerve')
  if (!g || (mode !== 'atlas' && !animNerve)) return null
  const showNeuro = neuro || animNerve
  return (
    <group name="spine-extras">
      {showNeuro && g.spine.cordPath && <DerivedCord path={g.spine.cordPath} />}
      {showNeuro && !g.spine.cordPath && <MeshCordImpulse g={g} />}
      {showNeuro && <Nerves g={g} />}
      {spine && labels && <LevelTags g={g} />}
    </group>
  )
}
