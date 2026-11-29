import { Suspense, lazy } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { Body } from './Body'
import { Meridians } from './Meridians'
import { Chakras } from './Chakras'
import { Sanjiao } from './Sanjiao'
import { HudStage } from './HudStage'
import { CameraRig } from './CameraRig'
import { VirtualOrgans } from './VirtualOrgans'
import { useStore } from '../store'
import { DebugHook } from './DebugHook'
import { TagProjector } from './Tag'

const MicroScene = lazy(() => import('./micro/MicroScene'))
const FXQ = typeof location === 'undefined' ? '' : (new URLSearchParams(location.search).get('fx') ?? '')
const FX = FXQ !== '0'

function Lights() {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[1.5, 3, 2.5]} intensity={1.3} color="#e8ffff" />
      <directionalLight position={[-2, 1, -2]} intensity={0.7} color="#3ee0c8" />
      <pointLight position={[0, 1.1, 1.2]} intensity={0.8} distance={3} color="#9ff" />
    </>
  )
}

export function Scene() {
  const mode = useStore((s) => s.mode)
  const mobile = typeof window !== 'undefined' && window.innerWidth < 760
  return (
    <Canvas
      className="scene"
      dpr={[1, mobile ? 1.5 : 2]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
      camera={{ position: [0.9, 0.95, 3.3], fov: 35, near: 0.01, far: 60 }}
      onPointerMissed={(e) => {
        if (e.type === 'click' && useStore.getState().mode === 'atlas') useStore.getState().select(null)
      }}
    >
      <color attach="background" args={['#02070b']} />
      <fog attach="fog" args={['#02070b', 5, 14]} />
      <AdaptiveDpr pixelated={false} />
      <DebugHook />
      <TagProjector />
      {mode !== 'micro' ? (
        <>
          <Lights />
          <Body />
          <Meridians />
          <Chakras />
          <Sanjiao />
          <VirtualOrgans />
          <HudStage />
          <CameraRig />
        </>
      ) : (
        <Suspense fallback={null}>
          <MicroScene />
        </Suspense>
      )}
      {FX && (
      <EffectComposer multisampling={0} enableNormalPass={false}>
        {FXQ !== 'v' ? <Bloom mipmapBlur={FXQ !== 'b'} intensity={mode === 'meditate' ? 1.25 : 0.85} luminanceThreshold={0.22} luminanceSmoothing={0.25} radius={0.7} /> : <></>}
        <Vignette eskil={false} offset={0.25} darkness={0.75} />
      </EffectComposer>
      )}
    </Canvas>
  )
}
