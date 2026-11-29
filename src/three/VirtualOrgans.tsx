import { Tag } from './Tag'
import { geo, type V3 } from '../data'
import { useStore } from '../store'
import { dashedRingTexture } from './textures'
import * as THREE from 'three'
import { useMemo } from 'react'

/** Structures without a mesh in the BodyParts3D pack: shown as dashed markers when selected. */
export const VIRTUAL_POS: Record<string, V3> = {
  pineal: geo.deep.pineal, pituitary: geo.deep.pituitary, third_ventricle: geo.deep.third_ventricle, thyroid: [0, 1.35, 0.118],
}
export function VirtualOrgans() {
  const sel = useStore((s) => s.selection)
  const mode = useStore((s) => s.mode)
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: dashedRingTexture(), color: '#9ff7ea', depthTest: false, transparent: true, blending: THREE.AdditiveBlending }), [])
  if (mode !== 'atlas' || sel?.kind !== 'organ' || !VIRTUAL_POS[sel.id]) return null
  const p = VIRTUAL_POS[sel.id]
  return (
    <group position={p}>
      <sprite material={mat} scale={[0.045, 0.045, 1]} renderOrder={12} />
      <Tag position={[0.07, 0.02, 0]} className="depth-tag" text="示意點・模型無此網格" />
    </group>
  )
}
