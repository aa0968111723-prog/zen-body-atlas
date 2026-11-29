import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react'
import {
  CHAKRA_STATUS, MERIDIAN_COLOR, STATUS_LABEL, anySource, cards, chakraById, chakraShort, content, guides, meridianById, organById, srcList,
  ORGAN_GROUP_LABEL, type GuideLine, type SourceRef,
} from '../data'
import { loadAcu, useAcu, useGeo } from '../data/body'
import { useStore, type ChakraTab } from '../store'
import { pick } from '../lib/select'
import { GROUP_COLOR } from '../three/Chakras'
import { medSequence } from '../lib/meditation'
import { SJ_COLOR } from '../three/Sanjiao'

export function first(s?: string | null) {
  if (!s) return ''
  const i = s.indexOf('。')
  return i > 0 && i < s.length - 1 ? s.slice(0, i + 1) : s
}
function Row({ k, v }: { k: string; v?: ReactNode }) {
  if (!v) return null
  return <div className="kv"><span>{k}</span><div>{v}</div></div>
}
function More({ children, label = '出處與細節', n }: { children: ReactNode; label?: string; n?: number }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={'more' + (open ? ' open' : '')}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} data-testid="more-toggle">{label}{n ? `（${n}）` : ''}<ChevronDown size={16} /></button>
      {open && <div className="more-body">{children}</div>}
    </div>
  )
}
export function Sources({ list }: { list: SourceRef[] }) {
  if (!list.length) return null
  return (
    <ol className="srcs" data-testid="sources">
      {list.map((s, i) => <li key={i}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}<ExternalLink size={11} /></a> : s.title}</li>)}
    </ol>
  )
}
const uniq = (ids: string[]) => [...new Set(ids)]
function Foot() {
  return <p className="card-foot" data-testid="card-foot">僅供冥想與教育參考，非醫療建議；身體不適請諮詢醫師。</p>
}
function Head({ badge, title, sub, color, onPrev, onNext, counter }: { badge: ReactNode; title: string; sub?: string; color?: string; onPrev?: (() => void) | null; onNext?: (() => void) | null; counter?: string }) {
  const select = useStore((s) => s.select)
  const h = useRef<HTMLHeadingElement>(null)
  useEffect(() => { h.current?.focus({ preventScroll: true }) }, [title])
  return (
    <header className="card-head" style={color ? { ['--c' as string]: color } : undefined}>
      <div className="card-row">
        {onPrev !== undefined && <button className="icon-btn" aria-label="上一輪" disabled={!onPrev} onClick={onPrev ?? undefined} data-testid="card-prev"><ChevronLeft size={18} /></button>}
        <div className="card-title">
          <span className="badge"><i className="dot" />{badge}</span>
          <h2 ref={h} tabIndex={-1}>{title}</h2>
          {sub && <small>{sub}</small>}
        </div>
        {onNext !== undefined && <button className="icon-btn" aria-label="下一輪" disabled={!onNext} onClick={onNext ?? undefined} data-testid="card-next"><ChevronRight size={18} /></button>}
        <button className="icon-btn" aria-label="關閉" onClick={() => select(null)} data-testid="card-close"><X size={18} /></button>
      </div>
      {counter && <p className="counter" aria-live="polite">{counter}</p>}
    </header>
  )
}

