import Fuse from 'fuse.js'
import { content, chakraShort } from '../data'
import type { SelKind } from '../store'

export interface SearchItem { kind: SelKind; id: string; label: string; sub: string; keys: string }
const items: SearchItem[] = [
  ...content.organs.map((o) => ({ kind: 'organ' as const, id: o.id, label: o.name, sub: o.tcm ? `器官・${o.tcm}` : '器官', keys: [o.en, o.tcm, o.region].join(' ') })),
  ...content.meridians.map((m) => ({
    kind: 'meridian' as const, id: m.id, label: m.name, sub: `經絡・${m.id}`,
    keys: [m.short, m.en, m.organ, ...(m.keyPoints ?? []).flatMap((k) => [k.name, k.code])].join(' '),
  })),
  ...content.chakras.map((c) => ({ kind: 'chakra' as const, id: c.id, label: c.name_zh, sub: '十脈輪', keys: chakraShort(c) + ' ' + (c.front_or_back ?? '') })),
]
const fuse = new Fuse(items, { keys: [{ name: 'label', weight: 3 }, { name: 'keys', weight: 1 }], threshold: 0.38, ignoreLocation: true })
export function search(q: string): SearchItem[] {
  if (!q.trim()) return []
  return fuse.search(q.trim(), { limit: 8 }).map((r) => r.item)
}
