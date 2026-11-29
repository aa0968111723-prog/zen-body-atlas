import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useLayerGLTF, startBodyLoad, type MeshLayer } from './useBody'
import { createHoloMaterial, createOrganMaterial, tissueFor } from './materials'
import { organById, organByMesh } from '../data'
import { useStore, type LayerKey } from '../store'
import { medSequence } from '../lib/meditation'
import { useGeoStore, type Sex } from '../data/body'
import { breathState, heartState, physioTime } from '../lib/physio'

/** legacy export (micro scene tints its organ copies with these) */
export const ORGAN_TINT: Record<string, string> = new Proxy({}, { get: (_t, k: string) => tissueFor(k).c }) as Record<string, string>

interface Entry { mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; key: string; layer: LayerKey; base: THREE.Color; c: THREE.Vector3; p0: THREE.Vector3; s0: THREE.Vector3; anim: 'heart' | 'lung' | 'diaphragm' | null }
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
      if (!m.isMesh || m.name === 'skin-depth') return
      const key = m.name || m.parent?.name || ''
      m.userData.key = key
      if (key === 'skin') {
        const mat = createHoloMaterial()
        m.material = mat
        m.renderOrder = 2
        m.raycast = () => {}
        const pre = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true }))
        pre.renderOrder = 1
        pre.name = 'skin-depth'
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
      const anim = key === 'heart' ? 'heart' : key.endsWith('_lung') ? 'lung' : key === 'diaphragm' ? 'diaphragm' : null
      list.push({ mesh: m, mat, key, layer: layerOf(key, file), base, c, p0: m.position.clone(), s0: m.scale.clone(), anim })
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
    const animMode = st.mode === 'anim'
    const sel = selectedKeys()
    if (med && st.medIndex >= 0) for (const k of CHAKRA_MESH[medSequence(st.medOrder)[st.medIndex]] ?? []) sel.add(k)
    const zone = st.selection?.kind === 'sanjiao' ? st.selection.id : null
    const zg = zone ? useGeoStore.getState()[sex]?.sanjiao.zones.find((z) => z.id === zone) : null
    const zoneOrgans = zg ? new Set(zg.organs) : null
    const focusOthers = sel.size > 0 || !!zoneOrgans
    const busy = st.layers.m12 || st.layers.m8 || st.layers.points || st.selection?.kind === 'meridian' || st.selection?.kind === 'point'
    const self = st.mode === 'self'
    const inner = self && st.selfInner
    const geo = useGeoStore.getState()[sex]
    const clipY = self ? geo?.self?.clipY ?? 99 : 99
    if (skin.current) {
      const { mesh, mat, pre } = skin.current
      mesh.visible = st.layers.skin || med || self
      pre.visible = !self
      mat.uniforms.uClipY.value = clipY
      mat.uniforms.uSolid.value = THREE.MathUtils.lerp(mat.uniforms.uSolid.value, self && !inner ? 1 : 0, 0.15)
      mat.uniforms.uFlat.value = self && inner ? 1 : 0
      const target = self ? (inner ? 0.16 : 0.6) : (st.opacity.skin ?? 0.32) * (med ? 0.9 : busy ? 1.15 : focusOthers ? 0.7 : 1)
      mat.uniforms.uOpacity.value = THREE.MathUtils.lerp(mat.uniforms.uOpacity.value, target, 0.1)
      mat.uniforms.uTime.value = t
      mat.uniforms.uScan.value = st.layers.anim && !med && !busy ? 1 : 0
    }
    const am = st.mode === 'anim'
    const pt = physioTime(t)
    const heartOn = am ? st.animKind === 'heart' : st.layers.anim
    const lungOn = am ? st.animKind === 'breath' : st.layers.anim
    const vol = heartState(pt, am ? st.animRate : 75).vol
    const breath = breathState(pt, am && st.animKind === 'breath' ? st.animRate : 12).v
    const animFocus = am ? (st.animKind === 'heart' ? new Set(['heart']) : st.animKind === 'breath' ? new Set(['left_lung', 'right_lung', 'diaphragm', 'trachea', 'bronchus_left', 'bronchus_right', 'bronchi']) : null) : null
    if (animFocus) for (const k of animFocus) sel.add(k)
    for (const e of entries.current) {
      const inside = e.layer === 'zang' || e.layer === 'fu' || e.layer === 'other'
      const bone = e.layer === 'spine' || (e.layer === 'skeleton' && /^(rib\d|sternum|clavicle|hip|scapula)/.test(e.key))
      const cy = geo?.parts[e.key]?.centroid[1] ?? 0
      const on = self
        ? cy < clipY && ((inner && (inside || bone || e.layer === 'repro')) || (inner && sel.has(e.key)))
        : (med || animMode ? inside || (animMode && st.animKind === 'nerve' && e.layer === 'neuro') : st.layers[e.layer]) || sel.has(e.key)
      e.mesh.visible = on
      if (!on) continue
      const isSel = sel.has(e.key) || (zoneOrgans?.has(e.key) ?? false)
      const isHover = st.hover === e.key
      const layerOp = st.opacity[e.layer] ?? 1
      const target = self ? (isSel ? 0.95 : bone ? 0.28 : focusOthers ? 0.3 : 0.75) : med || animMode ? (isSel ? 0.9 : animMode ? 0.22 : 0.14) : focusOthers && !isSel ? 0.16 : isSel ? Math.max(layerOp, 0.95) : layerOp
      e.mat.opacity = THREE.MathUtils.lerp(e.mat.opacity, target, 0.12)
      e.mat.depthWrite = e.mat.opacity > 0.6
      e.mat.transparent = e.mat.opacity < 0.999
      const pulse = isSel ? 0.18 + 0.12 * Math.sin(t * 3.2) : isHover ? 0.14 : 0
      e.mat.emissive.copy(e.base).multiplyScalar(pulse)
      // visual amplitudes are 示意 (not measured): heart volume proxy, lung expansion, diaphragm descent
      let s = 1, dy = 0
      if (heartOn && e.anim === 'heart') s = 0.955 + 0.045 * vol
      if (lungOn && e.anim === 'lung') s = 1 + 0.03 * breath
      if (lungOn && e.anim === 'diaphragm') dy = -0.012 * breath
      // keep the quantization node transform (KHR_mesh_quantization): scale about the mesh centre
      e.mesh.scale.copy(e.s0).multiplyScalar(s)
      e.mesh.position.copy(e.c).multiply(e.s0).multiplyScalar(1 - s).add(e.p0)
      e.mesh.position.y += dy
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
    if ((st.mode !== 'atlas' && st.mode !== 'self') || e.delta > 8) return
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
  const want = (f: MeshLayer) => f === 'core' || layers[f as LayerKey] || (f === 'neuro' && (sel?.kind === 'chakra' || mode === 'meditate' || mode === 'anim')) || (f === 'vessels' && mode === 'anim') || (mode === 'self' && (f === 'spine' || f === 'skeleton' || f === 'repro')) || false
  useEffect(() => {
    // selecting a structure that lives in an optional layer file switches that layer on
    if (!sel || (sel.kind !== 'part' && sel.kind !== 'organ')) return
    const st = useStore.getState()
    const key = sel.kind === 'organ' ? organById.get(sel.id)?.mesh : sel.id
    const g = useGeoStore.getState()[st.sex]
    if (!key || !g) return
    for (const f of ['spine', 'neuro', 'vessels', 'repro', 'skeleton'] as const) if (g.layers[f]?.includes(key) && !st.layers[f]) st.setLayer(f, true)
  }, [sel])
  if (mode === 'micro') return null
  return (
    <group name={'body-' + sex}>
      {ALL_LAYERS.map((f) => <LayerMeshes key={sex + f} sex={sex} file={f} enabled={want(f)} />)}
    </group>
  )
}
