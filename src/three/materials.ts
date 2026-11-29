import * as THREE from 'three'

/**
 * Light "glass anatomy" skin: soft lambert + fresnel rim, normal blending (reads on a white stage).
 * Keeps the uniform names of the former holo shader (uTime/uDim/uScan) so older callers still work.
 */
export function createHoloMaterial(color = '#d9a88a', opacity = 0.3) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uRim: { value: new THREE.Color('#9a6a55') },
      uOpacity: { value: opacity },
      uFresnel: { value: 2.0 },
      uScan: { value: 0 },
      uDim: { value: 1 },
      uClipY: { value: 99 },
      uSolid: { value: 0 },
      uFlat: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0);
        vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform vec3 uRim; uniform float uOpacity; uniform float uFresnel; uniform float uDim; uniform float uScan; uniform float uTime; uniform float uClipY; uniform float uSolid; uniform float uFlat;
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){
        if (vW.y > uClipY) discard; // 我的視角: the head above the chin is removed so the eye can look down
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        float f = pow(1.0 - clamp(abs(dot(n, normalize(vV))), 0.0, 1.0), uFresnel);
        vec3 L = normalize(vec3(0.35, 0.8, 0.6));
        float ndl = 0.55 + 0.45 * max(dot(n, L), 0.0);
        float sweep = uScan * smoothstep(0.03, 0.0, abs(fract(vW.y * 0.3 - uTime * 0.08) - 0.5)) * 0.25;
        vec3 col = mix(uColor * ndl, uRim, f * 0.65) + sweep;
        float a = clamp(uOpacity * (0.42 + f * 1.1) + sweep * 0.3, 0.0, 0.92) * uDim;
        a = mix(a, uOpacity * (0.85 + 0.15 * f), uFlat); // 我的視角 inner view: no grazing-angle build-up
        a = mix(a, 0.97, uSolid);
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  })
}

/** Wet-tissue organ material (clearcoat gives the moist highlight of a dissection photograph). */
export function createOrganMaterial(base: THREE.Color, kind: 'organ' | 'bone' | 'disc' | 'nerve' | 'artery' | 'vein' | 'cartilage' | 'gland' = 'organ') {
  const p: THREE.MeshPhysicalMaterialParameters = { color: base, roughness: 0.42, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.35, transparent: true, opacity: 1, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff') }
  if (kind === 'bone') Object.assign(p, { roughness: 0.68, clearcoat: 0.12, sheen: 0 })
  if (kind === 'disc' || kind === 'cartilage') Object.assign(p, { roughness: 0.35, clearcoat: 0.8, sheen: 0.2 })
  if (kind === 'nerve') Object.assign(p, { roughness: 0.38, clearcoat: 0.7, sheen: 0.3 })
  if (kind === 'artery' || kind === 'vein') Object.assign(p, { roughness: 0.3, clearcoat: 0.9 })
  const m = new THREE.MeshPhysicalMaterial(p)
  m.emissive = new THREE.Color('#000000')
  return m
}

/** Anatomical colour reference (sRGB), tuned for a bright studio stage. */
export const TISSUE: Record<string, { c: string; k?: Parameters<typeof createOrganMaterial>[1] }> = {
  heart: { c: '#b83b3b' }, liver: { c: '#8a3b2c' }, spleen: { c: '#7b3146' }, left_lung: { c: '#e2a3a2' }, right_lung: { c: '#e2a3a2' },
  left_kidney: { c: '#9b4034' }, right_kidney: { c: '#9b4034' }, gallbladder: { c: '#5c8a48' }, stomach: { c: '#d48b78' },
  small_intestine: { c: '#e0a487' }, large_intestine: { c: '#c88e6c' }, bladder: { c: '#d8b48c' }, brain: { c: '#e6bdb3' },
  pancreas: { c: '#e5bd86', k: 'gland' }, left_adrenal: { c: '#e1b046', k: 'gland' }, right_adrenal: { c: '#e1b046', k: 'gland' }, thymus: { c: '#e0b9a6', k: 'gland' },
  esophagus: { c: '#c97b6d' }, trachea: { c: '#dccfb8', k: 'cartilage' }, appendix: { c: '#c99172' }, prostate: { c: '#c58b88', k: 'gland' },
  // neuro
  pineal: { c: '#7c5cd6', k: 'gland' }, pituitary: { c: '#d9468f', k: 'gland' }, hypothalamus: { c: '#e6893a', k: 'gland' }, third_ventricle: { c: '#2fa4c9', k: 'disc' },
  lateral_ventricle_left: { c: '#5bb8d8', k: 'disc' }, lateral_ventricle_right: { c: '#5bb8d8', k: 'disc' }, fourth_ventricle: { c: '#3a9cc2', k: 'disc' }, cerebral_aqueduct: { c: '#3a9cc2', k: 'disc' },
  spinal_cord: { c: '#f0c24a', k: 'nerve' }, cerebellum: { c: '#d99a8f' }, midbrain: { c: '#e7b08f' }, pons: { c: '#e3a57f' }, medulla_oblongata: { c: '#dca27a' },
  // vessels / airway
  aorta: { c: '#c62828', k: 'artery' }, common_carotid_left: { c: '#c62828', k: 'artery' }, subclavian_left: { c: '#c62828', k: 'artery' }, pulmonary_trunk: { c: '#3557b7', k: 'vein' },
  superior_vena_cava: { c: '#23479b', k: 'vein' }, inferior_vena_cava: { c: '#23479b', k: 'vein' }, diaphragm: { c: '#b4604c' },
  hyoid: { c: '#eee4cf', k: 'bone' }, thyroid_cartilage: { c: '#d9d2bd', k: 'cartilage' }, cricoid_cartilage: { c: '#d9d2bd', k: 'cartilage' }, larynx: { c: '#d9c4b4', k: 'cartilage' },
  bronchus_left: { c: '#dccfb8', k: 'cartilage' }, bronchus_right: { c: '#dccfb8', k: 'cartilage' }, bronchi: { c: '#dccfb8', k: 'cartilage' },
  // repro
  testis_left: { c: '#e0b2a6', k: 'gland' }, testis_right: { c: '#e0b2a6', k: 'gland' }, corpus_cavernosum: { c: '#c47e79' }, corpus_spongiosum: { c: '#d39a8f' },
  uterus: { c: '#d0807f' }, ovary_left: { c: '#e7bfa5', k: 'gland' }, ovary_right: { c: '#e7bfa5', k: 'gland' }, fallopian_tube_left: { c: '#de9c98' }, fallopian_tube_right: { c: '#de9c98' },
  vagina: { c: '#cf8c8a' }, mammary_left: { c: '#f0cfb2', k: 'gland' }, mammary_right: { c: '#f0cfb2', k: 'gland' },
}
export function tissueFor(name: string): { c: string; k: Parameters<typeof createOrganMaterial>[1] } {
  const t = TISSUE[name]
  if (t) return { c: t.c, k: t.k ?? 'organ' }
  if (name.startsWith('vert_') || name === 'sacrum' || name === 'coccyx') return { c: '#ece2cc', k: 'bone' }
  if (name.startsWith('disc_')) return { c: '#a9cfe0', k: 'disc' }
  if (name.startsWith('cord_')) return { c: '#f0c24a', k: 'nerve' }
  return { c: '#ece2cc', k: 'bone' }
}
