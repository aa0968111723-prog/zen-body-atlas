import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { loadGLB } from '../loaders'
import { useBodyGLTF } from '../useBody'
import { createHoloMaterial, tissueFor } from '../materials'
import { labelTexture } from '../textures'
import { useStore } from '../../store'
import { D, stagesFor, Z_MAX } from './stages'
import { CardiacTissue, Chromosome, LiverLobule, Nucleosomes, Nucleus, TTAGGG } from './procedural'

/** Wrap an object so that it is centred and its largest dimension = size */
function normalize(obj: THREE.Object3D, size = 1) {
  const box = new THREE.Box3().setFromObject(obj)
  const s = box.getSize(new THREE.Vector3())
  const c = box.getCenter(new THREE.Vector3())
  const k = size / Math.max(s.x, s.y, s.z)
  const g = new THREE.Group()
  obj.position.sub(c)
  const inner = new THREE.Group()
  inner.add(obj)
  inner.scale.setScalar(k)
  g.add(inner)
  return g
}

function useMicroModels() {
  const [m, setM] = useState<{ cell: GLTF; dna: GLTF; telo: GLTF } | null>(null)
  useEffect(() => {
    let alive = true
    Promise.all([loadGLB('models/micro/cell.glb'), loadGLB('models/micro/dna_helix.glb'), loadGLB('models/micro/telomere.glb')]).then(
      ([cell, dna, telo]) => alive && setM({ cell, dna, telo }),
      (e) => console.error('[micro] load failed', e),
    )
    return () => { alive = false }
  }, [])
  return m
}

function prepFade(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    const mats = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : []
    for (const mat of mats) {
      if (mat.userData.baseOpacity === undefined) {
        mat.userData.baseOpacity = mat.opacity
        mat.transparent = true
      }
    }
  })
}
function applyFade(root: THREE.Object3D, f: number) {
  root.visible = f > 0.005
  if (!root.visible) return
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    const mats = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : []
    for (const mat of mats) {
      const sm = mat as THREE.ShaderMaterial
      if (sm.uniforms?.uFade) sm.uniforms.uFade.value = f
      else if (sm.uniforms?.uDim) sm.uniforms.uDim.value = f
      else mat.opacity = (mat.userData.baseOpacity ?? 1) * f
      mat.depthWrite = f > 0.85 && (mat.userData.baseOpacity ?? 1) > 0.6 && !(sm.uniforms?.uFade || sm.uniforms?.uDim)
    }
  })
}

