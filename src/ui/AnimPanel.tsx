import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, Atom } from 'lucide-react'
import { useStore, type AnimKind } from '../store'
import { ANIM_FACTS, AP, BREATH_PHASE_LABEL, CARDIAC_MS, HEART_PHASE_LABEL, NERVE_CYCLE, NERVE_PHASE_LABEL, animClock, apAt, breathState, heartState, nervePhase } from '../lib/physio'
import { MOLS } from './Molecule'

const KINDS: { id: AnimKind; label: string }[] = [{ id: 'heart', label: '心跳' }, { id: 'breath', label: '呼吸' }, { id: 'nerve', label: '神經傳導' }]
const RATES: Record<AnimKind, number[]> = { heart: [60, 75, 100], breath: [12, 15, 18], nerve: [1] }
const DEF_RATE: Record<AnimKind, number> = { heart: 75, breath: 12, nerve: 1 }
const MOL_FOR: Record<AnimKind, string[]> = { heart: ['4HHB'], breath: ['4HHB'], nerve: ['6AGF'] }

/** live readout driven by rAF from the shared physiology clock */
function useLive(kind: AnimKind, rate: number) {
  const [s, set] = useState({ label: '', ph: 0, mv: AP.rest })
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const t = animClock.t
      if (kind === 'heart') { const h = heartState(t, rate); set({ label: HEART_PHASE_LABEL[h.phase], ph: h.ph, mv: 0 }) }
      else if (kind === 'breath') { const b = breathState(t, rate); set({ label: BREATH_PHASE_LABEL[b.phase], ph: b.ph, mv: 0 }) }
      else {
        const ph = (t % NERVE_CYCLE) / NERVE_CYCLE
        const x = ph * 2.6 * AP.ms - 0.3 // ms within one action potential (slowed for display)
        set({ label: NERVE_PHASE_LABEL[nervePhase(x)], ph, mv: apAt(x) })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [kind, rate])
  return s
}

function HeartBar({ ph }: { ph: number }) {
  const a = CARDIAC_MS.atrial / 8, v = CARDIAC_MS.vsys / 8
  return (
    <div className="phasebar" aria-hidden>
      <i className="pa" style={{ width: a + '%' }}>心房</i><i className="pv" style={{ width: v + '%' }}>心室收縮</i><i className="pd" style={{ width: 100 - a - v + '%' }}>心室舒張</i>
      <b style={{ left: ph * 100 + '%' }} />
    </div>
  )
}
function ApTrace({ ph }: { ph: number }) {
  const W = 300, H = 90
  const y = (mv: number) => H - 8 - ((mv + 90) / 130) * (H - 16)
  const pts: string[] = []
  for (let i = 0; i <= 120; i++) { const x = (i / 120) * 2.6 * AP.ms - 0.3; pts.push(`${(i / 120) * W},${y(apAt(x)).toFixed(1)}`) }
  return (
    <svg className="aptrace" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="動作電位曲線：−70 mV 靜止、+30 mV 峰值，約 2 毫秒">
      <line x1="0" x2={W} y1={y(-70)} y2={y(-70)} className="ref" /><text x="2" y={y(-70) - 3}>−70 mV</text>
      <line x1="0" x2={W} y1={y(30)} y2={y(30)} className="ref" /><text x="2" y={y(30) + 11}>+30 mV</text>
      <polyline points={pts.join(' ')} className="ap" />
      <line x1={ph * W} x2={ph * W} y1="0" y2={H} className="cur" />
    </svg>
  )
}

export function AnimPanel() {
  const kind = useStore((s) => s.animKind)
  const playing = useStore((s) => s.animPlaying)
  const rate = useStore((s) => s.animRate)
  const slow = useStore((s) => s.animSlow)
  const set = useStore((s) => s.setAnim)
  const live = useLive(kind, rate)
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } set({ animRate: DEF_RATE[kind] }) }, [kind, set])
  return (
    <section className="anim-panel" data-testid="anim-panel">
      <h2 className="h">醫學動畫</h2>
      <div className="seg" role="tablist" aria-label="動畫">
        {KINDS.map((k) => <button key={k.id} role="tab" aria-selected={kind === k.id} className={kind === k.id ? 'on' : ''} onClick={() => set({ animKind: k.id })} data-testid={'anim-' + k.id}>{k.label}</button>)}
      </div>
      <div className="anim-live" aria-live="polite">
        <span className="ph" data-testid="anim-phase">{live.label}</span>
        {kind === 'nerve' && <span className="mv" data-testid="anim-mv">{Math.round(live.mv)} mV</span>}
      </div>
      {kind === 'heart' && <HeartBar ph={live.ph} />}
      {kind === 'breath' && <div className="phasebar" aria-hidden><i className="pa" style={{ width: '40%' }}>吸氣</i><i className="pd" style={{ width: '60%' }}>吐氣</i><b style={{ left: live.ph * 100 + '%' }} /></div>}
      {kind === 'nerve' && <ApTrace ph={live.ph} />}
      <div className="anim-ctrl">
        <button className="pri" onClick={() => set({ animPlaying: !playing })} data-testid="anim-play" aria-pressed={playing}>{playing ? <Pause size={16} /> : <Play size={16} />}{playing ? '暫停' : '播放'}</button>
        <button onClick={() => { animClock.t = 0 }} data-testid="anim-restart"><RotateCcw size={16} />重來</button>
        {kind !== 'nerve' && (
          <label>{kind === 'heart' ? '心率' : '呼吸'}<select value={rate} onChange={(e) => set({ animRate: Number(e.target.value) })} data-testid="anim-rate">
            {RATES[kind].map((r) => <option key={r} value={r}>{r} {kind === 'heart' ? '次／分' : '次／分'}</option>)}</select></label>
        )}
        <label>速度<select value={slow} onChange={(e) => set({ animSlow: Number(e.target.value) })} data-testid="anim-slow">
          {[1, 2, 4].map((x) => <option key={x} value={x}>{x === 1 ? '實際' : `慢 ${x} 倍`}</option>)}</select></label>
      </div>
      {kind === 'heart' && rate !== 75 && <p className="note">各期時間依 75 次／分的教科書值等比例縮放（示意）；實際心率加快時主要縮短的是舒張期。</p>}
      {kind === 'breath' && <p className="note">吸、吐時間比與肺、橫膈的位移幅度為示意，不是實測值。</p>}
      {kind === 'nerve' && <p className="note">真實動作電位約 2 毫秒，畫面已大幅放慢；黃色光點沿脊髓下行只是示意傳導方向，不代表真實傳導速度。</p>}
      <h3 className="sub">依據</h3>
      <ol className="srcs facts" data-testid="anim-facts">
        {ANIM_FACTS[kind].map((f, i) => <li key={i}>{f.t} <a href={f.url} target="_blank" rel="noreferrer">{f.src}</a></li>)}
      </ol>
      <h3 className="sub">分子結構</h3>
      <div className="mol-list">
        {MOL_FOR[kind].map((id) => (
          <button key={id} className="ghost" onClick={() => set({ molOpen: id })} data-testid={'mol-open-' + id}><Atom size={16} />{MOLS[id].zh}<small>PDB {id}</small></button>
        ))}
      </div>
      <p className="card-foot">學習用，非醫療建議。</p>
    </section>
  )
}
