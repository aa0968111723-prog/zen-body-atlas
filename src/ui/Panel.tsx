import { useState } from 'react'
import { ChevronUp, Layers as LayersIcon, List } from 'lucide-react'
import { CHAKRA_STATUS, MERIDIAN_COLOR, STATUS_LABEL, chakraShort, content, ORGAN_GROUP_LABEL } from '../data'
import { LAYER_LABEL, useStore, type Layers } from '../store'
import { pick } from '../lib/select'
import { GROUP_COLOR } from '../three/Chakras'

const LAYER_KEYS: (keyof Layers)[] = ['skin', 'zang', 'fu', 'other', 'm12', 'm8', 'chakras', 'sanjiao', 'labels']

export function LayerToggles() {
  const layers = useStore((s) => s.layers)
  const toggle = useStore((s) => s.toggleLayer)
  return (
    <div className="layers">
      {LAYER_KEYS.map((k) => (
        <button key={k} className={'chip' + (layers[k] ? ' on' : '')} aria-pressed={layers[k]} data-testid={'layer-' + k} onClick={() => toggle(k)}>
          <i />{LAYER_LABEL[k]}
        </button>
      ))}
    </div>
  )
}

function Lists() {
  const [tab, setTab] = useState<'organ' | 'meridian' | 'chakra'>('organ')
  const sel = useStore((s) => s.selection)
  const isSel = (k: string, id: string) => sel?.kind === k && sel.id === id
  const chakras = [...content.chakras].sort((a, b) => a.order_bottom_up - b.order_bottom_up).reverse()
  return (
    <div className="lists">
      <div className="seg">
        {(['organ', 'meridian', 'chakra'] as const).map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)} data-testid={'list-tab-' + t}>
            {t === 'organ' ? '臟腑' : t === 'meridian' ? '經絡' : '十脈輪'}
          </button>
        ))}
      </div>
      <div className="list-body">
        {tab === 'organ' && (['zang', 'fu', 'other'] as const).map((g) => (
          <section key={g}>
            <h4>{ORGAN_GROUP_LABEL[g]}</h4>
            <div className="tags">
              {content.organs.filter((o) => o.group === g).map((o) => (
                <button key={o.id} className={'tag' + (isSel('organ', o.id) ? ' on' : '') + (o.noMesh ? ' dim' : '')} data-testid={'organ-' + o.id} onClick={() => pick('organ', o.id)}>
                  {o.name.replace('（解剖學脾臟）', '')}
                </button>
              ))}
            </div>
          </section>
        ))}
        {tab === 'meridian' && (['twelve_regular', 'eight_extraordinary'] as const).map((g) => (
          <section key={g}>
            <h4>{g === 'twelve_regular' ? '十二正經' : '奇經八脈'}</h4>
            <div className="rows">
              {content.meridians.filter((m) => m.group === g).map((m) => (
                <button key={m.id} className={'row' + (isSel('meridian', m.id) ? ' on' : '')} data-testid={'meridian-' + m.id} onClick={() => pick('meridian', m.id)}>
                  <i style={{ background: MERIDIAN_COLOR[m.id] }} />
                  <span>{m.name}</span><small>{m.id}</small>
                </button>
              ))}
            </div>
          </section>
        ))}
        {tab === 'chakra' && (
          <section>
            <h4>由上而下・天人地</h4>
            <div className="rows">
              {chakras.map((c) => {
                const st = CHAKRA_STATUS[c.id]
                return (
                  <button key={c.id} className={'row ck ' + st + (isSel('chakra', c.id) ? ' on' : '')} data-testid={'chakra-' + c.id} onClick={() => pick('chakra', c.id, st !== 'unconfirmed')}>
                    <i className="ckdot" style={{ ['--c' as string]: GROUP_COLOR[c.group] }} />
                    <span>{chakraShort(c)}</span>
                    <small className={'st ' + st}>{STATUS_LABEL[st]}</small>
                  </button>
                )
              })}
            </div>
            <p className="fine">實心＝已確認；虛線＝部分確認；待確認者不在身上標點。</p>
          </section>
        )}
      </div>
    </div>
  )
}

export function Panel() {
  const sheetOpen = useStore((s) => s.sheetOpen)
  const setSheet = useStore((s) => s.setSheet)
  return (
    <aside className={'panel glass' + (sheetOpen ? ' open' : '')} data-testid="panel">
      <button className="sheet-handle" onClick={() => setSheet(!sheetOpen)} aria-label="展開面板">
        <span className="grip" />
        <span className="sh-l"><LayersIcon size={14} />圖層</span>
        <span className="sh-l"><List size={14} />清單</span>
        <ChevronUp size={16} className="chev" />
      </button>
      <div className="panel-inner">
        <h3 className="ph"><LayersIcon size={14} />圖層</h3>
        <LayerToggles />
        <Lists />
      </div>
    </aside>
  )
}
