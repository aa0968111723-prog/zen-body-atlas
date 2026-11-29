import { useState } from 'react'
import { ChevronDown, ExternalLink, X } from 'lucide-react'
import {
  CHAKRA_STATUS, MERIDIAN_COLOR, STATUS_LABEL, chakraById, content, meridianById, organById, srcList, ORGAN_GROUP_LABEL,
  type SourceRef,
} from '../data'
import { useStore } from '../store'
import { pick } from '../lib/select'
import { GROUP_COLOR } from '../three/Chakras'

export function first(s?: string | null) {
  if (!s) return ''
  const i = s.indexOf('。')
  return i > 0 && i < s.length - 1 ? s.slice(0, i + 1) : s
}
function Row({ k, v }: { k: string; v?: string | null }) {
  if (!v) return null
  return (
    <div className="kv"><span>{k}</span><p>{v}</p></div>
  )
}
function More({ children, label = '詳細與出處' }: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={'more' + (open ? ' open' : '')}>
      <button onClick={() => setOpen(!open)} data-testid="more-toggle">{label}<ChevronDown size={14} /></button>
      {open && <div className="more-body">{children}</div>}
    </div>
  )
}
function Sources({ list }: { list: SourceRef[] }) {
  if (!list.length) return null
  return (
    <ul className="srcs">
      {list.map((s, i) => (
        <li key={i}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}<ExternalLink size={11} /></a> : s.title}</li>
      ))}
    </ul>
  )
}

function OrganCard({ id }: { id: string }) {
  const o = organById.get(id)
  if (!o) return null
  const isSanjiao = id === 'sanjiao'
  return (
    <>
      <div className="card-head">
        <span className="badge">{ORGAN_GROUP_LABEL[o.group]}{o.tcm ? `・${o.tcm}` : ''}</span>
        <h2>{o.name}</h2>
        <small>{o.en}</small>
      </div>
      <Row k="位置" v={first(o.region)} />
      <Row k="功能" v={first(o.function)} />
      <Row k="中醫" v={first(o.tcmNote)} />
      {o.noMesh && <p className="note">{isSanjiao ? '中醫概念，以三區半透明帶示意。' : '模型未含此結構，僅以示意點標出。'}</p>}
      {o.meridians.length > 0 && (
        <div className="chips">
          {o.meridians.map((m) => (
            <button key={m} className="mchip" style={{ ['--c' as string]: MERIDIAN_COLOR[m] }} onClick={() => pick('meridian', m)}>
              {meridianById.get(m)?.name}
            </button>
          ))}
        </div>
      )}
      <div className="conf">把握度：{o.confidence}</div>
      <More>
        <Row k="定位" v={o.landmarks} />
        <Row k="側別" v={o.side} />
        {o.tcmNote && o.tcmNote !== first(o.tcmNote) && <Row k="中西差異" v={o.tcmNote} />}
        <Sources list={srcList(o.sources)} />
      </More>
    </>
  )
}

function MeridianCard({ id }: { id: string }) {
  const m = meridianById.get(id)
  if (!m) return null
  const mer = content.sources
  const src: SourceRef[] = [m.classicSource ? mer['mer-' + m.classicSource] : null, mer['mer-who2008']].filter(Boolean) as SourceRef[]
  return (
    <>
      <div className="card-head">
        <span className="badge" style={{ ['--c' as string]: MERIDIAN_COLOR[m.id] }}><i className="dot" />{m.group === 'twelve_regular' ? '十二正經' : '奇經八脈'}・{m.id}</span>
        <h2>{m.name}</h2>
        <small>{m.en}</small>
      </div>
      <div className="chips static">
        {m.yinYang && <span>{m.yinYang}</span>}
        {m.handFoot && <span>{m.handFoot}</span>}
        {m.pointCount ? <span>{m.pointCount} 穴</span> : null}
        {m.organ && <span>屬{m.organ}</span>}
      </div>
      <Row k="流向" v={first(m.flow)} />
      <Row k="起止" v={m.start && m.end ? `${m.start.name} ${m.start.code} → ${m.end.name} ${m.end.code}` : null} />
      {m.keyPoints && m.keyPoints.length > 0 && (
        <div className="kp">
          {m.keyPoints.map((k) => <span key={k.code} title={k.location}>{k.name}<em>{k.code}</em></span>)}
        </div>
      )}
      <p className="note">線條為示意走向，不作取穴依據。</p>
      <More>
        <Row k="循行" v={m.route} />
        {m.keyPoints?.map((k) => <Row key={k.code} k={`${k.name} ${k.code}`} v={k.location} />)}
        <Row k="經文" v={m.classic} />
        <Row k="把握" v={m.certainty} />
        {m.notes && <Row k="備註" v={m.notes} />}
        <Sources list={src} />
      </More>
    </>
  )
}

