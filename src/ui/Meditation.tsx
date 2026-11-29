import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Square } from 'lucide-react'
import { CHAKRA_STATUS, STATUS_LABEL, chakraById, chakraShort, content, guides } from '../data'
import { useStore, type Breath } from '../store'
import { medSequence, ORDER_LABEL, type MedOrder } from '../lib/meditation'
import { GROUP_COLOR } from '../three/Chakras'
import { ChakraGuide } from './Cards'

const STEPS = [15, 30, 60, 120, 180, 300]
const TOTALS = [0, 5, 10, 20, 30]
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const BREATH: Record<Breath, string> = { off: '關', '4-4': '吸 4・吐 4', '4-6': '吸 4・吐 6' }

/** time-stamp based runner: survives tab throttling; pauses when the page is hidden; keeps the screen awake */
export function MeditationRunner() {
  const running = useStore((s) => s.medRunning)
  const last = useRef<number>(0)
  useEffect(() => {
    if (!running) return
    last.current = performance.now()
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock?.request('screen').then((l) => { lock = l }, () => {})
    const id = window.setInterval(() => {
      const st = useStore.getState()
      const now = performance.now()
      const dt = (now - last.current) / 1000
      last.current = now
      const seq = medSequence(st.medOrder)
      const elapsed = st.medElapsed + dt
      let idx = Math.floor(elapsed / st.medStep)
      if (st.medTotal > 0) {
        if (elapsed >= st.medTotal * 60) { st.setMed({ medRunning: false, medElapsed: st.medTotal * 60 }); return }
        idx = idx % seq.length
      } else if (idx >= seq.length) { st.setMed({ medRunning: false, medElapsed: seq.length * st.medStep, medIndex: seq.length - 1 }); return }
      st.setMed({ medElapsed: elapsed, medIndex: idx })
    }, 250)
    const vis = () => { if (document.hidden) useStore.getState().setMed({ medRunning: false }) }
    document.addEventListener('visibilitychange', vis)
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', vis); lock?.release().catch(() => {}) }
  }, [running])
  return null
}

export function MeditationSettings() {
  const s = useStore()
  const seq = medSequence(s.medOrder)
  const start = () => s.setMed({ medRunning: true, medFocus: true, medChrome: true, medIndex: Math.max(0, s.medIndex), medElapsed: s.medIndex < 0 ? 0 : s.medElapsed })
  const cur = s.medIndex >= 0 ? seq[s.medIndex] : seq[0]
  return (
    <section className="med-settings" data-testid="med-panel">
      <h2 className="h">禪定模式</h2>
      <p className="mut">依序專注十脈輪；吉祥、二空只在清單高亮，不在身上放點。</p>
      <ol className="med-seq">
        {seq.map((id, i) => {
          const c = chakraById.get(id)
          if (!c) return null
          const st = CHAKRA_STATUS[id]
          return <li key={id} className={(i === s.medIndex ? 'on ' : '') + st} style={{ ['--c' as string]: GROUP_COLOR[c.group] }}><i />{chakraShort(c)}{st !== 'confirmed' && <small>{STATUS_LABEL[st]}</small>}</li>
        })}
      </ol>
      <div className="med-form">
        <label>次序<select value={s.medOrder} onChange={(e) => s.setMed({ medOrder: e.target.value as MedOrder, medIndex: -1, medElapsed: 0 })} data-testid="med-order">
          {(Object.keys(ORDER_LABEL) as MedOrder[]).map((k) => <option key={k} value={k}>{ORDER_LABEL[k]}</option>)}</select></label>
        <label>每輪<select value={s.medStep} onChange={(e) => s.setMed({ medStep: Number(e.target.value) })} data-testid="med-step">
          {STEPS.map((x) => <option key={x} value={x}>{x < 60 ? `${x} 秒` : `${x / 60} 分`}</option>)}</select></label>
        <label>總長<select value={s.medTotal} onChange={(e) => s.setMed({ medTotal: Number(e.target.value) })} data-testid="med-total">
          {TOTALS.map((x) => <option key={x} value={x}>{x ? `${x} 分（循環）` : '一輪十脈'}</option>)}</select></label>
        <label>呼吸節拍<select value={s.medBreath} onChange={(e) => s.setMed({ medBreath: e.target.value as Breath })} data-testid="med-breath">
          {(Object.keys(BREATH) as Breath[]).map((k) => <option key={k} value={k}>{BREATH[k]}</option>)}</select></label>
      </div>
      {s.medOrder !== 'practice' && <p className="note">{content.meditation.bottom_up_order_conflict.note}</p>}
      <p className="note">每輪秒數由你自訂：公開文獻沒有統一的固定分鐘數。呼吸節拍只是計數輔助；禪定入門要領為腹部呼吸「吸十分、吐七分」（基金會整理）。</p>
      <button className="pri wide" onClick={start} data-testid="med-start"><Play size={16} />{s.medIndex >= 0 ? '繼續' : '開始'}</button>
      <details className="med-guide" open>
        <summary>本輪說明：{chakraById.get(cur)?.name_zh}</summary>
        <ChakraGuide id={cur} compact />
      </details>
      <details className="med-guide">
        <summary>通用要領</summary>
        <ul className="guide">{guides.common.map((l, i) => <li key={i}><p>{l.t}</p></li>)}</ul>
      </details>
      <p className="card-foot">僅供冥想與教育參考，非醫療建議；身體不適請諮詢醫師。</p>
    </section>
  )
}

