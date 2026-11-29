import { useFrame } from '@react-three/fiber'
import { useStore } from '../store'
import { animClock } from '../lib/physio'

/** advances the pausable physiology clock (animation mode only); slow-motion factor animSlow */
export function AnimClock() {
  useFrame((_, dt) => {
    const st = useStore.getState()
    if (st.mode !== 'anim' || !st.animPlaying) return
    animClock.t += Math.min(dt, 0.1) / Math.max(1, st.animSlow)
  })
  return null
}
