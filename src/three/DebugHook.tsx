import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'

/** Exposes the three.js state for automated smoke tests (read-only use). */
export function DebugHook() {
  const state = useThree()
  useEffect(() => {
    ;(window as unknown as { __atlas: unknown }).__atlas = { scene: state.scene, gl: state.gl, camera: state.camera }
  }, [state.scene, state.gl, state.camera])
  return null
}
