import { useEffect, useRef } from 'react'
import { CHAKRA_STATUS, MERIDIAN_COLOR, STATUS_LABEL, cards, chakraById, chakraShort, content, ORGAN_GROUP_LABEL } from '../data'
import { useGeo } from '../data/body'
import { useStore } from '../store'
import { pick } from '../lib/select'
import { GROUP_COLOR } from '../three/Chakras'
import { medSequence } from '../lib/meditation'

const scrollMem: Record<string, number> = {}
const SEG = [{ id: 'chakra', label: '十脈輪' }, { id: 'organ', label: '器官' }, { id: 'meridian', label: '經絡' }, { id: 'spine', label: '脊椎' }] as const

export function ListPanel() {
  const tab = useStore((s) => s.listTab)
  const setTab = useStore((s) => s.setListTab)
  const order = useStore((s) => s.medOrder)
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const sel = useStore((s) => s.selection)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    el.scrollTop = scrollMem[tab] ?? 0
    const on = () => { scrollMem[tab] = el.scrollTop }
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [tab])
  const levels = g ? [...Object.keys(g.spine.levels)] : []
  return (
    <div className="lists">
      <div className="seg" role="tablist" aria-label="清單">
        {SEG.map((s) => <button key={s.id} role="tab" aria-selected={tab === s.id} className={tab === s.id ? 'on' : ''} onClick={() => setTab(s.id)} data-testid={'list-' + s.id}>{s.label}</button>)}
      </div>
      <div className="list-scroll" ref={box}>
        {tab === 'chakra' && (
          <ul className="rows">
            {medSequence(order).map((id) => {
              const c = chakraById.get(id)
              if (!c) return null
              const st = CHAKRA_STATUS[id]
              return (
                <li key={id}><button className={'row' + (sel?.kind === 'chakra' && sel.id === id ? ' on' : '')} onClick={() => pick('chakra', id)} data-testid={'chakra-row-' + id}>
                  <i className={'cdot ' + st} style={{ ['--c' as string]: GROUP_COLOR[c.group] }} /><b>{chakraShort(c)}</b><span className="mut">{c.group}</span><em className={'st ' + st}>{STATUS_LABEL[st]}</em>
                </button></li>
              )
            })}
          </ul>
        )}
        {tab === 'organ' && (['zang', 'fu', 'other'] as const).map((grp) => (
          <div key={grp}>
            <h4 className="sub">{ORGAN_GROUP_LABEL[grp]}</h4>
            <ul className="rows">
              {content.organs.filter((o) => o.group === grp).map((o) => {
                const missing = !!(o.mesh && g && !g.parts[o.mesh])
                return (
                  <li key={o.id}><button className={'row' + (sel?.kind === 'organ' && sel.id === o.id ? ' on' : '')} onClick={() => pick('organ', o.id)} data-testid={'organ-row-' + o.id}>
                    <b>{(o.mesh && cards.cards[o.mesh]?.zh) || o.name}</b><span className="mut">{o.en}</span>{missing && <em className="st unconfirmed">此模型無</em>}
                  </button></li>
                )
              })}
            </ul>
          </div>
        ))}
        {tab === 'organ' && g && (
          <>
            <h4 className="sub">{sex === 'f' ? '女性生殖（HRA VH_F）' : '男性生殖（BodyParts3D）'}</h4>
            <ul className="rows">
              {(g.layers.repro ?? []).map((k) => (
                <li key={k}><button className="row" onClick={() => { useStore.getState().setLayer('repro', true); pick('part', k) }} data-testid={'repro-row-' + k}><b>{cards.cards[k]?.zh ?? k}</b><span className="mut">{cards.cards[k]?.en}</span></button></li>
              ))}
            </ul>
            <h4 className="sub">神經（腦深部）</h4>
            <ul className="rows">
              {['pineal', 'pituitary', 'hypothalamus', 'third_ventricle', 'fourth_ventricle'].filter((k) => g.parts[k]).map((k) => (
                <li key={k}><button className="row" onClick={() => pick('part', k)} data-testid={'neuro-row-' + k}><b>{cards.cards[k]?.zh ?? k}</b><span className="mut">{cards.cards[k]?.en}</span></button></li>
              ))}
            </ul>
          </>
        )}
        {tab === 'meridian' && (['twelve_regular', 'eight_extraordinary'] as const).map((grp) => (
          <div key={grp}>
            <h4 className="sub">{grp === 'twelve_regular' ? '十二正經' : '奇經八脈'}</h4>
            <ul className="rows">
              {content.meridians.filter((m) => m.group === grp).map((m) => (
                <li key={m.id}><button className={'row' + (sel?.kind === 'meridian' && sel.id === m.id ? ' on' : '')} onClick={() => pick('meridian', m.id)} data-testid={'mer-row-' + m.id}>
                  <i className="mdot" style={{ background: MERIDIAN_COLOR[m.id] }} /><b>{m.name}</b><span className="mut">{m.id}</span>
                </button></li>
              ))}
            </ul>
          </div>
        ))}
        {tab === 'spine' && (
          <ul className="rows spine-rows" data-testid="spine-list">
            {levels.map((l) => {
              const key = l === 'sacrum' || l === 'coccyx' ? l : 'vert_' + l
              const c = cards.cards[key]
              const wm = g && g.chakras.wuming?.region && g.spine.levels[l] && g.spine.levels[l].body[1] <= g.chakras.wuming.region.yMax + 0.01 && g.spine.levels[l].body[1] >= g.chakras.wuming.region.yMin - 0.03
              return (
                <li key={l}><button className={'row' + (sel?.kind === 'part' && sel.id === key ? ' on' : '')} onClick={() => { useStore.getState().setLayer('spine', true); pick('part', key) }} data-testid={'vert-row-' + l}>
                  <b className="lvl">{l === 'sacrum' ? 'S' : l === 'coccyx' ? 'Co' : l}</b><span>{c?.zh ?? l}</span>{c?.landmark && <span className="mut ell">{c.landmark}</span>}{wm && <em className="st partial">無明區段</em>}{l === 'L6' && <em className="st unconfirmed">變異</em>}
                </button></li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
