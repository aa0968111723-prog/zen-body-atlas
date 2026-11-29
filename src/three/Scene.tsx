import { Suspense, lazy, useEffect } from 'react'
import * as THREE from 'three'
import { Canvas, useThree } from '@react-three/fiber'
import { AdaptiveDpr, ContactShadows } from '@react-three/drei'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Body } from './Body'
import { Meridians } from './Meridians'
import { Chakras } from './Chakras'
import { Sanjiao } from './Sanjiao'
import { SpineExtras } from './Spine'
import { CameraRig } from './CameraRig'
import { useStore } from '../store'
import { DebugHook } from './DebugHook'
import { TagProjector } from './Tag'
import { useGeo } from '../data/body'
import { AnimClock } from './AnimClock'
import { SelfView } from './SelfView'

const MicroScene = lazy(() => import('./micro/MicroScene'))

/** Neutral studio: local RoomEnvironment (no network HDRI) + soft key / fill / rim. */
function Studio() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl)
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.55
    return () => { env.dispose(); pm.dispose() }
  }, [gl, scene])
  return (
    <>
      <hemisphereLight args={['#ffffff', '#d6d3ce', 0.75]} />
      <directionalLight position={[1.6, 3.2, 2.6]} intensity={1.6} color="#fffaf2" />
      <directionalLight position={[-2.2, 1.4, 1.2]} intensity={0.55} color="#eef4ff" />
      <directionalLight position={[0, 2.2, -3]} intensity={0.85} color="#ffffff" />
    </>
  )
}

function Stage() {
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const y = g ? g.parts.skin.min[1] - 0.002 : -0.08
  return (
    <group position={[0, y, 0.09]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <circleGeometry args={[0.62, 96]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} transparent opacity={0.75} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} raycast={() => null}>
        <ringGeometry args={[0.6, 0.605, 128]} />
        <meshBasicMaterial color="#94a3b8" transparent opacity={0.7} />
      </mesh>
      <ContactShadows position={[0, 0.002, 0]} scale={1.6} blur={2.4} far={1.2} opacity={0.38} resolution={512} frames={1} color="#334155" />
    </group>
  )
}

export function Scene() {
  const mode = useStore((s) => s.mode)
  return (
    <Canvas
      className="scene"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      camera={{ position: [0.9, 0.95, 3.3], fov: 35, near: 0.01, far: 60 }}
      onPointerMissed={(e) => {
        if (e.type === 'click' && useStore.getState().mode === 'atlas') useStore.getState().select(null)
      }}
    >
      <AdaptiveDpr pixelated={false} />
      <DebugHook />
      <TagProjector />
      <AnimClock />
      <Studio />
      {mode !== 'micro' ? (
        <>
          {mode !== 'self' && <Stage />}
          <Body />
          <SpineExtras />
          <Meridians />
          <Chakras />
          <Sanjiao />
          {mode === 'self' ? <SelfView /> : <CameraRig />}
        </>
      ) : (
        <Suspense fallback={null}>
          <MicroScene />
        </Suspense>
      )}
    </Canvas>
  )
}
