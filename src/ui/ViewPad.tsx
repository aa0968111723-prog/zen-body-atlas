import { RotateCcw } from 'lucide-react'
import { useStore, type ViewName } from '../store'

const V: { id: ViewName; label: string }[] = [
  { id: 'front', label: '正' }, { id: 'back', label: '背' }, { id: 'left', label: '左' }, { id: 'right', label: '右' },
]
export function ViewPad() {
  const req = useStore((s) => s.requestView)
  const mode = useStore((s) => s.mode)
  if (mode !== 'atlas') return null
  return (
    <div className="viewpad glass" role="group" aria-label="視角">
      {V.map((v) => (
        <button key={v.id} onClick={() => req(v.id)} data-testid={'view-' + v.id} title={v.label + '面'}>{v.label}</button>
      ))}
      <button onClick={() => { useStore.getState().select(null); req('reset') }} aria-label="重置視角" data-testid="view-reset"><RotateCcw size={14} /></button>
    </div>
  )
}
