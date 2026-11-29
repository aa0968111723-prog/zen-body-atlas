import { organByMesh, meridianById } from '../data'
import { useStore } from '../store'

/** Decorative HUD frame + hover readout + persistent disclaimer. */
export function HudFrame() {
  const hover = useStore((s) => s.hover)
  const mode = useStore((s) => s.mode)
  let hv = ''
  if (hover?.startsWith('mer:')) hv = meridianById.get(hover.slice(4))?.name ?? ''
  else if (hover) {
    const o = organByMesh.get(hover)
    hv = o ? `${o.name.replace('（解剖學脾臟）', '')}${o.tcm && o.tcm !== o.name ? '・' + o.tcm : ''}` : ''
  }
  return (
    <div className="hud" aria-hidden={!hv}>
      <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
      {mode === 'atlas' && (
        <div className="hud-read">
          <span>BP3D・TARO ♂</span><span>1.72 m</span><span>Y↑ +Z 前</span>
        </div>
      )}
      {hv && <div className="hover-tip" data-testid="hover-tip">{hv}</div>}
    </div>
  )
}
export function Disclaimer() {
  return (
    <footer className="disclaimer" data-testid="disclaimer">
      學習用，非醫療建議 <span>・For learning only</span>
    </footer>
  )
}
