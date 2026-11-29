import { useState } from 'react'
import { ChevronDown, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react'
import { anySource, content, microCites } from '../data'
import { useStore } from '../store'
import { fmtLen, physicalLog, stageIndexAt, stagesFor, Z_MAX } from '../three/micro/stages'

const BASE = import.meta.env.BASE_URL

export function MicroHud() {
  const mode = useStore((s) => s.mode)
  const z = useStore((s) => s.microZView)
  const target = useStore((s) => s.microZ)
  const branch = useStore((s) => s.microBranch)
  const auto = useStore((s) => s.microAuto)
  const setMicro = useStore((s) => s.setMicro)
  const [more, setMore] = useState(false)
  if (mode !== 'micro') return null
  const stages = stagesFor(branch)
  const idx = stageIndexAt(z)
  const stage = stages[idx]
  const lv = content.micro.levels.find((l) => l.id === stage.levelId)
  const logv = physicalLog(z, stages)
  const len = Math.pow(10, logv)
  const go = (nz: number) => setMicro({ microZ: Math.max(0, Math.min(Z_MAX, nz)), microAuto: false })
  const atEnd = target >= Z_MAX - 0.01
  const subtitle = stage.id === 'ttaggg' ? (logv <= -9.9 ? '≈ 0.1 nm・原子尺度' : '每鹼基對約 0.34 nm') : lv?.scale.display
  return (
    <>
      <div className="micro-top" data-testid="micro-hud">
        <div className="crumbs">
          {stages.map((s, i) => (
            <button key={s.id} className={i === idx ? 'on' : i < idx ? 'past' : ''} onClick={() => go(i)} data-testid={'micro-stage-' + s.id}>{s.name}</button>
          ))}
        </div>
        <div className="scale-read">
          <span className="lv" data-testid="micro-level">{stage.name}</span>
          <span className="val" data-testid="micro-scale">{fmtLen(len)}</span>
          <span className="exp">10<sup>{logv.toFixed(1)}</sup> m</span>
        </div>
        <div className="logbar" aria-hidden>
          <i style={{ left: `${((0.23 - logv) / 10.23) * 100}%` }} />
          <span>1 m</span><span>1 mm</span><span>1 μm</span><span>1 nm</span><span>0.1 nm</span>
        </div>
        <div className="branch">
          {(['heart', 'liver'] as const).map((b) => (
            <button key={b} className={branch === b ? 'on' : ''} onClick={() => setMicro({ microBranch: b })} data-testid={'micro-branch-' + b}>{b === 'heart' ? '經心臟' : '經肝'}</button>
          ))}
        </div>
      </div>
      <section className={"micro-card" + (more ? " open" : "")} data-testid="micro-card">
        <h3>{lv?.name.replace('器官：', '')}<small>{subtitle}</small></h3>
        <p>{lv?.explanation.split('。').slice(0, 2).join('。')}。</p>
        <button className="more-btn" aria-expanded={more} onClick={() => setMore(!more)} data-testid="micro-more">事實、出處與圖<ChevronDown size={16} /></button>
        {more && lv && (
          <div className="more-body">
            <ol className="facts" data-testid="micro-facts">{lv.facts.map((f, i) => (
              <li key={i}>{f}
                <span className="cites">{(microCites.facts[lv.id]?.[i] ?? []).map((id) => {
                  const src = anySource(id)
                  const ck = microCites.sources[id]?.checked
                  return src.url
                    ? <a key={id} href={src.url} target="_blank" rel="noreferrer" title={src.title + (ck === 'content' ? '（已核對內文）' : ck === 'link' ? '（僅核對連結）' : '')} className={'cite ' + (ck ?? '')}>{src.title.split(/[.,:]/)[0].slice(0, 28)}</a>
                    : <span key={id} className="cite calc" title={src.title}>{id === 'calc' ? '本站計算' : src.title.slice(0, 28)}</span>
                })}</span>
              </li>))}</ol>
            {(lv.id === 'dna' || lv.id === 'nucleosome' || lv.id === 'protein') && (
              <button className="ghost" onClick={() => useStore.getState().setAnim({ molOpen: lv.id === 'dna' ? '1BNA' : lv.id === 'nucleosome' ? '1AOI' : '4HHB' })} data-testid="micro-mol">
                查看真實分子結構（PDB {lv.id === 'dna' ? '1BNA' : lv.id === 'nucleosome' ? '1AOI' : '4HHB'}）
              </button>
            )}
            <div className="imgs">
              {lv.images.map((im) => (
                <figure key={im.src}>
                  <img src={BASE + im.src} alt={lv.name} loading="lazy" />
                  <figcaption><a href={im.page} target="_blank" rel="noreferrer">{im.attribution ?? im.author}</a></figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
        <p className="fine">3D 為示意；視覺比例壓縮，刻度為真實對數尺度。</p>
      </section>
      <div className="micro-ctrl">
        <button onClick={() => go(0)} aria-label="回到人體" data-testid="micro-reset"><RotateCcw size={15} /></button>
        <button onClick={() => go(target - 0.5)} aria-label="縮小" data-testid="micro-out"><Minus size={16} /></button>
        <input type="range" min={0} max={Z_MAX} step={0.01} value={target} onChange={(e) => go(Number(e.target.value))} aria-label="縮放" data-testid="micro-slider" />
        <button onClick={() => go(target + 0.5)} aria-label="放大" data-testid="micro-in"><Plus size={16} /></button>
        <button className="pri" onClick={() => setMicro({ microAuto: !auto, microZ: atEnd ? 0 : target })} data-testid="micro-auto">
          {auto ? <Pause size={15} /> : <Play size={15} />}<span>{auto ? '暫停' : '導覽'}</span>
        </button>
      </div>
    </>
  )
}
