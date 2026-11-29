import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Line } from '@react-three/drei'
import { Tag } from './Tag'
import { useFrame } from '@react-three/fiber'
import { useStore } from '../store'

const FLOOR = -0.082
/** Holographic floor rings, height ruler and a slow scanning plane. */
export function HudStage() {
  const mode = useStore((s) => s.mode)
  const ringGroup = useRef<THREE.Group>(null)
  const scan = useRef<THREE.Mesh>(null)
  const ruler = useRef<THREE.Group>(null)
  const ticks = useMemo(() => {
    const out: [number, number, number][][] = []
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2
      const r0 = i % 6 === 0 ? 0.6 : 0.63
      out.push([[Math.cos(a) * r0, 0, Math.sin(a) * r0], [Math.cos(a) * 0.66, 0, Math.sin(a) * 0.66]])
    }
    return out
  }, [])
  const scanMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#3ee0c8', transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
    [],
  )
  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime()
    if (ruler.current) {
      // keep the height ruler beside the body, facing the camera, from any orbit angle
      const a = Math.atan2(camera.position.x, camera.position.z - 0.09)
      ruler.current.rotation.y = a
      ruler.current.position.set(-0.52 * Math.cos(a), FLOOR, 0.09 + 0.52 * Math.sin(a))
    }
    if (ringGroup.current) ringGroup.current.rotation.y = t * 0.05
    if (scan.current) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      const y = FLOOR + ((Math.sin(t * 0.35) + 1) / 2) * 1.74
      scan.current.position.y = reduce ? -10 : y
      scanMat.opacity = mode === 'meditate' ? 0 : 0.05
    }
  })
  const rulerTicks = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.72]
  return (
    <group>
      <group position={[0, FLOOR, 0.09]}>
        <group ref={ringGroup}>
          {ticks.map((p, i) => <Line key={i} points={p} color="#3ee0c8" lineWidth={1} transparent opacity={0.35} />)}
        </group>
        {[0.25, 0.42, 0.72, 0.95].map((r, i) => (
          <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
            <ringGeometry args={[r, r + (i === 2 ? 0.006 : 0.0025), 96]} />
            <meshBasicMaterial color="#3ee0c8" transparent opacity={i === 2 ? 0.4 : 0.18} depthWrite={false} />
          </mesh>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <circleGeometry args={[0.42, 64]} />
          <meshBasicMaterial color="#0d5a57" transparent opacity={0.18} depthWrite={false} />
        </mesh>
      </group>
      {mode === 'atlas' && (
        <group ref={ruler} position={[-0.52, FLOOR, 0.09]}>
          <Line points={[[0, 0, 0], [0, 1.72, 0]]} color="#3ee0c8" lineWidth={1} transparent opacity={0.45} />
          {rulerTicks.map((h) => (
            <group key={h} position={[0, h, 0]}>
              <Line points={[[0, 0, 0], [h === 1.72 ? 0.06 : 0.03, 0, 0]]} color="#3ee0c8" lineWidth={1} transparent opacity={0.6} />
              <Tag position={[-0.02, 0, 0]} className="ruler-tag" dx={-22} text={h === 1.72 ? '1.72 m' : h.toFixed(2)} />
            </group>
          ))}
        </group>
      )}
      <mesh ref={scan} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.5, 0.09]} material={scanMat} raycast={() => null} renderOrder={7}>
        <ringGeometry args={[0.36, 0.42, 96]} />
      </mesh>
    </group>
  )
}
