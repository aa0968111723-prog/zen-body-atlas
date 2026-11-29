import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Html, Line } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import type { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { geo, MERIDIAN_COLOR, meridianById, type MeridianGeo } from '../data'
import { useStore } from '../store'

function MeridianLines({ g, selected, dim, hovered }: { g: MeridianGeo; selected: boolean; dim: boolean; hovered: boolean }) {
  const color = MERIDIAN_COLOR[g.id] ?? '#7ff'
  const flowRefs = useRef<(Line2 | null)[]>([])
  useFrame((_, dt) => {
    for (const r of flowRefs.current) {
      if (!r) continue
      const m = r.material as unknown as { dashOffset: number }
      m.dashOffset -= dt * 0.12
    }
  })
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (useStore.getState().mode !== 'atlas' || e.delta > 8) return
    e.stopPropagation()
    useStore.getState().select({ kind: 'meridian', id: g.id })
  }
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    useStore.getState().setHover('mer:' + g.id)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    useStore.getState().setHover(null)
    document.body.style.cursor = ''
  }
  const sides = Object.entries(g.lines)
  return (
    <group name={'meridian-' + g.id}>
      {sides.map(([side, pts], i) => (
        <group key={side}>
          <Line
            points={pts}
            color={color}
            lineWidth={selected ? 3.2 : hovered ? 2.4 : 1.5}
            transparent
            opacity={dim ? 0.16 : selected ? 1 : 0.72}
            depthWrite={false}
            renderOrder={3}
            onClick={onClick}
            onPointerOver={onOver}
            onPointerOut={onOut}
          />
          {selected && (
            <Line
              ref={(r) => { flowRefs.current[i] = r as unknown as Line2 | null }}
              points={pts}
              color="#ffffff"
              lineWidth={4.5}
              dashed
              dashSize={0.025}
              gapSize={0.09}
              transparent
              opacity={0.9}
              depthWrite={false}
              renderOrder={3}
            />
          )}
        </group>
      ))}
    </group>
  )
}

function Acupoints({ g }: { g: MeridianGeo }) {
  const color = MERIDIAN_COLOR[g.id] ?? '#7ff'
  const pts = g.points['L'] ?? []
  const geom = useMemo(() => new THREE.SphereGeometry(0.0055, 10, 8), [])
  const labels = useStore((s) => s.layers.labels)
  return (
    <group>
      {pts.map((p, i) => {
        const meta = g.pointMeta[i]
        return (
          <group key={i} position={p}>
            <mesh geometry={geom} renderOrder={4}>
              <meshBasicMaterial color={meta?.code ? '#ffffff' : color} transparent opacity={meta?.code ? 0.95 : 0.5} depthTest={false} />
            </mesh>
            {labels && meta?.code && (
              <Html center distanceFactor={1.6} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
                <div className="pt-label">{meta.name}<span>{meta.code}</span></div>
              </Html>
            )}
          </group>
        )
      })}
    </group>
  )
}

export function Meridians() {
  const m12 = useStore((s) => s.layers.m12)
  const m8 = useStore((s) => s.layers.m8)
  const selection = useStore((s) => s.selection)
  const hover = useStore((s) => s.hover)
  const mode = useStore((s) => s.mode)
  if (mode !== 'atlas') return null
  const selId = selection?.kind === 'meridian' ? selection.id : null
  return (
    <group name="meridians">
      {geo.meridians.map((g) => {
        const info = meridianById.get(g.id)
        const on = (info?.group === 'twelve_regular' ? m12 : m8) || selId === g.id
        if (!on) return null
        return (
          <MeridianLines key={g.id} g={g} selected={selId === g.id} dim={!!selId && selId !== g.id} hovered={hover === 'mer:' + g.id} />
        )
      })}
      {selId && meridianGeo(selId) && <Acupoints g={meridianGeo(selId) as MeridianGeo} />}
    </group>
  )
}
function meridianGeo(id: string) {
  return geo.meridians.find((m) => m.id === id)
}