export default function MicroScene() {
  const body = useBodyGLTF()
  const models = useMicroModels()
  const branch = useStore((s) => s.microBranch)
  const stages = useMemo(() => stagesFor(branch), [branch])
  const { gl, camera } = useThree()
  const zCur = useRef(useStore.getState().microZ)
  const groups = useRef<(THREE.Group | null)[]>([])
  const labelCache = useRef(new Map<string, THREE.Texture>())
  const labelTex = (t: string, c: string) => {
    const k = t + c
    let x = labelCache.current.get(k)
    if (!x) { x = labelTexture(t, c, 'bold 72px system-ui, sans-serif').tex; labelCache.current.set(k, x) }
    return x
  }

  useEffect(() => {
    camera.position.set(0, 0.35, 3.2)
    camera.lookAt(0, 0, 0)
  }, [camera])

  // stage objects built from GLBs
  const objs = useMemo(() => {
    if (!body || !models) return null
    const holo = createHoloMaterial('#d9a88a', 0.22)
    const bodyGroup = new THREE.Group()
    let organMesh: THREE.Object3D | null = null
    body.scene.updateMatrixWorld(true)
    body.scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || m.name === 'skin-depth') return
      const key = m.userData.key ?? m.name
      const tint = new THREE.Color(tissueFor(key).c)
      const mm = new THREE.Mesh(m.geometry, key === 'skin' ? holo : new THREE.MeshStandardMaterial({ color: tint ?? (m.material as THREE.MeshStandardMaterial).color?.clone() ?? new THREE.Color('#f88'), transparent: true, opacity: 0.85, emissive: new THREE.Color('#000') }))
      m.matrixWorld.decompose(mm.position, mm.quaternion, mm.scale)
      const want = branch === 'heart' ? 'heart' : 'liver'
      if (key === want) {
        const mat = mm.material as THREE.MeshStandardMaterial
        mat.emissive = mat.color.clone().multiplyScalar(0.9)
        const om = new THREE.Mesh(m.geometry, new THREE.MeshStandardMaterial({ color: mat.color.clone(), emissive: mat.color.clone().multiplyScalar(0.35), roughness: 0.5, transparent: true }))
        m.matrixWorld.decompose(om.position, om.quaternion, om.scale)
        organMesh = om
      }
      bodyGroup.add(mm)
    })
    // body normalised to height 1 around (0,0.78,0.09)
    const bodyN = new THREE.Group()
    const bb = new THREE.Box3().setFromObject(bodyGroup)
    const bc = bb.getCenter(new THREE.Vector3())
    bodyGroup.position.set(-bc.x, -bc.y, -bc.z)
    const bodyS = new THREE.Group(); bodyS.scale.setScalar(1 / Math.max(0.5, bb.max.y - bb.min.y)); bodyS.add(bodyGroup); bodyN.add(bodyS)
    const holder = new THREE.Group()
    holder.add(organMesh ?? new THREE.Mesh(new THREE.SphereGeometry(0.05)))
    const organN = normalize(holder, 1)
    const cell = normalize(models.cell.scene.clone(true), 1)
    cell.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh && m.name.includes('membrane')) {
        const mat = (m.material as THREE.MeshStandardMaterial).clone()
        mat.opacity = 0.22; mat.transparent = true; mat.side = THREE.DoubleSide; mat.depthWrite = false
        m.material = mat
      }
    })
    const dna = normalize(models.dna.scene.clone(true), 1)
    const telo = normalize(models.telo.scene.clone(true), 1)
    for (const o of [bodyN, organN, cell, dna, telo]) prepFade(o)
    return { bodyN, organN, cell, dna, telo }
  }, [body, models, branch])

  // input: wheel + pinch
  useEffect(() => {
    const el = gl.domElement
    const setZ = (z: number) => useStore.getState().setMicro({ microZ: Math.max(0, Math.min(Z_MAX, z)), microAuto: false })
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      setZ(useStore.getState().microZ + e.deltaY * 0.0016)
    }
    const pts = new Map<number, { x: number; y: number }>()
    let lastD = 0
    const onDown = (e: PointerEvent) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }) }
    const onMove = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size === 2) {
        const [a, b] = [...pts.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (lastD > 0) setZ(useStore.getState().microZ + Math.log2(d / lastD) * 0.9)
        lastD = d
      }
    }
    const onUp = (e: PointerEvent) => { pts.delete(e.pointerId); lastD = 0 }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
    }
  }, [gl])

  // absolute (double precision) stage centres in "body units"
  const centres = useMemo(() => {
    const c: [number, number, number][] = [[0, 0, 0]]
    for (let j = 1; j < stages.length; j++) {
      const a = stages[j - 1].anchor
      const k = Math.pow(10, -(j - 1) * D)
      const p = c[j - 1]
      c.push([p[0] + a[0] * k, p[1] + a[1] * k, p[2] + a[2] * k])
    }
    return c
  }, [stages])

  useFrame((_, dt) => {
    const st = useStore.getState()
    if (st.microAuto) {
      const nz = Math.min(Z_MAX, st.microZ + dt * 0.32)
      st.setMicro({ microZ: nz, microAuto: nz < Z_MAX })
    }
    const target = useStore.getState().microZ
    zCur.current += (target - zCur.current) * Math.min(1, dt * 4)
    const z = zCur.current
    if (Math.abs(st.microZView - z) > 0.004) st.setMicro({ microZView: z })
    // focus point
    const i = Math.max(0, Math.min(stages.length - 1, Math.floor(z)))
    const t = Math.max(0, Math.min(1, z - i))
    const sm = t * t * (3 - 2 * t)
    const a = centres[i]
    const b = centres[Math.min(stages.length - 1, i + 1)]
    const F = [a[0] + (b[0] - a[0]) * sm, a[1] + (b[1] - a[1]) * sm, a[2] + (b[2] - a[2]) * sm]
    const last = stages.length - 1
    const zv = z > last ? last + (z - last) * 0.3 : z // gentle final push at atomic scale
    const view = Math.pow(10, zv * D) * 1.6
    for (let j = 0; j < stages.length; j++) {
      const g = groups.current[j]
      if (!g) continue
      const r = z - j
      let f = j === 0 ? 1 : smooth(-0.95, -0.45, r)
      if (j < stages.length - 1) f *= 1 - smooth(0.25, 0.68, r)
      const sc = Math.pow(10, -j * D) * view
      g.position.set((centres[j][0] - F[0]) * view, (centres[j][1] - F[1]) * view, (centres[j][2] - F[2]) * view)
      g.scale.setScalar(sc)
      applyFade(g, f)
    }
  })

  if (!objs) return null
  const content: React.ReactNode[] = [
    <primitive key="b" object={objs.bodyN} />,
    <primitive key="o" object={objs.organN} />,
    branch === 'heart' ? <CardiacTissue key="t" /> : <LiverLobule key="t" />,
    <primitive key="c" object={objs.cell} />,
    <Nucleus key="n" />,
    <Chromosome key="ch" />,
    <primitive key="tl" object={objs.telo} />,
    <Nucleosomes key="ns" />,
    <primitive key="d" object={objs.dna} />,
    <TTAGGG key="tt" labelTex={labelTex} />,
  ]
  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[2, 3, 4]} intensity={2} />
      <hemisphereLight args={["#ffffff", "#cbd5e1", 0.8]} />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.5} rotateSpeed={0.6} target={[0, 0, 0]} makeDefault />
      {content.map((c, j) => (
        <group key={j} ref={(g) => { groups.current[j] = g; if (g) prepFade(g) }} name={'stage-' + stages[j].id}>
          {c}
        </group>
      ))}
    </>
  )
}
function smooth(e0: number, e1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}
