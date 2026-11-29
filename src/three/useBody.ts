import { useEffect, useState } from 'react'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { loadGLB } from './loaders'
import { useStore } from '../store'
import { loadGeo, type Sex } from '../data/body'

export type MeshLayer = 'core' | 'spine' | 'neuro' | 'vessels' | 'repro' | 'skeleton'
export const layerUrl = (sex: Sex, layer: MeshLayer) => `models/${sex}/${layer}.glb`

export function loadLayer(sex: Sex, layer: MeshLayer, onProgress?: (p: number) => void) {
  return loadGLB(layerUrl(sex, layer), undefined, onProgress)
}

/** core mesh + per-body geometry JSON for the current sex; drives the loader overlay */
let lastSex: Sex | null = null
export function startBodyLoad(sex: Sex = useStore.getState().sex) {
  const { setLoad } = useStore.getState()
  if (lastSex !== sex) setLoad({ loaded: false, progress: 0, loadError: null })
  lastSex = sex
  const p = Promise.all([loadLayer(sex, 'core', (x) => setLoad({ progress: Math.min(0.95, x) })), loadGeo(sex)])
  p.then(
    () => { if (useStore.getState().sex === sex) setLoad({ progress: 1, loaded: true }) },
    (e: unknown) => setLoad({ loadError: String((e as Error)?.message ?? e) }),
  )
  return p
}

export function useLayerGLTF(sex: Sex, layer: MeshLayer, enabled = true): GLTF | null {
  const [g, setG] = useState<{ key: string; gltf: GLTF } | null>(null)
  const key = sex + '/' + layer
  useEffect(() => {
    if (!enabled) return
    let alive = true
    loadLayer(sex, layer).then((x) => alive && setG({ key, gltf: x }), (e) => console.error('[atlas] layer load failed', key, e))
    return () => { alive = false }
  }, [sex, layer, enabled, key])
  return g && g.key === key ? g.gltf : null
}

/** core GLB of the current sex (used by the micro-zoom scene) */
export function useBodyGLTF(): GLTF | null {
  const sex = useStore((s) => s.sex)
  return useLayerGLTF(sex, 'core', true)
}
