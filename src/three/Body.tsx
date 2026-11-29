import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useLayerGLTF, startBodyLoad, type MeshLayer } from './useBody'
import { createHoloMaterial, createOrganMaterial, tissueFor } from './materials'
import { organById, organByMesh } from '../data'
import { useStore, type LayerKey } from '../store'
import { medSequence } from '../lib/meditation'
import { useGeoStore, type Sex } from '../data/body'

/** legacy export (micro scene tints its organ copies with these) */
export const ORGAN_TINT: Record<string, string> = new Proxy({}, { get: (_t, k: string) => tissueFor(k).c }) as Record<string, string>

interface Entry { mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; key: string; layer: LayerKey; base: THREE.Color; c: THREE.Vector3; anim: 'heart' | 'lung' | null }
const ALL_LAYERS: MeshLayer[] = ['core', 'spine', 'neuro', 'vessels', 'repro', 'skeleton']

function layerOf(key: string, file: MeshLayer): LayerKey {
  if (file !== 'core') return file as LayerKey
  if (key === 'skin') return 'skin'
  const g = organByMesh.get(key)?.group
  return (g ?? 'other') as LayerKey
}

export const CHAKRA_MESH: Record<string, string[]> = {
  zhihui: ['pineal'], chanxin: ['third_ventricle'], fayan: ['hypothalamus', 'pituitary'], mingxin: ['heart'], ruyi: ['left_kidney', 'right_kidney'],
}
/** selected mesh keys: organ -> its mesh; part -> itself; sanjiao zone -> member organs */
export function selectedKeys(): Set<string> {
  const s = useStore.getState().selection
  if (!s) return new Set()
  if (s.kind === 'organ') { const m = organById.get(s.id)?.mesh; return new Set(m ? [m] : []) }
  if (s.kind === 'part') return new Set([s.id])
  if (s.kind === 'chakra') return new Set(CHAKRA_MESH[s.id] ?? [])
  return new Set()
}

