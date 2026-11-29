import { Line } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { Tag } from './Tag'
import { useGeo } from '../data/body'
import { useStore } from '../store'
import { pick } from '../lib/select'
import type { V3 } from '../data'

export const SJ_COLOR: Record<string, string> = { upper: '#0e7490', middle: '#b45309', lower: '#7c3aed' }

/** 三焦: zones bounded by the diaphragm dome and the umbilical plane, cut from this model's skin (not a box). */
export function Sanjiao() {
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const on = useStore((s) => s.layers.sanjiao)
  const mode = useStore((s) => s.mode)
  const sel = useStore((s) => (s.selection?.kind === 'sanjiao' ? s.selection.id : null))
  if (!g || mode !== 'atlas' || (!on && !sel)) return null
  const { zones, boundaries } = g.sanjiao
  const loops = Object.entries(boundaries).filter(([, b]) => b.loop.length > 3)
  const click = (id: string) => (e: ThreeEvent<MouseEvent>) => { if (e.delta > 8) return; e.stopPropagation(); pick('sanjiao', id) }
  const x = g.midlineX
  const front = (y: number): V3 => [x - 0.2, y, 0.16]
  return (
    <group name="sanjiao">
      {loops.map(([k, b]) => (
        <Line key={k} points={[...b.loop, b.loop[0]]} color="#334155" lineWidth={1.6} dashed dashSize={0.012} gapSize={0.008} transparent opacity={0.85} depthTest={false} renderOrder={18} />
      ))}
      {zones.map((z) => {
        const mid = (z.yMin + z.yMax) / 2
        const isSel = sel === z.id
        return (
          <group key={z.id}>
            <Line points={[front(z.yMax - 0.004), front(z.yMin + 0.004)]} color={SJ_COLOR[z.id]} lineWidth={isSel ? 7 : 5} transparent opacity={sel && !isSel ? 0.35 : 0.95} depthTest={false} renderOrder={18} onClick={click(z.id)} />
            <Tag position={front(mid)} className={'sj-tag' + (isSel ? ' on' : '')} text={z.label} dx={-30} color={SJ_COLOR[z.id]} />
          </group>
        )
      })}
    </group>
  )
}
