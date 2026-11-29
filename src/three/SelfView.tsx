import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { useStore } from '../store'
import { useGeo, type BodyGeo } from '../data/body'
import { selfKey, targetTag } from '../lib/selfGuide'
import { Tag } from './Tag'
import type { V3 } from '../data'

/**
 * 我的視角 (first person): the camera sits at this model's eyes and looks down at the body.
 * Frame: +X = subject's LEFT, +Z anterior. Looking toward +Z with +Y up, the camera's screen-left is world +X,
 * i.e. the subject's own left appears on the left of the screen — exactly as when looking down at yourself (no mirror).
 */
const YAW_MAX = 1.15 // ~66° each way
const PITCH_MIN = -1.55 // ~89° down: the chest organs lie almost straight below (even slightly behind) the eyes
const PITCH_MAX = -0.12 // just below the horizon
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const FLEX_FWD = 0.05, FLEX_DOWN = 0.05 // m, at full neck flexion (camera assist)
export const DEFAULT_LOOK = { yaw: 0, pitch: -1.25 }

/** yaw/pitch that aim the eye at p (yaw > 0 = turn toward my left) */
export function aim(eye0: V3, p: V3) {
  // iterate once with the flexed eye position used by SelfCam
  let e = eye0
  for (let k = 0; k < 3; k++) {
    const a0 = Math.atan2(p[1] - e[1], Math.hypot(p[0] - e[0], Math.max(p[2] - e[2], 0.02)))
    const flex = clamp((-a0 - 0.35) / 1.0, 0, 1)
    e = [eye0[0], eye0[1] - FLEX_DOWN * flex, eye0[2] + FLEX_FWD * flex]
  }
  const eye = e
  const dx = p[0] - eye[0], dy = p[1] - eye[1], dz = p[2] - eye[2]
  // targets nearly straight below: turn the head only a little sideways (yaw is ill-conditioned there) and look down
  return { yaw: clamp(Math.atan2(dx, Math.max(dz, 0) + 0.12), -YAW_MAX, YAW_MAX), pitch: clamp(Math.atan2(dy, Math.max(Math.hypot(dx, dz) * Math.sign(dz || 1), 0.004)), PITCH_MIN, PITCH_MAX) }
}

function SelfCam({ g }: { g: BodyGeo }) {
  const { camera, gl, size } = useThree()
  const S = g.self!
  const portrait = size.height > size.width
  const cur = useRef({ ...DEFAULT_LOOK })
  const want = useRef({ ...DEFAULT_LOOK })
  const sel = useStore((s) => s.selection)
  const recenter = useStore((s) => s.selfLook)
  const sheet = useStore((s) => s.sheet)
  // phones: the half-open sheet covers the lower half -> shift the frame so the aim point sits in the visible upper part
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera
    const lift = size.width < 768 && sheet !== 'closed' ? (sheet === 'full' ? 0 : 0.24) : 0
    if (lift) c.setViewOffset(size.width, size.height, 0, size.height * lift, size.width, size.height)
    else c.clearViewOffset()
    c.updateProjectionMatrix()
    return () => { c.clearViewOffset(); c.updateProjectionMatrix() }
  }, [camera, size, sheet])
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera
    const f = c.fov, n = c.near
    c.fov = portrait ? 96 : 72; c.near = 0.004; c.updateProjectionMatrix() // portrait phones: keep ~55° horizontally
    return () => { c.fov = f; c.near = n; c.updateProjectionMatrix() }
  }, [camera, portrait])
  useEffect(() => {
    const k = selfKey(sel)
    const t = k ? S.targets[k] : null
    if (t && t.face !== 'head') Object.assign(want.current, aim(S.eye, t.face === 'front' ? [(t.skin[0] + t.target[0]) / 2, (t.skin[1] + t.target[1]) / 2, (t.skin[2] + t.target[2]) / 2] : t.target))
    else Object.assign(want.current, DEFAULT_LOOK)
  }, [sel, S, recenter])
  useEffect(() => {
    const el = gl.domElement
    let d: { x: number; y: number; yaw: number; pitch: number; id: number } | null = null
    const k = () => 2.2 / Math.max(320, el.clientHeight) // radians per pixel (grab-style: drag right -> turn toward my left)
    const downH = (e: PointerEvent) => { d = { x: e.clientX, y: e.clientY, yaw: want.current.yaw, pitch: want.current.pitch, id: e.pointerId }; el.setPointerCapture?.(e.pointerId) }
    const moveH = (e: PointerEvent) => {
      if (!d || e.pointerId !== d.id) return
      want.current.yaw = clamp(d.yaw + (e.clientX - d.x) * k(), -YAW_MAX, YAW_MAX)
      want.current.pitch = clamp(d.pitch + (e.clientY - d.y) * k(), PITCH_MIN, PITCH_MAX)
    }
    const upH = (e: PointerEvent) => { if (d && e.pointerId === d.id) { el.releasePointerCapture?.(e.pointerId); d = null } }
    const keyH = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input,textarea,select')) return
      const s = 0.08
      if (e.key === 'ArrowLeft') want.current.yaw = clamp(want.current.yaw + s, -YAW_MAX, YAW_MAX)
      else if (e.key === 'ArrowRight') want.current.yaw = clamp(want.current.yaw - s, -YAW_MAX, YAW_MAX)
      else if (e.key === 'ArrowUp') want.current.pitch = clamp(want.current.pitch + s, PITCH_MIN, PITCH_MAX)
      else if (e.key === 'ArrowDown') want.current.pitch = clamp(want.current.pitch - s, PITCH_MIN, PITCH_MAX)
    }
    el.addEventListener('pointerdown', downH); el.addEventListener('pointermove', moveH); el.addEventListener('pointerup', upH); el.addEventListener('pointercancel', upH)
    window.addEventListener('keydown', keyH)
    return () => { el.removeEventListener('pointerdown', downH); el.removeEventListener('pointermove', moveH); el.removeEventListener('pointerup', upH); el.removeEventListener('pointercancel', upH); window.removeEventListener('keydown', keyH) }
  }, [gl])
  const dir = useMemo(() => new THREE.Vector3(), [])
  const eye = useMemo(() => new THREE.Vector3(...S.eye), [S])
  useFrame((_, dt) => {
    const a = 1 - Math.exp(-dt * 7)
    cur.current.yaw += (want.current.yaw - cur.current.yaw) * a
    cur.current.pitch += (want.current.pitch - cur.current.pitch) * a
    const { yaw, pitch } = cur.current
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    camera.up.set(0, 1, 0)
    // looking down = bending the neck: the eye moves forward / down (camera assist, labelled in the panel)
    const flex = clamp((-pitch - 0.35) / 1.0, 0, 1)
    camera.position.set(eye.x, eye.y - FLEX_DOWN * flex, eye.z + FLEX_FWD * flex)
    camera.lookAt(camera.position.x + dir.x, camera.position.y + dir.y, camera.position.z + dir.z)
    ;(window as unknown as { __self?: object }).__self = { yaw, pitch, eye: S.eye }
  })
  return null
}

