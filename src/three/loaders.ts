import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const BASE = import.meta.env.BASE_URL
let draco: DRACOLoader | null = null
function makeLoader(withDraco: boolean, manager?: THREE.LoadingManager) {
  const l = new GLTFLoader(manager)
  l.setMeshoptDecoder(MeshoptDecoder)
  if (withDraco) {
    if (!draco) {
      // three r18x ships its own bundled decoder URLs; no CDN is used
      draco = new DRACOLoader()
    }
    l.setDRACOLoader(draco)
  }
  return l
}

const cache = new Map<string, Promise<GLTF>>()
/** Load a GLB with Meshopt; on failure retry the Draco fallback (if given). */
/** Some packed GLBs ship without normals: compute smooth ones so lighting / fresnel work. */
function ensureNormals(g: GLTF) {
  g.scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals()
    const mats = Array.isArray(m.material) ? m.material : [m.material]
    for (const mat of mats) {
      const sm = mat as THREE.MeshStandardMaterial
      if (sm.flatShading) { sm.flatShading = false; sm.needsUpdate = true }
    }
  })
  return g
}
export function loadGLB(url: string, fallback?: string, onProgress?: (p: number) => void): Promise<GLTF> {
  const key = url
  const hit = cache.get(key)
  if (hit) return hit
  const p = new Promise<GLTF>((res, reject) => {
    const resolve = (g: GLTF) => res(ensureNormals(g))
    const prog = (e: ProgressEvent) => {
      if (onProgress && e.lengthComputable) onProgress(e.loaded / e.total)
    }
    makeLoader(false).load(BASE + url, resolve, prog, (err) => {
      if (!fallback) return reject(err)
      console.warn('[atlas] meshopt load failed, trying draco fallback')
      makeLoader(true).load(BASE + fallback, resolve, prog, reject)
    })
  })
  cache.set(key, p)
  return p
}