function ChakraCard({ id }: { id: string }) {
  const c = chakraById.get(id)
  if (!c) return null
  const st = CHAKRA_STATUS[id]
  return (
    <>
      <div className="card-head">
        <span className={'badge st ' + st} style={{ ['--c' as string]: GROUP_COLOR[c.group] }}><i className="dot" />{STATUS_LABEL[st]}・{c.group}</span>
        <h2>{c.name_zh}</h2>
        <small>妙天禪師・十脈輪</small>
      </div>
      <Row k="位置" v={c.front_or_back ?? '未確認，不在身上標點'} />
      {c.position_official && <Row k="出處說法" v={first(c.position_official)} />}
      {!c.position_official && c.known_without_coordinates && <Row k="已知" v={first(c.known_without_coordinates)} />}
      <div className="conf">把握度：{c.confidence}</div>
      {st === 'unconfirmed' && <p className="note warn">待確認：找不到禪師原文的精確定位，本站不補點。</p>}
      {st === 'partial' && <p className="note">虛線標記＝部分確認，請看爭議。</p>}
      <More>
        {c.position_official && c.position_official !== first(c.position_official) && <Row k="全文" v={c.position_official} />}
        {c.known_without_coordinates && <Row k="已知" v={c.known_without_coordinates} />}
        {c.disagreements && c.disagreements.length > 0 && (
          <div className="kv"><span>爭議</span><ul>{c.disagreements.map((d, i) => <li key={i}>{d}</li>)}</ul></div>
        )}
        {c.secondary_unconfirmed && c.secondary_unconfirmed.length > 0 && (
          <div className="kv"><span>次級說法</span><ul>{c.secondary_unconfirmed.map((d, i) => <li key={i}>{d}</li>)}</ul></div>
        )}
        {c.quotes && c.quotes.length > 0 && (
          <div className="kv"><span>引文</span>
            <ul className="quotes">{c.quotes.map((q, i) => (
              <li key={i}><a href={q.url} target="_blank" rel="noreferrer">「{q.text}」<ExternalLink size={11} /></a>{q.limit_note && <small>{q.limit_note}</small>}</li>
            ))}</ul>
          </div>
        )}
        {c.do_not && <Row k="注意" v={c.do_not} />}
        <Row k="原則" v="不以瑜伽七脈輪位置補點。" />
        <Sources list={srcList(c.sources)} />
      </More>
    </>
  )
}

export function InfoCard() {
  const sel = useStore((s) => s.selection)
  const mode = useStore((s) => s.mode)
  const select = useStore((s) => s.select)
  if (!sel || mode !== 'atlas') return null
  return (
    <section className="card glass" data-testid="info-card" key={sel.kind + sel.id}>
      <button className="close icon-btn" aria-label="關閉" onClick={() => select(null)} data-testid="card-close"><X size={16} /></button>
      <div className="card-scroll">
        {sel.kind === 'organ' && <OrganCard id={sel.id} />}
        {sel.kind === 'meridian' && <MeridianCard id={sel.id} />}
        {sel.kind === 'chakra' && <ChakraCard id={sel.id} />}
      </div>
    </section>
  )
}
