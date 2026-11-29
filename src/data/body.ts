import { create } from 'zustand'
import type { V3 } from './index'

export type Sex = 'm' | 'f'
export interface PartFacts { centroid: V3; min: V3; max: V3; center?: V3; verts?: number }
export interface SpineLevel { body: V3; canal?: V3; spinous?: V3; skin?: V3; y: [number, number] }
export interface ChakraAnchor {
  pos?: V3; anchor?: string; how?: string; ref?: V3; navel?: V3; axisZ?: number
  depthCandidates?: { label: string; depth_m: number; note: string }[]
  alt?: { label: string; pos: V3 }; pair?: V3[]; region?: { yMin: number; yMax: number }; note?: string
}
export interface BodyGeo {
  key: Sex
  midlineX: number
  landmarks: Record<string, V3>
  how: Record<string, string>
  cun: Record<string, number>
  flags: string[]
  points: Record<string, { L?: V3; R?: V3; M?: V3 }>
  lines: Record<string, Record<string, V3[]>>
  spine: {
    levels: Record<string, SpineLevel>
    cord: Record<string, { c: V3; how: 'mesh' | 'rule' }>
    cordPath?: V3[]
    cordHow: 'mesh' | 'derived'
    nerves: Record<string, { L: V3; R: V3; between: string }>
  }
  chakras: Record<string, ChakraAnchor>
  sanjiao: {
    zones: { id: string; label: string; yMin: number; yMax: number; organs: string[] }[]
    boundaries: Record<string, { y: number; how: string; loop: V3[] }>
  }
  organLevels: Record<string, { top: string; bottom: string; centre: string }>
  parts: Record<string, PartFacts>
  layers: Record<string, string[]>
  source?: string
  self?: SelfGeo
}
export interface SelfLandmark { pos: V3; how: string; label: string; face: 'front' | 'back' | 'below' | 'side' }
export interface SelfTarget {
  kind: 'organ' | 'chakra'; target: V3; skin: V3; face: 'front' | 'back' | 'head' | 'below'; side: 'left' | 'right' | 'mid'
  anchor: string; dyCm: number; dxCm: number; depthCm: number | null; dyCun?: number; dxCun?: number
}
export interface SelfGeo { eye: V3; eyeHow: string; clipY: number; landmarks: Record<string, SelfLandmark>; targets: Record<string, SelfTarget>; unit: Record<string, number> }

const loaders: Record<Sex, () => Promise<{ default: unknown }>> = {
  m: () => import('./generated/body_m.json'),
  f: () => import('./generated/body_f.json'),
}
interface GeoStore { m: BodyGeo | null; f: BodyGeo | null; err: string | null }
export const useGeoStore = create<GeoStore>(() => ({ m: null, f: null, err: null }))
const pending: Partial<Record<Sex, Promise<BodyGeo>>> = {}
export function loadGeo(sex: Sex): Promise<BodyGeo> {
  const hit = pending[sex]
  if (hit) return hit
  const p = loaders[sex]().then((mod) => {
    const g = mod.default as BodyGeo
    useGeoStore.setState({ [sex]: g } as Partial<GeoStore>)
    return g
  })
  p.catch((e: unknown) => useGeoStore.setState({ err: String(e) }))
  pending[sex] = p
  return p
}
export function useGeo(sex: Sex): BodyGeo | null {
  return useGeoStore((s) => s[sex])
}

/** centre of a part's bounding box */
export function partCenter(g: BodyGeo, name: string): V3 | null {
  const p = g.parts[name]
  if (!p) return null
  return [(p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2, (p.min[2] + p.max[2]) / 2]
}
export function bodyBounds(g: BodyGeo): { min: V3; max: V3 } {
  const s = g.parts.skin
  return { min: s.min, max: s.max }
}

export interface AcuPoint { code: string; zh: string; mer: string; loc: string; cite: string; region: string; st_m: string; err_m: number; st_f: string; err_f: number }
export interface AcuData { meridians: Record<string, { zh: string; en: string }>; points: AcuPoint[] }
let acuP: Promise<AcuData> | null = null
export const useAcu = create<{ data: AcuData | null }>(() => ({ data: null }))
export function loadAcu() {
  if (!acuP) acuP = import('./generated/acupoints.json').then((m) => { const d = m.default as unknown as AcuData; useAcu.setState({ data: d }); return d })
  return acuP
}
