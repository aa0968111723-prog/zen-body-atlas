import { useMemo } from 'react'
import * as THREE from 'three'

/** fresnel glass for membranes / shells */
export function shellMaterial(color: string, opacity = 0.15) {
  return new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uO: { value: opacity }, uFade: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uC; uniform float uO; uniform float uFade; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.0); gl_FragColor=vec4(uC*(0.4+f*1.4), clamp(uO+f*0.6,0.0,1.0)*uFade); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  })
}
/** banded / striated surface along uv.x (tube length) */
export function bandMaterial(a: string, b: string, freq: number) {
  return new THREE.ShaderMaterial({
    uniforms: { uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uF: { value: freq }, uFade: { value: 1 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uA; uniform vec3 uB; uniform float uF; uniform float uFade; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float band=smoothstep(0.35,0.65,0.5+0.5*sin(vUv.x*uF)); float l=0.35+0.65*max(dot(normalize(vN),normalize(vec3(0.4,0.8,0.6))),0.0); float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.5);
      vec3 c=mix(uA,uB,band)*l+uA*f*0.9; gl_FragColor=vec4(c,uFade); }`,
    transparent: true,
  })
}

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function CardiacTissue() {
  const { fibers, discs, nuclei, mat, discMat, nucMat } = useMemo(() => {
    const r = rng(7)
    const fibers: { pos: [number, number, number]; rot: [number, number, number]; len: number; rad: number }[] = []
    for (let i = 0; i < 9; i++) {
      const x = (i % 3 - 1) * 0.2 + (r() - 0.5) * 0.04
      const y = (Math.floor(i / 3) - 1) * 0.2 + (r() - 0.5) * 0.04
      fibers.push({ pos: [x, y, 0], rot: [Math.PI / 2, 0, (r() - 0.5) * 0.08], len: 1.2, rad: 0.075 + r() * 0.015 })
    }
    for (let i = 0; i < 5; i++) {
      const a = fibers[Math.floor(r() * 9)].pos
      fibers.push({ pos: [a[0] + 0.1, a[1] + 0.05, (r() - 0.5) * 0.6], rot: [Math.PI / 2, 0.9 * (r() > 0.5 ? 1 : -1), 0.5], len: 0.28, rad: 0.05 })
    }
    const discs: [number, number, number][] = []
    const nuclei: [number, number, number][] = []
    for (const f of fibers.slice(0, 9)) {
      discs.push([f.pos[0], f.pos[1], -0.2 + r() * 0.1], [f.pos[0], f.pos[1], 0.25 + r() * 0.1])
      nuclei.push([f.pos[0], f.pos[1], 0.02 + (r() - 0.5) * 0.15])
    }
    return {
      fibers, discs, nuclei,
      mat: bandMaterial('#d8506a', '#7a1c33', 150),
      discMat: new THREE.MeshStandardMaterial({ color: '#ffd1dc', emissive: '#ff6f8f', emissiveIntensity: 0.6 }),
      nucMat: new THREE.MeshStandardMaterial({ color: '#8f7bff', emissive: '#5a3cff', emissiveIntensity: 0.5 }),
    }
  }, [])
  return (
    <group>
      {fibers.map((f, i) => (
        <mesh key={i} position={f.pos} rotation={f.rot} material={mat}>
          <cylinderGeometry args={[f.rad, f.rad, f.len, 24, 1, false]} />
        </mesh>
      ))}
      {discs.map((p, i) => (
        <mesh key={'d' + i} position={p} material={discMat}>
          <cylinderGeometry args={[0.084, 0.084, 0.012, 24]} />
        </mesh>
      ))}
      {nuclei.map((p, i) => (
        <mesh key={'n' + i} position={p} scale={[0.035, 0.035, 0.08]} material={nucMat}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
      ))}
    </group>
  )
}

export function LiverLobule() {
  const data = useMemo(() => {
    const cords: THREE.Matrix4[] = []
    const r = rng(3)
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2
      for (let j = 1; j < 8; j++) {
        const d = 0.06 + j * 0.055
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(Math.cos(a) * d, (r() - 0.5) * 0.04, Math.sin(a) * d),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)),
          new THREE.Vector3(0.045, 0.05, 0.03),
        )
        cords.push(m)
      }
    }
    const corners = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2
      return [Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48] as [number, number, number]
    })
    return { cords, corners }
  }, [])
  const inst = useMemo(() => {
    const g = new THREE.BoxGeometry(1, 1, 1)
    const m = new THREE.MeshStandardMaterial({ color: '#c46a4c', emissive: '#6b2a17', emissiveIntensity: 0.4, roughness: 0.6 })
    const im = new THREE.InstancedMesh(g, m, data.cords.length)
    data.cords.forEach((mat, i) => im.setMatrixAt(i, mat))
    im.instanceMatrix.needsUpdate = true
    return im
  }, [data])
  const hex = useMemo(() => {
    const pts = [...data.corners, data.corners[0]].map((p) => new THREE.Vector3(...p))
    return new THREE.BufferGeometry().setFromPoints(pts)
  }, [data])
  return (
    <group rotation={[0.9, 0, 0]}>
      <primitive object={inst} />
      <mesh>
        <cylinderGeometry args={[0.05, 0.05, 0.16, 24]} />
        <meshStandardMaterial color="#5ab0ff" emissive="#2a6cff" emissiveIntensity={0.8} />
      </mesh>
      <lineLoop geometry={hex}>
        <lineBasicMaterial color="#9ff" transparent opacity={0.8} />
      </lineLoop>
      {data.corners.map((p, i) => (
        <group key={i} position={p}>
          <mesh position={[0.02, 0, 0]}><sphereGeometry args={[0.025, 12, 10]} /><meshStandardMaterial color="#ff4d6d" emissive="#ff2d4d" emissiveIntensity={0.7} /></mesh>
          <mesh position={[-0.02, 0, 0.015]}><sphereGeometry args={[0.02, 12, 10]} /><meshStandardMaterial color="#6aa8ff" emissive="#2d5dff" emissiveIntensity={0.7} /></mesh>
          <mesh position={[0, 0, -0.022]}><sphereGeometry args={[0.014, 12, 10]} /><meshStandardMaterial color="#7dff9a" emissive="#2dff6a" emissiveIntensity={0.7} /></mesh>
        </group>
      ))}
    </group>
  )
}

export function Nucleus() {
  const data = useMemo(() => {
    const r = rng(11)
    const pores: THREE.Matrix4[] = []
    for (let i = 0; i < 140; i++) {
      const u = r() * 2 - 1, th = r() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const n = new THREE.Vector3(s * Math.cos(th), u, s * Math.sin(th))
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
      pores.push(new THREE.Matrix4().compose(n.clone().multiplyScalar(0.5), q, new THREE.Vector3(0.022, 0.022, 0.022)))
    }
    const threads: THREE.TubeGeometry[] = []
    for (let k = 0; k < 14; k++) {
      const pts: THREE.Vector3[] = []
      let p = new THREE.Vector3((r() - 0.5) * 0.5, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5)
      for (let i = 0; i < 16; i++) {
        p = p.clone().add(new THREE.Vector3((r() - 0.5) * 0.14, (r() - 0.5) * 0.14, (r() - 0.5) * 0.14))
        if (p.length() > 0.42) p.multiplyScalar(0.8)
        pts.push(p)
      }
      threads.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.006, 5, false))
    }
    return { pores, threads }
  }, [])
  const poreMesh = useMemo(() => {
    const im = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.35, 8, 16), new THREE.MeshStandardMaterial({ color: '#c9b8ff', emissive: '#7b5cff', emissiveIntensity: 0.9 }), data.pores.length)
    data.pores.forEach((m, i) => im.setMatrixAt(i, m))
    im.instanceMatrix.needsUpdate = true
    return im
  }, [data])
  const shell = useMemo(() => shellMaterial('#8f7bff', 0.08), [])
  const thr = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8a8ff', emissive: '#a25cff', emissiveIntensity: 0.8 }), [])
  return (
    <group>
      <mesh material={shell}><sphereGeometry args={[0.5, 48, 32]} /></mesh>
      <primitive object={poreMesh} />
      <mesh position={[-0.12, -0.05, -0.05]}>
        <sphereGeometry args={[0.12, 24, 16]} />
        <meshStandardMaterial color="#e0a0ff" emissive="#b04cff" emissiveIntensity={0.7} />
      </mesh>
      {data.threads.map((g, i) => <mesh key={i} geometry={g} material={thr} />)}
    </group>
  )
}

export function Chromosome() {
  const parts = useMemo(() => {
    const mk = (sx: number) => {
      const pts = [
        new THREE.Vector3(0.2 * sx, 0.45, 0), new THREE.Vector3(0.08 * sx, 0.22, 0), new THREE.Vector3(0.035 * sx, 0.0, 0),
        new THREE.Vector3(0.09 * sx, -0.25, 0), new THREE.Vector3(0.17 * sx, -0.45, 0),
      ]
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.075, 24, false)
    }
    const g = [mk(1), mk(-1)]
    // thinner centromere: scale radius near y=0 by deforming vertices
    for (const geom of g) {
      const p = geom.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i)
        const k = 1 - 0.45 * Math.exp(-(y * y) / 0.004)
        p.setX(i, p.getX(i) * (0.7 + 0.3 * k))
        p.setZ(i, p.getZ(i) * k)
      }
      geom.computeVertexNormals()
    }
    return g
  }, [])
  const mat = useMemo(() => bandMaterial('#b07cff', '#4b2a9a', 70), [])
  const tips: [number, number, number][] = [[0.21, 0.46, 0], [-0.21, 0.46, 0], [0.175, -0.46, 0], [-0.175, -0.46, 0]]
  return (
    <group>
      {parts.map((g, i) => <mesh key={i} geometry={g} material={mat} />)}
      {tips.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.06, 20, 14]} />
          <meshStandardMaterial color="#ffd27a" emissive="#ffb03a" emissiveIntensity={1.4} transparent opacity={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.05, 16, 12]} />
        <meshStandardMaterial color="#ff8fd8" emissive="#ff4fb8" emissiveIntensity={0.8} />
      </mesh>
    </group>
  )
}

export function Nucleosomes() {
  const data = useMemo(() => {
    const centers: THREE.Vector3[] = []
    for (let i = 0; i < 6; i++) centers.push(new THREE.Vector3(-0.45 + i * 0.18, (i % 2 ? 0.09 : -0.09), (i % 3 - 1) * 0.06))
    const dnaPts: THREE.Vector3[] = []
    centers.forEach((c, i) => {
      const turns = 1.65
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * turns * Math.PI * 2 + i
        dnaPts.push(new THREE.Vector3(c.x + Math.cos(a) * 0.072, c.y + Math.sin(a) * 0.072, c.z + (k / 40 - 0.5) * 0.05))
      }
    })
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dnaPts), 900, 0.013, 8, false)
    return { centers, tube }
  }, [])
  return (
    <group>
      <mesh geometry={data.tube}>
        <meshStandardMaterial color="#5fd4ff" emissive="#1f9fff" emissiveIntensity={0.9} />
      </mesh>
      {data.centers.map((c, i) => (
        <group key={i} position={c}>
          {Array.from({ length: 8 }, (_, k) => {
            const a = (k % 4) * (Math.PI / 2) + 0.4
            return (
              <mesh key={k} position={[Math.cos(a) * 0.025, Math.sin(a) * 0.025, k < 4 ? -0.014 : 0.014]}>
                <sphereGeometry args={[0.032, 16, 12]} />
                <meshStandardMaterial color={k % 2 ? '#ffb86b' : '#ff8f6b'} emissive="#ff6a2a" emissiveIntensity={0.5} />
              </mesh>
            )
          })}
        </group>
      ))}
    </group>
  )
}

const BASE_COLOR: Record<string, string> = { A: '#ff5d5d', T: '#5d8cff', G: '#ffcc40', C: '#6be675' }
const PAIR: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }
/** Telomeric repeat close-up: 12 bp of TTAGGG with atom-scale base rings. */
export function TTAGGG({ labelTex }: { labelTex: (t: string, c: string) => THREE.Texture }) {
  const seq = 'TTAGGGTTAGGG'.split('')
  const items = useMemo(() => {
    return seq.map((b, i) => {
      const y = -0.46 + i * 0.085
      const a = i * (Math.PI * 2 / 10.5)
      return { b, y, a }
    })
    // eslint-disable-next-line
  }, [])
  const atomGeo = useMemo(() => new THREE.SphereGeometry(1, 14, 10), [])
  return (
    <group>
      {items.map(({ b, y, a }, i) => {
        const p = PAIR[b]
        const R = 0.3
        const ring = (base: string, side: number) => {
          const purine = base === 'A' || base === 'G'
          const n = purine ? 9 : 6
          const pts: [number, number, number][] = []
          const cx = side * 0.13
          for (let k = 0; k < 6; k++) {
            const t = (k / 6) * Math.PI * 2
            pts.push([cx + Math.cos(t) * 0.035, 0, Math.sin(t) * 0.035])
          }
          if (purine) for (let k = 0; k < 3; k++) {
            const t = (k / 3) * Math.PI * 1.2 - 0.6
            pts.push([cx - side * 0.06 + Math.cos(t) * 0.025 * -side, 0, Math.sin(t) * 0.03])
          }
          return { pts: pts.slice(0, n), color: BASE_COLOR[base] }
        }
        const r1 = ring(b, 1), r2 = ring(p, -1)
        return (
          <group key={i} position={[0, y, 0]} rotation={[0, a, 0]}>
            {/* backbone phosphates */}
            <mesh position={[R, 0, 0]} scale={0.03} geometry={atomGeo}><meshStandardMaterial color="#ffa64d" emissive="#ff7a1a" emissiveIntensity={0.7} /></mesh>
            <mesh position={[-R, 0, 0]} scale={0.03} geometry={atomGeo}><meshStandardMaterial color="#ffa64d" emissive="#ff7a1a" emissiveIntensity={0.7} /></mesh>
            {[r1, r2].map((r, k) => r.pts.map((q, j) => (
              <mesh key={k + '-' + j} position={q} scale={0.016} geometry={atomGeo}>
                <meshStandardMaterial color={r.color} emissive={r.color} emissiveIntensity={0.55} />
              </mesh>
            )))}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.006, 0.006, 2 * R, 6]} />
              <meshStandardMaterial color="#cfe" emissive="#7ff" emissiveIntensity={0.3} transparent opacity={0.5} />
            </mesh>
            <sprite position={[R + 0.09, 0, 0]} scale={[0.07, 0.07, 1]}>
              <spriteMaterial map={labelTex(b, BASE_COLOR[b])} depthWrite={false} transparent />
            </sprite>
          </group>
        )
      })}
    </group>
  )
}
