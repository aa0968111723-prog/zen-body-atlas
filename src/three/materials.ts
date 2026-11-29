import * as THREE from 'three'

/** Fresnel + scan-line holographic shell (adapted from the research pack's HolographicSkinMaterial.js). */
export function createHoloMaterial(color = '#3ee0c8', opacity = 0.07) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uFresnel: { value: 2.2 },
      uScan: { value: 1 },
      uDim: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vW; varying vec3 vN; varying vec3 vV;
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0);
        vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; uniform float uOpacity; uniform float uFresnel; uniform float uScan; uniform float uDim;
      varying vec3 vW; varying vec3 vN; varying vec3 vV;
      void main(){
        vec3 n = normalize(vN);
        float f = pow(1.0 - abs(dot(n, normalize(vV))), uFresnel);
        float lines = smoothstep(0.92, 1.0, abs(sin(vW.y * 260.0))) * 0.10;
        float sweep = smoothstep(0.035, 0.0, abs(fract(vW.y * 0.35 - uTime * 0.12) - 0.5)) * 0.5 * uScan;
        vec3 col = uColor * (0.18 + f * 1.25 + lines + sweep);
        float a = clamp(uOpacity + f * 0.42 + lines * 0.4 + sweep * 0.25, 0.0, 0.9) * uDim;
        gl_FragColor = vec4(col * uDim, a);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })
}

/** Organ material: tinted, translucent, emissive rim so organs read well under bloom. */
export function createOrganMaterial(base: THREE.Color) {
  const m = new THREE.MeshStandardMaterial({
    color: base,
    roughness: 0.45,
    metalness: 0.05,
    transparent: true,
    opacity: 0.88,
    emissive: base.clone().multiplyScalar(0.18),
  })
  return m
}