/* ------------------------------------------------------------------ anatomy */
function Levels({ name }: { name: string }) {
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const lv = g?.organLevels[name]
  if (!lv) return null
  return <Row k="本模型椎級" v={<>{lv.top === lv.bottom ? lv.top : `${lv.top}–${lv.bottom}`}<small className="mut">（網格上下緣對最近椎體中心；中心約 {lv.centre}）</small></>} />
}
function Terms({ name }: { name: string }) {
  const sex = useStore((s) => s.sex)
  const c = cards.cards[name]
  if (!c) return null
  const en = (sex === 'f' && c.enF) || c.en
  return (
    <div className="terms" data-testid="terms">
      <div><span>TA2</span><i lang="la">{c.la}</i></div>
      <div><span>English</span>{en}</div>
      <div><span>樂詞網</span>{c.naer.length ? c.naer.slice(0, 2).map((h) => `${h.zh}（${h.field}）`).join('、') : <em className="warn">未收錄相同詞條，採通行譯名</em>}</div>
    </div>
  )
}
function PartCard({ id }: { id: string }) {
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const c = cards.cards[id]
  if (!c) return <Head badge="結構" title={id} />
  const vert = id.startsWith('vert_') || id.startsWith('disc_') || id === 'sacrum' || id === 'coccyx'
  const lvl = id.startsWith('vert_') ? id.slice(5) : null
  const spinous = lvl && g?.spine.levels[lvl]?.skin
  const src = uniq([...c.src, sex === 'm' ? 'bp3d' : 'hra']).map(anySource)
  const layerLabel: Record<string, string> = { spine: '脊椎', neuro: '神經', vessels: '血管與氣道', repro: '生殖', skeleton: '骨骼', core: '器官' }
  return (
    <>
      <Head badge={layerLabel[c.layer] ?? '結構'} title={(sex === 'f' && c.zhF) || c.zh} sub={(sex === 'f' && c.enF) || c.en} color="#0f766e" />
      <Terms name={id} />
      <Row k="位置" v={c.loc} />
      {c.landmark && <Row k="體表／椎級標誌" v={c.landmark} />}
      {c.nerve && <Row k="脊神經" v={c.nerve} />}
      {c.variant && <p className="note warn">{c.variant}</p>}
      {sex === 'm' && c.noteM && <p className="note warn" data-testid="transfer-note">{c.noteM}</p>}
      {vert && spinous && <Row k="本模型" v={`棘突皮膚點 y=${spinous[1].toFixed(3)} m（${sex === 'm' ? '男' : '女'}）`} />}
      {!vert && <Levels name={id} />}
      {id === 'spinal_cord' && sex === 'm' && <p className="note">BodyParts3D 只有上頸段脊髓網格；黃色細管為依椎管中心推導、止於 L1/L2 的示意（Gray's 42e）。</p>}
      <More n={src.length}><Sources list={src} /></More>
      <Foot />
    </>
  )
}
function OrganCard({ id }: { id: string }) {
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const o = organById.get(id)
  if (!o) return null
  const c = o.mesh ? cards.cards[o.mesh] : null
  const missing = o.mesh && g && !g.parts[o.mesh]
  const src = uniq([...(o.sources ?? []), ...(c?.src ?? []), sex === 'm' ? 'bp3d' : 'hra'])
  return (
    <>
      <Head badge={`${ORGAN_GROUP_LABEL[o.group]}${o.tcm ? '・' + o.tcm : ''}`} title={c?.zh ?? o.name} sub={o.en} color="#0f766e" />
      {o.mesh && <Terms name={o.mesh} />}
      {missing && <p className="note warn">此{sex === 'f' ? '女性（HRA VH_F）' : '男性'}模型沒有這個器官的網格，以下文字仍適用。</p>}
      <Row k="位置" v={c?.loc ?? first(o.region)} />
      {o.mesh && <Levels name={o.mesh} />}
      <Row k="功能" v={first(o.function)} />
      <Row k="中醫" v={first(o.tcmNote)} />
      {o.noMesh && <p className="note">模型未含此結構。</p>}
      {o.meridians.length > 0 && (
        <div className="chips">
          {o.meridians.map((m) => <button key={m} className="mchip" style={{ ['--c' as string]: MERIDIAN_COLOR[m] }} onClick={() => pick('meridian', m)}><i />{meridianById.get(m)?.name}</button>)}
        </div>
      )}
      <More n={src.length}>
        <Row k="體表定位" v={o.landmarks} />
        <Row k="側別" v={o.side} />
        {o.tcmNote && o.tcmNote !== first(o.tcmNote) && <Row k="中西差異" v={o.tcmNote} />}
        <Sources list={[...srcList(o.sources), ...uniq([...(c?.src ?? []), sex === 'm' ? 'bp3d' : 'hra']).map(anySource)]} />
      </More>
      <Foot />
    </>
  )
}

/* ------------------------------------------------------------------ meridians & points */
function MeridianCard({ id }: { id: string }) {
  const m = meridianById.get(id)
  const acu = useAcu((s) => s.data)
  useEffect(() => { loadAcu() }, [])
  if (!m) return null
  const pts = acu?.points.filter((p) => p.mer === id) ?? []
  const src: SourceRef[] = [m.classicSource ? content.sources['mer-' + m.classicSource] : null, content.sources['mer-who2008']].filter(Boolean) as SourceRef[]
  return (
    <>
      <Head badge={`${m.group === 'twelve_regular' ? '十二正經' : '奇經八脈'}・${m.id}`} title={m.name} sub={m.en} color={MERIDIAN_COLOR[m.id]} />
      <div className="chips static">
        {m.yinYang && <span>{m.yinYang}</span>}{m.handFoot && <span>{m.handFoot}</span>}{m.organ && <span>屬{m.organ}</span>}
        {pts.length > 0 && <span data-testid="mer-count">{pts.length} 穴（WHO 2008）</span>}
      </div>
      <Row k="流向" v={first(m.flow)} />
      <Row k="起止" v={m.start && m.end ? `${m.start.name} ${m.start.code} → ${m.end.name} ${m.end.code}` : null} />
      {pts.length > 0 && (
        <div className="kp" data-testid="mer-points">
          {pts.map((p) => <button key={p.code} onClick={() => pick('point', p.code)} title={p.loc}>{p.zh}<em>{p.code}</em></button>)}
        </div>
      )}
      {pts.length === 0 && <p className="note">奇經八脈沒有自身編號穴；線條經過其交會穴（李時珍《奇經八脈考》，Deadman 2007 整理）。</p>}
      <p className="note">線條在本模型皮膚上依穴位連線（測地線），經穴以骨度分寸量測；不作臨床取穴依據。</p>
      <More n={src.length}>
        <Row k="循行" v={m.route} />
        <Row k="經文" v={m.classic} />
        <Row k="把握" v={m.certainty} />
        <Sources list={src} />
      </More>
      <Foot />
    </>
  )
}
const ST_LABEL: Record<string, string> = { measured: '骨性標誌量測', derived: '比例推導', transfer: '自男性比例轉移', approx: '比例估計' }
function PointCard({ id, side }: { id: string; side?: string }) {
  const acu = useAcu((s) => s.data)
  const sex = useStore((s) => s.sex)
  useEffect(() => { loadAcu() }, [])
  const p = acu?.points.find((x) => x.code === id)
  if (!p || !acu) return <Head badge="經穴" title={id} />
  const st = sex === 'm' ? p.st_m : p.st_f
  const err = sex === 'm' ? p.err_m : p.err_f
  const mer = acu.meridians[p.mer]
  const seq = acu.points.filter((x) => x.mer === p.mer)
  const i = seq.findIndex((x) => x.code === id)
  return (
    <>
      <Head badge={`經穴・${mer?.zh ?? p.mer}`} title={`${p.zh}　${p.code}`} sub={side === 'L' ? '左側' : side === 'R' ? '右側' : '正中線'} color={MERIDIAN_COLOR[p.mer]}
        onPrev={i > 0 ? () => pick('point', seq[i - 1].code, side as 'L') : null} onNext={i < seq.length - 1 ? () => pick('point', seq[i + 1].code, side as 'L') : null} counter={`${i + 1} / ${seq.length}`} />
      <Row k="定位" v={p.loc} />
      <Row k="本模型" v={<><b className={'st-' + st}>{ST_LABEL[st]}</b>・估計誤差 ±{err} mm</>} />
      <p className="note">定位文字依 WHO 2008 定義以中文改寫；三維位置以本模型的骨度分寸計算（見「準確度說明」）。不作臨床取穴依據。</p>
      <div className="chips"><button className="mchip" style={{ ['--c' as string]: MERIDIAN_COLOR[p.mer] }} onClick={() => pick('meridian', p.mer)}><i />{mer?.zh}</button></div>
      <More n={1}><Sources list={[{ title: p.cite, url: content.sources['mer-who2008']?.url }]} /></More>
      <Foot />
    </>
  )
}

/* ------------------------------------------------------------------ chakras */
const LV_CLASS: Record<string, string> = { 禪師開示: 'lv-a', 英論文: 'lv-b', 基金會整理: 'lv-c', 弟子轉述: 'lv-d', 本站對照: 'lv-e', 待確認: 'lv-gap' }
export function GuideList({ lines }: { lines: GuideLine[] }) {
  return (
    <ul className="guide">
      {lines.map((l, i) => {
        const s = l.s ? anySource(l.s) : null
        return (
          <li key={i} className={LV_CLASS[l.lv]}>
            <p>{l.lv === '待確認' && <b className="gap">待確認</b>}{l.t}</p>
            {s && <small><span className="lv">{l.lv}</span>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}<ExternalLink size={10} /></a> : s.title}</small>}
          </li>
        )
      })}
    </ul>
  )
}
const TABS: { id: ChakraTab; label: string }[] = [{ id: 'find', label: '怎麼找' }, { id: 'focus', label: '專注位置' }, { id: 'method', label: '方法' }]
export function ChakraGuide({ id, compact = false }: { id: string; compact?: boolean }) {
  const tab = useStore((s) => s.chakraTab)
  const setTab = useStore((s) => s.setChakraTab)
  const g = guides.guides[id]
  const touch = useRef<number | null>(null)
  if (!g) return null
  const idx = TABS.findIndex((t) => t.id === tab)
  return (
    <div className="guide-wrap" onTouchStart={(e) => { touch.current = e.touches[0].clientX }} onTouchEnd={(e) => {
      if (touch.current === null) return
      const dx = e.changedTouches[0].clientX - touch.current
      touch.current = null
      if (Math.abs(dx) > 60) setTab(TABS[Math.max(0, Math.min(2, idx + (dx < 0 ? 1 : -1)))].id)
    }}>
      <div role="tablist" className="tabs" aria-label="脈輪說明">
        {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} data-testid={'ck-tab-' + t.id}>{t.label}</button>)}
      </div>
      <div role="tabpanel" data-testid={'ck-panel-' + tab}>
        <GuideList lines={g[tab]} />
        {tab === 'method' && !compact && (<><h4 className="sub">通用要領（各輪共用）</h4><GuideList lines={guides.common} /></>)}
      </div>
    </div>
  )
}
function ChakraCard({ id }: { id: string }) {
  const c = chakraById.get(id)
  const order = useStore((s) => s.medOrder)
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  if (!c) return null
  const st = CHAKRA_STATUS[id]
  const seq = medSequence(order)
  const i = seq.indexOf(id)
  const a = g?.chakras[id]
  const src = srcList(c.sources)
  return (
    <>
      <Head badge={`${STATUS_LABEL[st]}・${c.group}`} title={c.name_zh} sub="妙天禪師・印心禪法十脈輪" color={GROUP_COLOR[c.group]}
        onPrev={i > 0 ? () => pick('chakra', seq[i - 1]) : null} onNext={i < seq.length - 1 ? () => pick('chakra', seq[i + 1]) : null}
        counter={`第 ${i + 1} / ${seq.length} 輪（${order === 'practice' ? '修持次序' : '由下而上'}）`} />
      {st === 'unconfirmed' && <p className="note warn" data-testid="ck-unconfirmed">待確認・本站不標點</p>}
      <ChakraGuide id={id} />
      <div className="conf">把握度：{c.confidence}</div>
      {a?.anchor && <p className="note">本模型錨點：{a.anchor === 'perineum skin' ? '會陰皮膚點' : a.anchor}（{sex === 'm' ? 'BodyParts3D 男' : 'HRA VH_F 女'}網格中心）{a.alt ? `；並列：${a.alt.label}` : ''}</p>}
      {id === 'mingse' && a?.depthCandidates && <p className="note">深度候選：{a.depthCandidates.map((d) => `${d.label}（${d.note}）`).join('；')}。白點＝兩種說法，不合併。</p>}
      <More n={src.length + (c.quotes?.length ?? 0)} label="出處與爭議">
        {c.disagreements && c.disagreements.length > 0 && <Row k="爭議" v={<ul>{c.disagreements.map((d, k) => <li key={k}>{d}</li>)}</ul>} />}
        {c.quotes && c.quotes.length > 0 && <Row k="引文" v={<ul className="quotes">{c.quotes.map((q, k) => <li key={k}><a href={q.url} target="_blank" rel="noreferrer">「{q.text}」<ExternalLink size={11} /></a>{q.limit_note && <small>{q.limit_note}</small>}</li>)}</ul>} />}
        {c.do_not && <Row k="注意" v={c.do_not} />}
        <Row k="原則" v="不以瑜伽七脈輪或其他體系的位置補點。" />
        <Sources list={src} />
      </More>
      <Foot />
    </>
  )
}