function BreathPacer({ mode }: { mode: Breath }) {
  const [phase, setPhase] = useState<'吸' | '吐'>('吸')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (mode === 'off') return
    const [a, b] = mode === '4-4' ? [4, 4] : [4, 6]
    let raf = 0
    const t0 = performance.now()
    const tick = () => {
      const t = ((performance.now() - t0) / 1000) % (a + b)
      const inh = t < a
      const k = inh ? t / a : 1 - (t - a) / b
      if (ref.current) ref.current.style.transform = `scale(${(0.55 + 0.45 * k).toFixed(3)})`
      setPhase((p) => (p === (inh ? '吸' : '吐') ? p : inh ? '吸' : '吐'))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [mode])
  if (mode === 'off') return null
  return <div className="pacer" aria-live="polite" data-testid="breath-pacer"><div ref={ref} className="pacer-ring" /><span>{phase}</span></div>
}

export function MeditationFocus() {
  const s = useStore()
  const [hold, setHold] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const [hint, setHint] = useState(false)
  const holdT = useRef<number | null>(null)
  const seq = medSequence(s.medOrder)
  const id = seq[Math.max(0, s.medIndex)]
  const c = chakraById.get(id)
  useEffect(() => {
    if (!s.medFocus) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      const st = useStore.getState()
      if (!st.medChrome) st.setMed({ medChrome: true })
      else setConfirm(true)
    }
    const onPop = () => {
      const st = useStore.getState()
      history.pushState({ med: 1 }, '')
      if (!st.medChrome) st.setMed({ medChrome: true })
      else setConfirm(true)
    }
    history.pushState({ med: 1 }, '')
    window.addEventListener('keydown', onKey)
    window.addEventListener('popstate', onPop)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('popstate', onPop) }
  }, [s.medFocus])
  // controls stay visible for 6 s after start/resume/tap, then fade away so the screen stays quiet
  useEffect(() => {
    if (!s.medFocus || !s.medRunning || !s.medChrome || confirm) return
    const t = window.setTimeout(() => useStore.getState().setMed({ medChrome: false }), 6000)
    return () => window.clearTimeout(t)
  }, [s.medFocus, s.medRunning, s.medChrome, confirm, hint])
  if (s.mode !== 'meditate' || !s.medFocus || !c) return null
  const end = () => { setConfirm(false); s.setMed({ medRunning: false, medFocus: false, medIndex: -1, medElapsed: 0, medChrome: true }) }
  const startHold = () => {
    const t0 = performance.now()
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 600)
      setHold(k)
      if (k >= 1) { holdT.current = null; setHold(0); end(); return }
      holdT.current = requestAnimationFrame(step)
    }
    holdT.current = requestAnimationFrame(step)
  }
  const stopHold = () => {
    if (holdT.current) { cancelAnimationFrame(holdT.current); holdT.current = null; if (hold < 1) { setHint(true); window.setTimeout(() => setHint(false), 1600) } }
    setHold(0)
  }
  const remain = s.medStep - (s.medElapsed % s.medStep)
  const focusLine = guides.guides[id]?.focus.find((l) => l.lv !== '待確認')?.t ?? '待確認：本站不標點'
  return (
    <div className="med-focus" onClick={() => s.setMed({ medChrome: true })} data-testid="med-focus">
      <div className="med-now" style={{ ['--c' as string]: GROUP_COLOR[c.group] }}>
        <small>{s.medIndex + 1} / {seq.length}・{ORDER_LABEL[s.medOrder]}</small>
        <h2 data-testid="med-current">{c.name_zh}</h2>
        <p>{focusLine}</p>
        <span className="t" data-testid="med-timer">{mmss(remain)}</span>
      </div>
      <BreathPacer mode={s.medBreath} />
      {s.medChrome && (
        <div className="med-chrome" onClick={(e) => e.stopPropagation()}>
          {s.medRunning
            ? <button onClick={() => s.setMed({ medRunning: false })} data-testid="med-pause"><Pause size={18} />暫停</button>
            : <button className="pri" onClick={() => s.setMed({ medRunning: true, medChrome: true })} data-testid="med-resume"><Play size={18} />繼續</button>}
          <button className="hold" onPointerDown={startHold} onPointerUp={stopHold} onPointerLeave={stopHold} style={{ ['--k' as string]: hold }} data-testid="med-stop"><Square size={16} />按住結束</button>
          <button onClick={() => s.setMed({ medChrome: false })}>隱藏</button>
          {hint && <p className="hint" role="status">請按住 0.6 秒結束</p>}
        </div>
      )}
      {!s.medChrome && s.medRunning && (
        <button className="med-mini" aria-label="暫停" onClick={(e) => { e.stopPropagation(); s.setMed({ medRunning: false, medChrome: true }) }} data-testid="med-pause"><Pause size={16} /></button>
      )}
      {confirm && (
        <div className="dialog" role="dialog" aria-modal="true" aria-label="結束禪定？" onClick={(e) => e.stopPropagation()}>
          <p>要結束這次禪定嗎？</p>
          <button className="pri" autoFocus onClick={() => setConfirm(false)} data-testid="med-continue">繼續禪定</button>
          <button onClick={end} data-testid="med-confirm-end">結束</button>
        </div>
      )}
    </div>
  )
}
