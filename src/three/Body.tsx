import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useBodyGLTF } from './useBody'
import { createHoloMaterial, createOrganMaterial } from './materials'
import { organById, organByMesh } from '../data'
import { useStore } from '../store'

interface OrganEntry { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; base: THREE.Color; group: string; key: string }

export function Body() {
  const gltf = useBodyGLTF()
  const layers = useStore((s) => s.layers)
  const mode = useStore((s) => s.mode)
  const selection = useStore((s) => s.selection)
  const hover = useStore((s) => s.hover)
  const holo = useMemo(() => createHoloMaterial(), [])
  const prepassMat = useMemo(
    () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true, side: THREE.FrontSide }),
    [],
  )
  const organs = useRef<OrganEntry[]>([])
  const prepass = useRef<THREE.Mesh | null>(null)
  const skinRef = useRef<THREE.Mesh | null>(null)

  const scene = useMemo(() => {
    if (!gltf) return null
    const root = gltf.scene
    const list: OrganEntry[] = []
    const meshes: THREE.Mesh[] = []
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o.name !== 'skin-depth') meshes.push(o as THREE.Mesh)
    })
    meshes.forEach((m) => {
      if (m.userData.prepared) return
      m.userData.prepared = true
      const key = (m.parent && m.parent !== root ? m.parent.name : '') || m.name
      const name = organByMesh.has(m.name) ? m.name : key
      m.userData.key = name
      if (name === 'skin') {
        m.material = holo
        m.renderOrder = 1
        m.raycast = () => {}
        skinRef.current = m
        if (!prepass.current) {
          const p = new THREE.Mesh(m.geometry, prepassMat)
          p.renderOrder = 2
          p.raycast = () => {}
          p.name = 'skin-depth'
          m.add(p)
          prepass.current = p
        }
        return
      }
      const src = m.material as THREE.MeshStandardMaterial
      const base = (src.color ?? new THREE.Color('#ff8888')).clone()
      const mat = createOrganMaterial(base)
      m.material = mat
      m.renderOrder = 0
      const info = organByMesh.get(name)
      list.push({ mesh: m, mat, base, group: info?.group ?? 'other', key: name })
    })
    organs.current = list
    return root
  }, [gltf, holo, prepassMat])

  // layer visibility
  useEffect(() => {
    for (const o of organs.current) {
      const g = o.group as 'zang' | 'fu' | 'other'
      o.mesh.visible = mode === 'meditate' ? true : layers[g]
    }
    if (skinRef.current) skinRef.current.visible = layers.skin || mode === 'meditate'
    if (prepass.current) prepass.current.visible = true
  }, [layers, mode, scene])

  const selOrganMesh = selection?.kind === 'organ' ? (organByIdMesh(selection.id) ?? '') : ''
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    holo.uniforms.uTime.value = t
    const med = mode === 'meditate'
    holo.uniforms.uDim.value = THREE.MathUtils.lerp(holo.uniforms.uDim.value, med ? 0.55 : 1, 0.05)
    holo.uniforms.uScan.value = med ? 0 : 1
    for (const o of organs.current) {
      const isSel = selOrganMesh && pairMatch(selOrganMesh, o.key)
      const isHover = hover === o.key
      const dimOthers = !!selOrganMesh && !isSel
      const targetOpacity = med ? 0.12 : dimOthers ? 0.22 : 0.88
      o.mat.opacity = THREE.MathUtils.lerp(o.mat.opacity, targetOpacity, 0.12)
      o.mat.depthWrite = o.mat.opacity > 0.5
      const pulse = isSel ? 0.55 + 0.35 * Math.sin(t * 3) : isHover ? 0.45 : 0.16
      o.mat.emissive.copy(o.base).multiplyScalar(pulse)
    }
  })

  if (!scene) return null
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const k = (e.object as THREE.Mesh).userData.key as string
    useStore.getState().setHover(k)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    useStore.getState().setHover(null)
    document.body.style.cursor = ''
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (useStore.getState().mode !== 'atlas') return
    if (e.delta > 8) return
    e.stopPropagation()
    const k = (e.object as THREE.Mesh).userData.key as string
    const info = organByMesh.get(k)
    if (!info) return
    useStore.getState().select({ kind: 'organ', id: info.id })
    useStore.getState().requestView('focus')
  }
  return <primitive object={scene} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick} />
}

function organByIdMesh(id: string) {
  return organById.get(id)?.mesh ?? null
}
/** lungs/kidneys/adrenals: selecting one side highlights that mesh only */
function pairMatch(sel: string, key: string) {
  return sel === key
}