/* ------------------------------------------------------------------ 三焦 */
function SanjiaoCard({ id }: { id: string }) {
  const sex = useStore((s) => s.sex)
  const g = useGeo(sex)
  const o = organById.get('sanjiao')
  const z = g?.sanjiao.zones.find((x) => x.id === id)
  if (!z || !g) return null
  const b = g.sanjiao.boundaries
  const zones = g.sanjiao.zones
  const i = zones.findIndex((x) => x.id === id)
  return (
    <>
      <Head badge="三焦分區" title={z.label} sub={o?.en ?? 'Sanjiao (Triple Energizer)'} color={SJ_COLOR[id]}
        onPrev={i > 0 ? () => pick('sanjiao', zones[i - 1].id) : null} onNext={i < zones.length - 1 ? () => pick('sanjiao', zones[i + 1].id) : null} />
      <Row k="界線" v={id === 'upper' ? `頸靜脈切跡至橫膈穹頂（${b.diaphragm.how}）` : id === 'middle' ? '橫膈穹頂至肚臍平面' : '肚臍平面至會陰'} />
      <Row k="本模型器官" v={<span className="chips static">{z.organs.map((n) => <span key={n}>{cards.cards[n]?.zh ?? n}</span>)}</span>} />
      <p className="note">三焦是中醫功能概念，不是單一解剖器官；分區以本模型的橫膈與肚臍實際高度劃分（通行教材「膈上為上焦、膈下臍上為中焦、臍下為下焦」）。</p>
      {o && <More n={o.sources.length}><Row k="說明" v={o.tcmNote} /><Sources list={srcList(o.sources)} /></More>}
      <Foot />
    </>
  )
}

export function DetailCard() {
  const sel = useStore((s) => s.selection)
  if (!sel) return null
  return (
    <section className="detail" data-testid="info-card" key={sel.kind + sel.id}>
      {sel.kind === 'organ' && <OrganCard id={sel.id} />}
      {sel.kind === 'part' && <PartCard id={sel.id} />}
      {sel.kind === 'meridian' && <MeridianCard id={sel.id} />}
      {sel.kind === 'point' && <PointCard id={sel.id} side={sel.side} />}
      {sel.kind === 'chakra' && <ChakraCard id={sel.id} />}
      {sel.kind === 'sanjiao' && <SanjiaoCard id={sel.id} />}
    </section>
  )
}
export { chakraShort }
