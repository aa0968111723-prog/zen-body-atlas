import { useEffect, useMemo } from 'react'
import { X } from 'lucide-react'
import { CHAKRA_STATUS, cards, guides, microCites } from '../data'
import { loadAcu, useAcu } from '../data/body'
import { useStore } from '../store'

export const POINT_STATUS: Record<string, string> = {
  measured: '實測骨性標誌', derived: '比例推導', transfer: '跨體轉移', approx: '近似',
}
const ST_ORDER = ['measured', 'derived', 'transfer', 'approx']

function Bar({ parts, total }: { parts: [string, number, string][]; total: number }) {
  return (
    <div className="sbar" role="img" aria-label={parts.map(([l, n]) => `${l} ${n}`).join('，')}>
      {parts.map(([l, n, c]) => n > 0 && <i key={l} style={{ flex: n / total, background: c }} title={`${l} ${n}`} />)}
    </div>
  )
}
const C = { measured: '#0f766e', derived: '#0891b2', transfer: '#b45309', approx: '#94a3b8' } as Record<string, string>

export function AccuracyPanel() {
  const open = useStore((s) => s.accuracyOpen)
  const setOpen = useStore((s) => s.setAccuracy)
  const acu = useAcu((s) => s.data)
  useEffect(() => { if (open) loadAcu() }, [open])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, setOpen])
  const stats = useMemo(() => {
    const pt = { m: {} as Record<string, number>, f: {} as Record<string, number> }
    for (const p of acu?.points ?? []) { pt.m[p.st_m] = (pt.m[p.st_m] ?? 0) + 1; pt.f[p.st_f] = (pt.f[p.st_f] ?? 0) + 1 }
    const cl = Object.values(cards.cards)
    const naer = cl.filter((c) => c.naer.length > 0).length
    const agree = cl.filter((c) => c.naerAgree).length
    const ms = Object.values(microCites.sources)
    const facts = Object.values(microCites.facts).flat().length
    const ck = { confirmed: 0, partial: 0, unconfirmed: 0 } as Record<string, number>
    Object.values(CHAKRA_STATUS).forEach((s) => { ck[s]++ })
    let gl = 0, gap = 0
    for (const g of Object.values(guides.guides)) for (const l of [...g.find, ...g.focus, ...g.method]) { gl++; if (l.lv === '待確認') gap++ }
    return { pt, n: acu?.points.length ?? 0, cards: cl.length, naer, agree, msC: ms.filter((s) => s.checked === 'content').length, msL: ms.filter((s) => s.checked === 'link').length, facts, ck, gl, gap }
  }, [acu])
  if (!open) return null
  return (
    <div className="about-wrap" role="dialog" aria-modal="true" aria-label="準確度說明" onClick={() => setOpen(false)}>
      <article className="about" onClick={(e) => e.stopPropagation()} data-testid="accuracy">
        <button className="close icon-btn" onClick={() => setOpen(false)} aria-label="關閉" data-testid="accuracy-close"><X size={18} /></button>
        <h2>準確度說明</h2>
        <p className="lead">本站力求以公開、可查的來源逐項標示準確程度。它是<b>學習用</b>的參考，<b>不是醫療器材，也未經任何醫療認證</b>；取穴、診斷與治療請找合格醫師。</p>

        <h3>人體模型</h3>
        <ul className="tight">
          <li><b>男：</b>BodyParts3D 4.0（TARO，成人男性），器官維持原始相對位置，只做單位與軸向轉換。</li>
          <li><b>女：</b>HuBMAP Human Reference Atlas VH_F（Visible Human Female），各器官原本即在同一座標系，只做一次整體剛體平移，不手動移動任何器官。</li>
          <li>兩具都是單一個體，器官位置會因體型、姿勢、呼吸、充盈而改變；女性模型此版無胃、食道、腎上腺、腦下垂體網格與上肢／顱骨。</li>
        </ul>

        <h3>361 經穴（WHO 2008 標準位置，以「寸」換算到本模型）</h3>
        {(['m', 'f'] as const).map((s) => (
          <div key={s} className="acc-row">
            <b>{s === 'm' ? '男' : '女'}</b>
            <Bar total={stats.n || 1} parts={ST_ORDER.map((k) => [POINT_STATUS[k], stats.pt[s][k] ?? 0, C[k]])} />
            <small>{ST_ORDER.filter((k) => stats.pt[s][k]).map((k) => `${POINT_STATUS[k]} ${stats.pt[s][k]}`).join('・')}</small>
          </div>
        ))}
        <p className="fine">實測：直接量本模型的骨性標誌（椎骨棘突、髂骨、脛骨等），估計誤差 ±5–10 mm；比例推導：由實測標誌依骨度分寸推算；跨體轉移：女性模型無上肢骨，背部與上肢寸度由男性比例轉移（±20 mm）；近似：臉、手、足等小區域以皮膚形狀估算。每穴卡片都列出狀態與估計誤差。WHO 2008 只引用、不轉載原文，位置文字為本站撰寫。</p>
        <p className="fine" data-testid="acc-wikidata">代碼核對：361 個代碼皆唯一；與 Wikidata「腧穴」項目（CC0，2026-11-29 快照，219 項）比對，202 個有對應項目（104 個由標籤中的代碼直接對上、98 個只能以唯一中文名對上），中文名不一致 0 個；其餘 159 個 Wikidata 尚無項目，以 WHO 2008 代碼表為準。</p>

        <h3>器官卡（{stats.cards} 張）</h3>
        <ul className="tight">
          <li>拉丁／英文名依 Terminologia Anatomica 2（TA2）。</li>
          <li>中文名比對國家教育研究院「樂詞網」開放資料：{stats.naer} 張有詞條，{stats.agree} 張與本站顯示名一致；其餘標「未收錄相同詞條，採通行譯名」。</li>
          <li>椎骨高度：教科書範圍（Gray's 42e、Moore 8e、OpenStax）與本模型實測高度並列。</li>
        </ul>

        <h3>十脈輪</h3>
        <ul className="tight">
          <li>已確認 {stats.ck.confirmed}・部分確認 {stats.ck.partial}・待確認 {stats.ck.unconfirmed}（吉祥、二空不標點）。</li>
          <li>錨點對應本模型實際網格：智慧＝松果體，禪心＝第三腦室，法眼＝下視丘（腦下垂體為候選），明心＝心臟，如意＝兩腎，名色＝臍內深度候選，無始＝會陰，無明＝薦骨至 L3 一段（區段，不是一點）。</li>
          <li>說明共 {stats.gl} 行，逐行標出處層級；{stats.gap} 行為「待確認」（找不到公開原文）。</li>
        </ul>

        <h3>我的視角（第一人稱）</h3>
        <ul className="tight" data-testid="acc-self">
          <li>視點＝本模型兩眼中點（鼻根下 1 cm、臉部皮膚後 1.2 cm）：模型沒有眼球網格，屬<b>近似</b>；往下看時視點會微微前傾以模擬低頭。</li>
          <li>左右：攝影機朝身體前方、頭頂朝上，畫面左＝受試者的左側（+X），自動測試逐次驗證，不做鏡像。</li>
          <li>觸摸標誌（胸骨上窩、劍突、肚臍、恥骨聯合、髂嵴、會陰、眉心）取自本模型實測骨性／皮膚標誌；女性模型無肋骨網格，「肋弓最低點」由男性比例轉移。</li>
          <li>距離以 WHO 骨度分寸換算（胸 9 寸、上腹 8 寸、下腹 5 寸、兩乳頭間 8 寸、背 3 寸），1 指≈¾ 寸（四指併攏＝3 寸）；深度為本模型皮膚到器官中心或脈輪錨點的直線距離。器官的「認識練習」是本站建議，脈輪的專注方法只引用出處。</li>
        </ul>

        <h3>微觀數值</h3>
        <ul className="tight">
          <li>{stats.facts} 項數值，每項附出處：{stats.msC} 個來源已核對內文，{stats.msL} 個來源只核對連結（如 NCBI Bookshelf 擋自動讀取）。</li>
        </ul>
        <p className="fine">完整審核表見 GitHub 專案 <a href="https://github.com/aa0968111723-prog/zen-body-atlas/blob/main/docs/ACCURACY_AUDIT.md" target="_blank" rel="noreferrer">docs/ACCURACY_AUDIT.md</a> 與 <a href="https://github.com/aa0968111723-prog/zen-body-atlas/blob/main/docs/CALIBRATION.md" target="_blank" rel="noreferrer">docs/CALIBRATION.md</a>。</p>
        <p className="card-foot">學習用，非醫療建議。</p>
      </article>
    </div>
  )
}
