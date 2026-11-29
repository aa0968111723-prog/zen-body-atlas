import { organByMesh, meridianById, partName } from '../data'
import { useStore } from '../store'
import { useGeo } from '../data/body'

/** hover readout + model readout + persistent disclaimer */
export function HudFrame() {
  const hover = useStore((s) => s.hover)
  const mode = useStore((s) => s.mode)
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  let hv = ''
  if (hover?.startsWith('mer:')) hv = meridianById.get(hover.slice(4))?.name ?? ''
  else if (hover?.startsWith('pt:')) hv = hover.slice(3)
  else if (hover) {
    const o = organByMesh.get(hover)
    hv = o ? `${partName(hover, sex)}${o.tcm && o.tcm !== o.name ? '・' + o.tcm : ''}` : partName(hover, sex)
  }
  const h = g ? (g.parts.skin.max[1] - g.parts.skin.min[1]).toFixed(2) : '—'
  return (
    <div className="hud">
      {mode === 'atlas' && (
        <div className="hud-read" data-testid="hud-read">
          <span>{sex === 'm' ? 'BodyParts3D・男' : 'HRA VH_F・女'}</span><span>身高 {h} m</span><span>實際比例</span>
        </div>
      )}
      {hv && <div className="hover-tip" data-testid="hover-tip" role="status">{hv}</div>}
    </div>
  )
}
export function SelfHud() {
  const mode = useStore((s) => s.mode)
  const inner = useStore((s) => s.selfInner)
  const swap = useStore((s) => s.swapPerson)
  if (mode !== 'self') return null
  return (
    <div className="self-hud" data-testid="self-hud">
      <span className="l">← 我的左</span>
      <span className="m">第一人稱・{inner ? '內視' : '外觀'}<button onClick={swap} data-testid="self-hud-third">第三人稱</button></span>
      <span className="r">我的右 →</span>
    </div>
  )
}
export function Disclaimer() {
  return <footer className="disclaimer" data-testid="disclaimer">學習用，非醫療建議<span>・For learning only, not medical advice</span></footer>
}
