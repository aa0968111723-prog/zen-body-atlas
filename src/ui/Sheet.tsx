import { useEffect, useRef, useState } from 'react'
import { Eye, Layers3, List } from 'lucide-react'
import { useStore, type SheetState } from '../store'
import { LayerPanel } from './Layers'
import { ListPanel } from './Lists'
import { DetailCard } from './Cards'
import { MeditationSettings } from './Meditation'
import { AnimPanel } from './AnimPanel'
import { SelfPanel } from './SelfPanel'
import { partName, chakraById, meridianById, organById } from '../data'

export function useIsMobile() {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)
  useEffect(() => {
    const on = () => setM(window.innerWidth < 768)
    window.addEventListener('resize', on)
    window.addEventListener('orientationchange', on)
    return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on) }
  }, [])
  return m
}
const NEXT: Record<SheetState, SheetState> = { closed: 'half', half: 'full', full: 'closed' }

function selTitle(): string {
  const s = useStore.getState()
  const sel = s.selection
  if (!sel) return ''
  if (sel.kind === 'chakra') return chakraById.get(sel.id)?.name_zh ?? ''
  if (sel.kind === 'organ') return organById.get(sel.id)?.name ?? ''
  if (sel.kind === 'meridian') return meridianById.get(sel.id)?.name ?? ''
  if (sel.kind === 'part') return partName(sel.id, s.sex)
  return sel.id
}

export function Sheet() {
  const mode = useStore((s) => s.mode)
  const sheet = useStore((s) => s.sheet)
  const setSheet = useStore((s) => s.setSheet)
  const tab = useStore((s) => s.panelTab)
  const setTab = useStore((s) => s.setPanelTab)
  const sel = useStore((s) => s.selection)
  const medFocus = useStore((s) => s.medFocus)
  const mobile = useIsMobile()
  const ref = useRef<HTMLElement>(null)
  const drag = useRef<{ y: number; t: number; h: number } | null>(null)
  const [dy, setDy] = useState(0)
  const body = useRef<HTMLDivElement>(null)
  // a new selection always starts at the top of its card (the list may have been scrolled far down)
  useEffect(() => { if (sel) body.current?.scrollTo({ top: 0 }) }, [sel])
  if (mode === 'micro' || (mode === 'meditate' && medFocus)) return null
  const state: SheetState = mobile ? sheet : 'full'
  const down = (e: React.PointerEvent) => {
    if (!mobile) return
    drag.current = { y: e.clientY, t: performance.now(), h: ref.current?.getBoundingClientRect().height ?? 0 }
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }
  const move = (e: React.PointerEvent) => { if (drag.current) setDy(e.clientY - drag.current.y) }
  const up = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    const delta = e.clientY - d.y
    const v = delta / Math.max(1, performance.now() - d.t)
    setDy(0)
    if (Math.abs(delta) < 6) { setSheet(NEXT[sheet]); return }
    const order: SheetState[] = ['closed', 'half', 'full']
    const i = order.indexOf(sheet)
    if (v > 0.5 || delta > 80) setSheet(order[Math.max(0, i - 1)])
    else if (v < -0.5 || delta < -80) setSheet(order[Math.min(2, i + 1)])
  }
  const onScroll = (e: React.UIEvent<HTMLDivElement>) => { void e }
  const title = sel ? selTitle() : ''
  return (
    <aside ref={ref} className={'sheet s-' + state + (mobile ? ' mobile' : ' drawer') + (state !== 'closed' ? ' open' : '')} style={dy ? { transform: `translateY(${Math.max(-200, dy)}px)`, transition: 'none' } : undefined} data-testid="panel" aria-label="資訊面板">
      {mobile && (
        <button className="grab sheet-handle" aria-expanded={state !== 'closed'} aria-label={state === 'closed' ? '展開面板' : state === 'half' ? '全開面板' : '收合面板'}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} data-testid="sheet-grab">
          <i />{state === 'closed' && <span className="peek">{title || (mode === 'meditate' ? '禪定設定' : mode === 'anim' ? '醫學動畫' : mode === 'self' ? '我的視角・步驟' : '圖層・清單')}</span>}
        </button>
      )}
      <div className="sheet-body" ref={body} onScroll={onScroll}>
        {mode === 'meditate' ? <MeditationSettings /> : mode === 'anim' ? <AnimPanel /> : mode === 'self' ? <SelfPanel /> : sel ? (
          <>
            {(sel.kind === 'organ' || sel.kind === 'chakra') && <button className="to-self" onClick={() => useStore.getState().swapPerson()} data-testid="to-self"><Eye size={15} />用我的視角找這裡</button>}
            <DetailCard />
          </>
        ) : (
          <>
            <div className="ptabs" role="tablist" aria-label="面板">
              <button role="tab" aria-selected={tab === 'layers'} className={tab === 'layers' ? 'on' : ''} onClick={() => { setTab('layers'); if (mobile && sheet === 'closed') setSheet('half') }} data-testid="tab-layers"><Layers3 size={16} />圖層</button>
              <button role="tab" aria-selected={tab === 'list'} className={tab === 'list' ? 'on' : ''} onClick={() => { setTab('list'); if (mobile && sheet === 'closed') setSheet('half') }} data-testid="tab-list"><List size={16} />清單</button>
            </div>
            {tab === 'layers' ? <LayerPanel /> : <ListPanel />}
          </>
        )}
      </div>
    </aside>
  )
}
