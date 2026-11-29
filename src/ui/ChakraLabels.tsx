import { CHAKRA_STATUS, chakraById, chakraShort } from '../data'
import { useStore } from '../store'
import { useEffect, useState } from 'react'
import { pick } from '../lib/select'
import { GROUP_COLOR, LABEL_IDS, labelEls } from '../three/Chakras'

/** Chakra name tags (DOM), projected onto the 3D anchors by LabelProjector. */
export function ChakraLabels() {
  const show = useStore((s) => s.layers.chakras && s.layers.labels && s.mode === 'atlas' && s.loaded && (!s.selection || s.selection.kind === 'chakra'))
  const sel = useStore((s) => (s.selection?.kind === 'chakra' ? s.selection.id : null))
  const [narrow, setNarrow] = useState(() => window.innerWidth <= 400)
  useEffect(() => { const on = () => setNarrow(window.innerWidth <= 400); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on) }, [])
  if (!show) return null
  const ids = narrow ? LABEL_IDS.filter((id) => id === sel) : LABEL_IDS
  return (
    <div className="ck-layer" aria-label="脈輪標籤">
      {ids.map((id) => {
        const c = chakraById.get(id)
        if (!c) return null
        const status = CHAKRA_STATUS[id]
        return (
          <button
            key={id}
            ref={(el) => { if (el) labelEls.set(id, el); else labelEls.delete(id) }}
            className={'ck-label' + ' ' + status + (sel === id ? ' on' : '')}
            style={{ ['--c' as string]: GROUP_COLOR[c.group] ?? '#be185d', visibility: 'hidden' }}
            data-testid={'chakra-label-' + id}
            onClick={() => pick('chakra', id)}
          >
            <i />{chakraShort(c)}{status === 'partial' && <em>?</em>}
          </button>
        )
      })}
    </div>
  )
}
