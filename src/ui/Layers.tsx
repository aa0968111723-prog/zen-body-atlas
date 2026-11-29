import { RotateCcw } from 'lucide-react'
import { LAYER_GROUPS, LAYER_LABEL, useStore, type LayerKey } from '../store'
import { useGeo } from '../data/body'

const SWATCH: Partial<Record<LayerKey, string>> = {
  skin: '#d9a88a', zang: '#b83b3b', fu: '#d48b78', other: '#e0b9a6', spine: '#ece2cc', skeleton: '#d8cfb8', neuro: '#f0c24a', vessels: '#c62828', repro: '#d0807f',
  m12: '#2563eb', m8: '#4f46e5', points: '#0f172a', chakras: '#be185d', sanjiao: '#b45309', labels: '#475569', anim: '#0f766e',
}
const LEGEND: Partial<Record<LayerKey, string>> = {
  vessels: '紅＝動脈，藍＝靜脈／肺動脈幹，米白＝軟骨',
  neuro: '黃＝脊髓與脊神經；紫松果體、橘下視丘、粉腦下垂體、藍腦室',
  spine: '象牙＝椎骨，淺藍＝椎間盤',
  chakras: '實心＝已確認；虛線圈＝部分確認；吉祥、二空待確認不標點',
  points: 'WHO 2008 十四經 361 穴，左右對稱各一',
  anim: '心跳約 72 次／分、呼吸約 12 次／分、神經衝動示意',
  sanjiao: '虛線＝橫膈穹頂與肚臍平面（本模型實測）',
}
const OPAC: LayerKey[] = ['skin', 'zang', 'fu', 'other', 'spine', 'skeleton', 'neuro', 'vessels', 'repro']

export function LayerPanel() {
  const layers = useStore((s) => s.layers)
  const opacity = useStore((s) => s.opacity)
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const toggle = useStore((s) => s.toggleLayer)
  const setOp = useStore((s) => s.setOpacity)
  const reset = useStore((s) => s.resetLayers)
  const has = (k: LayerKey) => {
    if (!g) return true
    if (k === 'skeleton') return (g.layers.skeleton?.length ?? 0) > 0
    if (k === 'repro') return (g.layers.repro?.length ?? 0) > 0
    return true
  }
  const note = (k: LayerKey) => {
    if (!g) return null
    if (k === 'skeleton' && sex === 'f') return 'HRA VH_F 只有下肢骨、髂骨、胸骨'
    if (k === 'skeleton' && sex === 'm') return '男性含顱骨、肋骨、四肢；不含肋軟骨'
    if (k === 'repro') return sex === 'f' ? '子宮、卵巢、輸卵管、陰道、乳腺' : '睪丸、陰莖海綿體／尿道海綿體；攝護腺在其他器官'
    if (k === 'neuro') return sex === 'f' ? '脊髓 C1–S4 分節網格；無腦下垂體網格' : '脊髓只有上頸段網格，其餘為推導細管'
    if (k === 'spine') return sex === 'f' ? 'C1–尾骨；此捐贈者有 L6（變異）' : 'C1–薦骨；BodyParts3D 無尾骨、T12/L1 椎間盤網格'
    if (k === 'fu' && sex === 'f') return 'HRA VH_F 無胃、食道網格'
    return null
  }
  return (
    <div className="layers" data-testid="layer-panel">
      {LAYER_GROUPS.map((grp) => (
        <fieldset key={grp.id} className="lgroup">
          <legend>{grp.label}</legend>
          {grp.keys.map((k) => {
            const ok = has(k)
            const n = note(k)
            return (
              <div key={k} className={'lrow' + (layers[k] ? ' on' : '') + (ok ? '' : ' off')}>
                <label className="lmain">
                  <i className="sw" style={{ background: SWATCH[k] }} />
                  <span className="lname">{LAYER_LABEL[k]}{n && <small>{n}</small>}{!ok && <small className="warn">此模型無此圖層</small>}</span>
                  <input type="checkbox" role="switch" className="switch" checked={layers[k] && ok} disabled={!ok} aria-disabled={!ok} onChange={() => toggle(k)} data-testid={'layer-' + k} />
                </label>
                {layers[k] && ok && OPAC.includes(k) && (
                  <input className="op" type="range" min={0.05} max={1} step={0.05} value={opacity[k] ?? 1} onChange={(e) => setOp(k, Number(e.target.value))} aria-label={LAYER_LABEL[k] + '透明度'} data-testid={'op-' + k} />
                )}
                {layers[k] && LEGEND[k] && <p className="legend">{LEGEND[k]}</p>}
              </div>
            )
          })}
        </fieldset>
      ))}
      <button className="ghost wide" onClick={reset} data-testid="layers-reset"><RotateCcw size={15} />重設圖層</button>
    </div>
  )
}