function LayerMeshes({ sex, file, enabled }: { sex: Sex; file: MeshLayer; enabled: boolean }) {
  const gltf = useLayerGLTF(sex, file, enabled)
  const entries = useRef<Entry[]>([])
  const skin = useRef<{ mesh: THREE.Mesh; mat: THREE.ShaderMaterial; pre: THREE.Mesh } | null>(null)
  const root = useMemo(() => {
    if (!gltf) return null
    const r = gltf.scene.clone(true)
    const list: Entry[] = []
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const key = m.name || m.parent?.name || ''
      m.userData.key = key
      if (key === 'skin') {
        const mat = createHoloMaterial()
        m.material = mat
        m.renderOrder = 2
        m.raycast = () => {}
        const pre = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true }))
        pre.renderOrder = 1
        pre.raycast = () => {}
        m.add(pre)
        skin.current = { mesh: m, mat, pre }
        return
      }
      const t = tissueFor(key)
      const base = new THREE.Color(t.c)
      const mat = createOrganMaterial(base, t.k)
      m.material = mat
      m.renderOrder = 0
      m.geometry.computeBoundingBox()
      const c = new THREE.Vector3()
      m.geometry.boundingBox?.getCenter(c)
      const anim = key === 'heart' ? 'heart' : key.endsWith('_lung') ? 'lung' : null
      list.push({ mesh: m, mat, key, layer: layerOf(key, file), base, c, anim })
    })
    entries.current = list
    return r
  }, [gltf, file])

  useEffect(() => {
    if (file === 'core' && gltf) startBodyLoad(sex)
  }, [file, gltf, sex])

  useFrame(({ clock }) => {
    const st = useStore.getState()
    const t = clock.getElapsedTime()
    const med = st.mode === 'meditate'
    const sel = selectedKeys()
    if (med && st.medIndex >= 0) for (const k of CHAKRA_MESH[medSequence(st.medOrder)[st.medIndex]] ?? []) sel.add(k)
    const zone = st.selection?.kind === 'sanjiao' ? st.selection.id : null
    const zg = zone ? useGeoStore.getState()[sex]?.sanjiao.zones.find((z) => z.id === zone) : null
    const zoneOrgans = zg ? new Set(zg.organs) : null
    const focusOthers = sel.size > 0 || !!zoneOrgans
    const busy = st.layers.m12 || st.layers.m8 || st.layers.points || st.selection?.kind === 'meridian' || st.selection?.kind === 'point'
    if (skin.current) {
      const { mesh, mat } = skin.current
      mesh.visible = st.layers.skin || med
      const target = (st.opacity.skin ?? 0.32) * (med ? 0.9 : busy ? 1.15 : focusOthers ? 0.7 : 1)
      mat.uniforms.uOpacity.value = THREE.MathUtils.lerp(mat.uniforms.uOpacity.value, target, 0.1)
      mat.uniforms.uTime.value = t
      mat.uniforms.uScan.value = st.layers.anim && !med && !busy ? 1 : 0
    }
    const beat = (() => { const ph = (t * 72 / 60) % 1; return Math.exp(-Math.pow((ph - 0.08) / 0.05, 2)) + 0.45 * Math.exp(-Math.pow((ph - 0.3) / 0.06, 2)) })()
    const breath = 0.5 - 0.5 * Math.cos((t * 2 * Math.PI) / 5)
    for (const e of entries.current) {
      const on = (med ? e.layer === 'zang' || e.layer === 'fu' || e.layer === 'other' : st.layers[e.layer]) || sel.has(e.key)
      e.mesh.visible = on
      if (!on) continue
      const isSel = sel.has(e.key) || (zoneOrgans?.has(e.key) ?? false)
      const isHover = st.hover === e.key
      const layerOp = st.opacity[e.layer] ?? 1
      const target = med ? (isSel ? 0.85 : 0.14) : focusOthers && !isSel ? 0.16 : isSel ? Math.max(layerOp, 0.95) : layerOp
      e.mat.opacity = THREE.MathUtils.lerp(e.mat.opacity, target, 0.12)
      e.mat.depthWrite = e.mat.opacity > 0.6
      e.mat.transparent = e.mat.opacity < 0.999
      const pulse = isSel ? 0.18 + 0.12 * Math.sin(t * 3.2) : isHover ? 0.14 : 0
      e.mat.emissive.copy(e.base).multiplyScalar(pulse)
      let s = 1
      if (st.layers.anim && e.anim === 'heart') s = 1 + 0.03 * beat
      if (st.layers.anim && e.anim === 'lung') s = 1 + 0.022 * breath
      e.mesh.scale.setScalar(s)
      e.mesh.position.copy(e.c).multiplyScalar(1 - s)
    }
  })

  if (!root) return null
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    useStore.getState().setHover((e.object as THREE.Mesh).userData.key as string)
    document.body.style.cursor = 'pointer'
  }
  const out = () => { useStore.getState().setHover(null); document.body.style.cursor = '' }
  const click = (e: ThreeEvent<MouseEvent>) => {
    const st = useStore.getState()
    if (st.mode !== 'atlas' || e.delta > 8) return
    e.stopPropagation()
    const key = (e.object as THREE.Mesh).userData.key as string
    const o = organByMesh.get(key)
    if (o) st.pick('organ', o.id)
    else st.pick('part', key)
  }
  return <primitive object={root} onPointerOver={over} onPointerOut={out} onClick={click} />
}

export function Body() {
  const sex = useStore((s) => s.sex)
  const layers = useStore((s) => s.layers)
  const mode = useStore((s) => s.mode)
  const sel = useStore((s) => s.selection)
  const want = (f: MeshLayer) => f === 'core' || layers[f as LayerKey] || (f === 'neuro' && (sel?.kind === 'chakra' || mode === 'meditate')) || (f === 'spine' && sel?.kind === 'part' && /^(vert_|disc_|sacrum|coccyx)/.test(sel.id))
  useEffect(() => {
    const st = useStore.getState()
    if (sel?.kind === 'part' && /^(vert_|disc_|sacrum|coccyx)/.test(sel.id) && !st.layers.spine) st.setLayer('spine', true)
    if (sel?.kind === 'part' && /^(cord_|pineal|pituitary|hypothalamus|third_ventricle|lateral_|fourth_|cerebral_|spinal_cord)/.test(sel.id) && !st.layers.neuro) st.setLayer('neuro', true)
  }, [sel])
  if (mode === 'micro') return null
  return (
    <group name={'body-' + sex}>
      {ALL_LAYERS.map((f) => <LayerMeshes key={sex + f} sex={sex} file={f} enabled={want(f)} />)}
    </group>
  )
}
