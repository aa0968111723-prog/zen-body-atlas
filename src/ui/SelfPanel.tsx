import { Eye, Layers, RotateCcw, User } from 'lucide-react'
import { useStore } from '../store'
import { useGeo } from '../data/body'
import { GuideList } from './Cards'
import { SELF_CHAKRAS, SELF_ORGANS, SELF_UNCONFIRMED, selfKey, selfSelect, selfSteps, targetName } from '../lib/selfGuide'

/** 我的視角: pick a target, then 4 steps (landmark -> direction/distance -> depth -> focus method) in my own body frame. */
export function SelfPanel() {
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const sel = useStore((s) => s.selection)
  const inner = useStore((s) => s.selfInner)
  const setSelf = useStore((s) => s.setSelf)
  const swap = useStore((s) => s.swapPerson)
  const recenter = useStore((s) => s.selfRecenter)
  const select = useStore((s) => s.select)
  const key = selfKey(sel)
  const S = g?.self
  const organs = SELF_ORGANS.filter((k) => S?.targets[k])
  const order = [...SELF_CHAKRAS.filter((k) => S?.targets[k]), ...organs]
  const r = g && key ? selfSteps(g, key) : null
  const go = (k: string) => { const t = selfSelect(k); select({ kind: t.kind, id: t.id }) }
  const i = key ? order.indexOf(key) : -1
  return (
    <div className="self-panel" data-testid="self-panel">
      <header className="self-head">
        <h2><User size={18} />我的視角</h2>
        <p>從自己的眼睛往下看：<b>畫面左邊就是我的左邊</b>。低頭時畫面上方是身體前面、下方靠近自己的胸口；文字裡的「上／下」一律指頭頂／腳的方向。拖曳（或方向鍵）可小幅轉頭；往下看時視點會微微前傾，模擬低頭。</p>
      </header>
      <div className="self-ctrl">
        <label className="self-sw"><input type="checkbox" role="switch" checked={inner} onChange={(e) => setSelf({ selfInner: e.target.checked })} data-testid="self-inner" /><span><Layers size={15} />內視：皮膚半透明，看見器官、脊椎與脈輪</span></label>
        <div className="row">
          <button onClick={recenter} data-testid="self-reset"><RotateCcw size={15} />視線回正</button>
          <button className="pri" onClick={swap} data-testid="self-third"><Eye size={15} />切到第三人稱</button>
        </div>
      </div>
      {!S && <p className="note">此模型尚無第一人稱資料。</p>}
      {S && (
        <>
          <h3 className="sub">脈輪</h3>
          <div className="chips" role="list">
            {SELF_CHAKRAS.filter((k) => S.targets[k]).map((k) => (
              <button key={k} role="listitem" className={'chip' + (key === k ? ' on' : '')} aria-pressed={key === k} onClick={() => go(k)} data-testid={'self-t-' + k}>{targetName(k, sex).replace('脈輪', '')}</button>
            ))}
            {SELF_UNCONFIRMED.map((k) => <span key={k} className="chip off" data-testid={'self-t-' + k} title="出處未給位置">{targetName(k, sex).replace('脈輪', '')}・待確認</span>)}
          </div>
          <h3 className="sub">器官</h3>
          <div className="chips" role="list">
            {organs.map((k) => (
              <button key={k} role="listitem" className={'chip' + (key === k ? ' on' : '')} aria-pressed={key === k} onClick={() => go(k)} data-testid={'self-t-' + k}>{targetName(k, sex)}</button>
            ))}
          </div>
        </>
      )}
      {r && key && (
        <section className="self-steps" data-testid="self-steps" aria-live="polite">
          <h3 data-testid="self-title">{targetName(key, sex)}</h3>
          {!r.visible && <p className="note warn" data-testid="self-hidden">頭部的脈輪在眼睛後方，第一人稱看不到；請照下面步驟用感覺定位，或切到第三人稱看位置。</p>}
          <ol>
            {r.steps.map((s) => (
              <li key={s.n} data-testid={'self-step-' + s.n}>
                <b>{s.title}</b>
                {s.text && <p>{s.text}</p>}
                {s.lines && <GuideList lines={s.lines} />}
                {s.note && <p className="note">{s.note}</p>}
              </li>
            ))}
          </ol>
          <p className="note">量自{sex === 'm' ? ' BodyParts3D 男性' : ' HRA VH_F 女性'}模型。寸依 WHO 骨度分寸（胸骨上窩→劍突胸骨連接 9 寸、劍突胸骨連接→肚臍 8 寸、肚臍→恥骨 5 寸、兩乳頭間 8 寸、背後正中→肩胛內緣 3 寸）；1 指≈¾ 寸（四指併攏＝3 寸）。每個人比例不同，僅供學習，非醫療建議。</p>
          <div className="row">
            <button disabled={i <= 0} onClick={() => go(order[i - 1])} data-testid="self-prev">上一個</button>
            <button disabled={i < 0 || i >= order.length - 1} onClick={() => go(order[i + 1])} data-testid="self-next">下一個</button>
          </div>
        </section>
      )}
    </div>
  )
}
