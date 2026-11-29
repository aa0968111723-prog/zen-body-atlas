import { useEffect, useId, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { create } from 'zustand'

/**
 * Lightweight world-anchored DOM tags (replacement for drei <Html>):
 * a <Tag> inside the Canvas registers an anchor; <TagLayer> (plain DOM, outside the Canvas)
 * renders the text; <TagProjector> moves every tag once per frame. No extra React roots.
 */
export interface TagSpec { id: string; className: string; text: string; sub?: string; dx?: number; dy?: number; color?: string }
interface TagStore { tags: TagSpec[]; put: (t: TagSpec) => void; drop: (id: string) => void }
export const useTags = create<TagStore>((set) => ({
  tags: [],
  put: (t) => set((s) => ({ tags: [...s.tags.filter((x) => x.id !== t.id), t] })),
  drop: (id) => set((s) => ({ tags: s.tags.filter((x) => x.id !== id) })),
}))
const anchors = new Map<string, THREE.Object3D>()
const els = new Map<string, HTMLElement>()

export function Tag({ position = [0, 0, 0], className, text, sub, dx, dy, color }: { position?: [number, number, number] } & Omit<TagSpec, 'id'>) {
  const id = useId()
  const ref = useRef<THREE.Group>(null)
  useEffect(() => {
    if (ref.current) anchors.set(id, ref.current)
    return () => { anchors.delete(id); useTags.getState().drop(id) }
  }, [id])
  useEffect(() => {
    useTags.getState().put({ id, className, text, sub, dx, dy, color })
  }, [id, className, text, sub, dx, dy, color])
  return <group ref={ref} position={position} />
}

const _v = new THREE.Vector3()
export function TagProjector() {
  useFrame(({ camera, size }) => {
    for (const [id, el] of els) {
      const o = anchors.get(id)
      if (!o) continue
      o.getWorldPosition(_v)
      let vis = o.visible
      for (let p = o.parent; p && vis; p = p.parent) vis = p.visible
      _v.project(camera)
      vis = vis && _v.z < 1 && Math.abs(_v.x) < 1.2 && Math.abs(_v.y) < 1.2
      el.style.visibility = vis ? 'visible' : 'hidden'
      if (!vis) continue
      const x = (_v.x * 0.5 + 0.5) * size.width + (Number(el.dataset.dx) || 0)
      const y = (-_v.y * 0.5 + 0.5) * size.height + (Number(el.dataset.dy) || 0)
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
    }
  })
  return null
}

export function TagLayer() {
  const tags = useTags((s) => s.tags)
  return (
    <div className="tag-layer" aria-hidden>
      {tags.map((t) => (
        <div
          key={t.id}
          ref={(el) => { if (el) els.set(t.id, el); else els.delete(t.id) }}
          className={'tag ' + t.className}
          data-dx={t.dx ?? 0}
          data-dy={t.dy ?? 0}
          style={{ visibility: 'hidden', ...(t.color ? { color: t.color, borderColor: t.color } : {}) }}
        >
          {t.text}{t.sub && <span>{t.sub}</span>}
        </div>
      ))}
    </div>
  )
}
