import contentJson from './generated/content.json'
import cardsJson from './generated/cards.json'
import guidesJson from './generated/guides.json'
import microCitesJson from './generated/micro_cites.json'

export type V3 = [number, number, number]
export interface SourceRef { title: string; url?: string | null }
export interface Organ {
  id: string; mesh: string | null; name: string; en: string; group: 'zang' | 'fu' | 'other'
  tcm: string | null; meridians: string[]; region: string | null; side: string | null; landmarks: string | null
  function: string | null; tcmNote: string | null; confidence: string | null; sources: string[]; noMesh: boolean
  zones: { id: string; label: string }[] | null
}
export interface Quote { text: string; url: string; limit_note?: string }
export interface Chakra {
  id: string; name_zh: string; order_practice: number; order_bottom_up: number; group: string
  position_official: string | null; front_or_back: string | null; place_on_diagram: boolean; place_style?: string | null
  confidence: string; disagreements?: string[] | null; do_not?: string | null; sources: string[]; quotes?: Quote[] | null
  known_without_coordinates?: string | null; secondary_unconfirmed?: string[] | null
}
export interface KeyPoint { name: string; code: string; location: string }
export interface MeridianInfo {
  id: string; group: 'twelve_regular' | 'eight_extraordinary'; name: string; short: string; en: string; organ?: string | null
  yinYang?: string | null; handFoot?: string | null; category?: string | null; paired?: string | null; pointCount?: number | null
  flow?: string | null; start?: { name: string; code: string } | null; end?: { name: string; code: string } | null
  route?: string | null; classic?: string | null; classicSource?: string | null; keyPoints?: KeyPoint[] | null
  certainty?: string | null; notes?: string | null; side?: string | null
}
export interface MicroImage { src: string; author?: string; license?: string; page?: string; attribution?: string }
export interface MicroLevel {
  id: string; name: string; en: string; optional?: boolean
  scale: { display: string; typical_m: number | null; log10_m: number | null }
  explanation: string; facts: string[]; parts: { id: string; name: string; desc?: string }[]; images: MicroImage[]
}
export interface MeridianGeo {
  id: string; group: string; lines: Record<string, V3[]>; points: Record<string, V3[]>
  pointMeta: { name: string; code?: string | null }[]; regions: string[]
}
export interface ChakraGeo {
  pos?: V3; navel?: V3; depthCandidates?: { label: string; depth_m: number; note: string }[]
  region?: { yMin: number; yMax: number }; alt?: { label: string; pos: V3 }; pair?: V3[]
}
export interface OrganGeo { center: V3; centroid: V3; min: V3; max: V3 }

interface Content {
  meta: { disclaimer: string; merDisclaimer: string; flowCycle: string[]; flowRule: string }
  organs: Organ[]; chakras: Chakra[]; meridians: MeridianInfo[]
  meditation: { practice_order: string[]; bottom_up_order: string[]; bottom_up_order_conflict: { keyuan: string[]; lo_huang_2015: string[]; note: string }; timer: string }
  micro: { levels: MicroLevel[] }
  merImages: { src: string; caption: string; license: string; page: string }[]
  sources: Record<string, SourceRef>
  creditsAssets: { file: string; license: string; author?: string; page?: string; shipped: boolean; licenseUrl?: string; source?: string; modified?: string }[]
  manifestSource: Record<string, string | string[]>
  central: Record<string, unknown>
}
  landmarks: Record<string, number>
  organs: Record<string, OrganGeo>
  deep: Record<string, V3>
  chakras: Record<string, ChakraGeo>
  sanjiao: { id: string; label: string; yMin: number; yMax: number }[]
  meridians: MeridianGeo[]
}
export const content = contentJson as unknown as Content

export const organById = new Map(content.organs.map((o) => [o.id, o]))
export const organByMesh = new Map(content.organs.filter((o) => o.mesh).map((o) => [o.mesh as string, o]))
export const chakraById = new Map(content.chakras.map((c) => [c.id, c]))
export const meridianById = new Map(content.meridians.map((m) => [m.id, m]))

/** short display name e.g. 名色脈輪 -> 名色 */
export const chakraShort = (c: Chakra) => c.name_zh.replace('脈輪', '')

export type ChakraStatus = 'confirmed' | 'partial' | 'unconfirmed'
export const CHAKRA_STATUS: Record<string, ChakraStatus> = {
  wushi: 'confirmed', wuming: 'confirmed', mingse: 'confirmed', mingxin: 'confirmed', zhihui: 'confirmed', chanxin: 'confirmed',
  ruyi: 'partial', fayan: 'partial', jixiang: 'unconfirmed', erkong: 'unconfirmed',
}
export const STATUS_LABEL: Record<ChakraStatus, string> = { confirmed: '已確認', partial: '部分確認', unconfirmed: '待確認' }

/** Five-phase colours for the 12 regular channels; extraordinary vessels get their own. */
export const MERIDIAN_COLOR: Record<string, string> = {
  LU: '#64748b', LI: '#475569', ST: '#d97706', SP: '#b45309', HT: '#dc2626', SI: '#e11d48',
  BL: '#2563eb', KI: '#1e3a8a', PC: '#c026d3', TE: '#9333ea', GB: '#16a34a', LR: '#15803d',
  CV: '#0891b2', GV: '#4f46e5', CHONG: '#a16207', DAI: '#ca8a04', YINQIAO: '#0d9488', YANGQIAO: '#65a30d',
  YINWEI: '#0284c7', YANGWEI: '#ea580c',
}
export const ORGAN_GROUP_LABEL = { zang: '五臟', fu: '六腑', other: '其他' } as const

export function srcList(ids: string[] | undefined | null): SourceRef[] {
  return (ids ?? []).map((id) => content.sources[id] ?? { title: id })
}

export interface NaerHit { id: string; en: string; zh: string; field: string }
export interface Card {
  la: string; en: string; zh: string; zhF?: string; enF?: string; naer: NaerHit[]; naerAgree: boolean; layer: string; loc: string
  landmark?: string | null; nerve?: string; variant?: string | null; src: string[]
}
export const cards = cardsJson as unknown as { cards: Record<string, Card>; sources: Record<string, SourceRef> }
export interface GuideLine { t: string; s: string | null; lv: string }
export const guides = guidesJson as unknown as {
  common: GuideLine[]; guides: Record<string, { find: GuideLine[]; focus: GuideLine[]; method: GuideLine[] }>
  extraSources: Record<string, SourceRef>; note: string
}
export const microCites = microCitesJson as unknown as {
  sources: Record<string, { title: string; url: string | null; checked: 'content' | 'link' }>
  facts: Record<string, string[][]>; parts: Record<string, Record<string, string[]>>
}
/** any source id from any of our tables */
export function anySource(id: string): SourceRef {
  return content.sources[id] ?? cards.sources[id] ?? guides.extraSources[id] ?? (microCites.sources[id] as SourceRef | undefined) ?? { title: id }
}
/** human readable part name for a mesh key */
export function partName(key: string, sex: 'm' | 'f' = 'm'): string {
  const c = cards.cards[key]
  if (c) return (sex === 'f' && c.zhF) || c.zh
  const o = organByMesh.get(key)
  return o?.name ?? key
}
export const SEX_LABEL = { m: '男', f: '女' } as const
