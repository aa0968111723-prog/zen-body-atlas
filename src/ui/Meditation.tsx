import { useEffect, useRef } from 'react'
import { Pause, Play, Square } from 'lucide-react'
import { chakraById, chakraShort, CHAKRA_STATUS } from '../data'
import { useStore } from '../store'
import { medSequence, ORDER_LABEL, type MedOrder } from '../lib/meditation'
import { GROUP_COLOR } from '../three/Chakras'

const STEPS = [10, 20, 30, 60]
const TOTALS = [0, 5, 10, 15, 20]
function mmss(s: number) {
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

export function MeditationRunner() {
  const running = useStore((s) => s.medRunning)
  const last = useRef(0)
  useEffect(() => {
    if (!running) return
    last.current = performance.now()
    const h = window.setInterval(() => {
      const st = useStore.getState()
      const now = performance.now()
      const dt = (now - last.current) / 1000
      last.current = now
      const seq = medSequence(st.medOrder)
      const sec = st.medSeconds + dt
      const elapsed = st.medElapsed + dt
      if (st.medTotal > 0 && elapsed >= st.medTotal * 60) {
        st.setMed({ medRunning: false, medElapsed: st.medTotal * 60, medIndex: -1, medSeconds: 0 })
        return
      }
      if (sec >= st.medStep) {
        let next = st.medIndex + 1
        if (next >= seq.length) {
          if (st.medTotal > 0) next = 0
          else { st.setMed({ medRunning: false, medIndex: -1, medSeconds: 0, medElapsed: elapsed }); return }
        }
        st.setMed({ medIndex: next, medSeconds: 0, medElapsed: elapsed })
      } else st.setMed({ medSeconds: sec, medElapsed: elapsed })
    }, 200)
    return () => window.clearInterval(h)
  }, [running])
  return null
}

export function MeditationPanel() {
  const s = useStore()
  if (s.mode !== 'meditate') return null
  const seq = medSequence(s.medOrder)
  const activeId = s.medIndex >= 0 ? seq[s.medIndex] : null
  const active = activeId ? chakraById.get(activeId) : null
  const st = activeId ? CHAKRA_STATUS[activeId] : null
  const start = () => s.setMed({ medRunning: true, medIndex: s.medIndex < 0 ? 0 : s.medIndex, medElapsed: s.medIndex < 0 ? 0 : s.medElapsed })
  const stop = () => s.setMed({ medRunning: false, medIndex: -1, medSeconds: 0, medElapsed: 0 })
  return (
    <>
      <div className="med-focus" aria-live="polite" data-testid="med-focus">
        {active ? (
          <>
            <div className="breath" style={{ ['--c' as string]: GROUP_COLOR[active.group] }}><i /></div>
            <h2 style={{ color: GROUP_COLOR[active.group] }}>{chakraShort(active)}</h2>
            <p>{st === 'unconfirmed' ? '待確認・不在身上標點，只默念其名' : st === 'partial' ? '部分確認・虛線位置' : active.front_or_back?.split('，')[0]}</p>
            <div className="med-prog"><i style={{ width: `${Math.min(100, (s.medSeconds / s.medStep) * 100)}%` }} /></div>
          </>
        ) : (
          <p className="med-hint">放鬆・調息・依序觀照十脈輪</p>
        )}
      </div>
      <section className="med-panel glass" data-testid="med-panel">
        <div className="med-seq">
          {seq.map((id, i) => {
            const c = chakraById.get(id)
            if (!c) return null
            return (
              <span key={id + i} className={(i === s.medIndex ? 'on ' : i < s.medIndex ? 'done ' : '') + CHAKRA_STATUS[id]} style={{ ['--c' as string]: GROUP_COLOR[c.group] }}>
                {chakraShort(c)}
              </span>
            )
          })}
        </div>
        <div className="med-ctrl">
          <label>次序
            <select value={s.medOrder} onChange={(e) => s.setMed({ medOrder: e.target.value as MedOrder, medIndex: -1, medSeconds: 0 })} data-testid="med-order">
              {(Object.keys(ORDER_LABEL) as MedOrder[]).map((k) => <option key={k} value={k}>{ORDER_LABEL[k]}</option>)}
            </select>
          </label>
          <label>每輪
            <select value={s.medStep} onChange={(e) => s.setMed({ medStep: Number(e.target.value) })} data-testid="med-step">
              {STEPS.map((x) => <option key={x} value={x}>{x} 秒</option>)}
            </select>
          </label>
          <label>計時
            <select value={s.medTotal} onChange={(e) => s.setMed({ medTotal: Number(e.target.value) })} data-testid="med-total">
              {TOTALS.map((x) => <option key={x} value={x}>{x ? `${x} 分` : '一輪'}</option>)}
            </select>
          </label>
          <div className="med-btns">
            {s.medRunning ? (
              <button className="pri" onClick={() => s.setMed({ medRunning: false })} data-testid="med-pause"><Pause size={15} />暫停</button>
            ) : (
              <button className="pri" onClick={start} data-testid="med-start"><Play size={15} />{s.medIndex >= 0 ? '繼續' : '開始'}</button>
            )}
            <button onClick={stop} aria-label="停止" data-testid="med-stop"><Square size={14} /></button>
            <span className="timer" data-testid="med-timer">{mmss(s.medElapsed)}{s.medTotal ? ` / ${s.medTotal}:00` : ''}</span>
          </div>
        </div>
        {s.medOrder !== 'practice' && <p className="fine">兩份出處對「名色、吉祥」上下次序不同，並列供選。</p>}
      </section>
    </>
  )
}
