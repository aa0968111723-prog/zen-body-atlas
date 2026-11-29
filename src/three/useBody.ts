import { useEffect, useState } from 'react'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { loadGLB } from './loaders'
import { useStore } from '../store'

export const BODY_URL = 'models/body_organs.glb'
export const BODY_FALLBACK = 'models/body_organs.draco.glb'

let bodyPromise: Promise<GLTF> | null = null
export function startBodyLoad() {
  if (!bodyPromise) {
    const { setLoad } = useStore.getState()
    bodyPromise = loadGLB(BODY_URL, BODY_FALLBACK, (p) => setLoad({ progress: Math.min(0.97, p) }))
    bodyPromise.then(
      () => setLoad({ progress: 1, loaded: true }),
      (e: unknown) => setLoad({ loadError: String((e as Error)?.message ?? e) }),
    )
  }
  return bodyPromise
}
export function useBodyGLTF(): GLTF | null {
  const [g, setG] = useState<GLTF | null>(null)
  useEffect(() => {
    let alive = true
    startBodyLoad().then((x) => alive && setG(x), () => {})
    return () => { alive = false }
  }, [])
  return g
}
