import { useMemo } from 'react'
import * as THREE from 'three'
import { Html } from '@react-three/drei'
import { geo } from '../data'
import { useStore } from '../store'

const COL: Record<string, string> = { upper: '#7fd8ff', middle: '#ffd27a', lower: '#ff8fb1' }
export function Sanjiao() {
  const on = useStore((s) => s.layers.sanjiao)
  const mode = useStore((s) => s.mode)
  const sel = useStore((s) => s.selection)
  const mats = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(COL).map(([k, c]) => [
          k,
          new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
        ]),
      ),
    [],
  )
  const edge = useMemo(() => new THREE.MeshBasicMaterial({ color: '#bff', transparent: true, opacity: 0.35, depthWrite: false }), [])
  if (mode !== 'atlas' || (!on && sel?.id !== 'sanjiao')) return null
  return (
    <group name="sanjiao">
      {geo.sanjiao.map((z) => {
        const h = z.yMax - z.yMin
        const cy = (z.yMin + z.yMax) / 2
        return (
          <group key={z.id} position={[0, cy, 0.085]}>
            <mesh scale={[0.2, 1, 0.135]} material={mats[z.id]} renderOrder={6} raycast={() => null}>
              <cylinderGeometry args={[1, 1, h - 0.004, 48, 1, true]} />
            </mesh>
            <mesh position={[0, h / 2, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.2, 0.135, 1]} material={edge} renderOrder={6} raycast={() => null}>
              <ringGeometry args={[0.985, 1, 64]} />
            </mesh>
            <Html position={[-0.27, 0, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
              <div className="zone-tag" style={{ borderColor: COL[z.id], color: COL[z.id] }}>{z.label}</div>
            </Html>
          </group>
        )
      })}
    </group>
  )
}
