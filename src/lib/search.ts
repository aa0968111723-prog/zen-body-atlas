import Fuse from 'fuse.js'
import { content, chakraShort, cards } from '../data'
import type { AcuData } from '../data/body'
import type { SelKind } from '../store'

export interface SearchItem { kind: SelKind; id: string; label: string; sub: string; keys: string }
const organMeshes = new Set(content.organs.map((o) => o.mesh).filter(Boolean))
const base: SearchItem[] = [
  ...content.organs.map((o) => ({ kind: 'organ' as const, id: o.id, label: o.name, sub: o.tcm ? `器官・${o.tcm}` : '器官', keys: [o.en, o.tcm, o.region, o.mesh ? cards.cards[o.mesh]?.la : ''].join(' ') })),
  ...Object.entries(cards.cards).filter(([k]) => !organMeshes.has(k)).map(([k, c]) => ({ kind: 'part' as const, id: k, label: c.zh, sub: c.layer === 'spine' ? '脊椎' : c.en, keys: [c.en, c.la, k].join(' ') })),
  ...content.meridians.map((m) => ({ kind: 'meridian' as const, id: m.id, label: m.name, sub: `經絡・${m.id}`, keys: [m.short, m.en, m.organ].join(' ') })),
  ...content.chakras.map((c) => ({ kind: 'chakra' as const, id: c.id, label: c.name_zh, sub: '十脈輪', keys: chakraShort(c) + ' ' + (c.front_or_back ?? '') })),
  { kind: 'sanjiao', id: 'upper', label: '上焦', sub: '三焦分區', keys: 'sanjiao 三焦' },
  { kind: 'sanjiao', id: 'middle', label: '中焦', sub: '三焦分區', keys: 'sanjiao 三焦' },
  { kind: 'sanjiao', id: 'lower', label: '下焦', sub: '三焦分區', keys: 'sanjiao 三焦' },
]
let items = base
let fuse = new Fuse(items, { keys: [{ name: 'label', weight: 3 }, { name: 'keys', weight: 1 }], threshold: 0.34, ignoreLocation: true })
export function addPoints(a: AcuData) {
  items = [...base, ...a.points.map((p) => ({ kind: 'point' as const, id: p.code, label: `${p.zh} ${p.code}`, sub: `經穴・${a.meridians[p.mer]?.zh ?? p.mer}`, keys: p.code + ' ' + p.code.replace(/(\D+)(\d+)/, '$1 $2') }))]
  fuse = new Fuse(items, { keys: [{ name: 'label', weight: 3 }, { name: 'keys', weight: 1 }], threshold: 0.34, ignoreLocation: true })
}
export function search(q: string): SearchItem[] {
  const t = q.trim()
  if (!t) return []
  const code = t.toUpperCase().replace(/\s+/g, '')
  const exact = items.filter((i) => i.kind === 'point' && i.id === code)
  return [...exact, ...fuse.search(t, { limit: 10 }).map((r) => r.item).filter((i) => !exact.includes(i))].slice(0, 10)
}