/** landmark dot with a constant on-screen size (the camera is very close to the body in first person) */
function Dot({ pos, color, px = 7 }: { pos: V3; color: string; px?: number }) {
  const m = useRef<THREE.Mesh>(null)
  const v = useMemo(() => new THREE.Vector3(...pos), [pos])
  useFrame(({ camera, size }) => {
    if (!m.current) return
    const c = camera as THREE.PerspectiveCamera
    const d = c.position.distanceTo(v)
    m.current.scale.setScalar(((2 * Math.tan((c.fov * Math.PI) / 360) * d) / size.height) * px * 0.5)
  })
  return (
    <mesh ref={m} position={pos} raycast={() => null} renderOrder={9}>
      <sphereGeometry args={[1, 14, 10]} />
      <meshBasicMaterial color={color} depthTest={false} transparent opacity={0.92} />
    </mesh>
  )
}

function Pulse({ pos, color, r = 0.012 }: { pos: V3; color: string; r?: number }) {
  const m = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { if (m.current) m.current.scale.setScalar(1 + 0.25 * Math.sin(clock.getElapsedTime() * 2.4)) })
  return (
    <mesh ref={m} position={pos} renderOrder={10} raycast={() => null}>
      <sphereGeometry args={[r, 20, 14]} />
      <meshBasicMaterial color={color} transparent opacity={0.55} depthTest={false} depthWrite={false} />
    </mesh>
  )
}

export function SelfView() {
  const narrow = useThree((s) => s.size.width < 768)
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const sel = useStore((s) => s.selection)
  const labels = useStore((s) => s.layers.labels)
  if (!g?.self) return null
  const S = g.self
  const key = selfKey(sel)
  const t = key ? S.targets[key] : null
  const lm = S.landmarks
  const u = lm.umbilicus?.pos ?? [g.midlineX, 0.95, 0.2]
  const mx = g.midlineX
  const anchor = t ? lm[t.anchor] : null
  return (
    <group name="self-view">
      <SelfCam g={g} />
      {/* touchable landmarks */}
      {Object.entries(lm).map(([id, l]) => (
        <group key={id} name={'self-lm-' + id}>
          <Dot pos={l.pos} color={t?.anchor === id ? '#0f766e' : '#334155'} px={t?.anchor === id ? 12 : 7} />
          {labels && ((!t && (l.face === 'front' || l.face === 'side') && !id.startsWith('iliac_')) || t?.anchor === id) && <Tag position={l.pos} className={'self-lm' + (t?.anchor === id ? ' on' : '')} text={l.label.replace(/（.*$/, '')} dy={-14} />}
        </group>
      ))}
      {/* my own directions, anchored in the world so they can never be mirrored */}
      <Tag position={[mx + (narrow ? 0.12 : 0.24), u[1] + 0.06, u[2] - 0.02]} className="self-dir" text="← 我的左" />
      <Tag position={[mx - (narrow ? 0.12 : 0.24), u[1] + 0.06, u[2] - 0.02]} className="self-dir" text="我的右 →" />
      <Tag position={[mx, u[1] - 0.05, u[2] + 0.32]} className="self-dir" text="前方（身體前面）" />
      {t && anchor && (
        <group name={'self-target-' + key}>
          {t.face !== 'head' && <Pulse pos={t.target} color="#e11d48" r={key === 'mingse' || key === 'wushi' ? 0.008 : 0.014} />}
          {t.face !== 'head' && <Pulse pos={t.skin} color="#0f766e" r={0.007} />}
          <Line points={[anchor.pos, t.skin]} color="#0f766e" lineWidth={2} dashed dashSize={0.008} gapSize={0.005} depthTest={false} renderOrder={10} />
          {t.face !== 'head' && <Line points={[t.skin, t.target]} color="#e11d48" lineWidth={2} depthTest={false} renderOrder={10} />}
          <Tag position={t.target} className="self-target" text={targetTag(t, anchor.label.replace(/（.*$/, ''))} dy={-22} />
        </group>
      )}
    </group>
  )
}
