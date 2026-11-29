import { ExternalLink, X } from 'lucide-react'
import { content } from '../data'
import { useStore } from '../store'

export const BP3D_LINE = 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International'
const LIBS: [string, string, string][] = [
  ['three.js', 'MIT', 'https://github.com/mrdoob/three.js'],
  ['React', 'MIT', 'https://github.com/facebook/react'],
  ['@react-three/fiber', 'MIT', 'https://github.com/pmndrs/react-three-fiber'],
  ['@react-three/drei', 'MIT', 'https://github.com/pmndrs/drei'],
  ['camera-controls', 'MIT', 'https://github.com/yomotsu/camera-controls'],
  ['meshoptimizer（MeshoptDecoder）', 'MIT', 'https://github.com/zeux/meshoptimizer'],
  ['zustand', 'MIT', 'https://github.com/pmndrs/zustand'],
  ['Fuse.js', 'Apache-2.0', 'https://github.com/krisk/Fuse'],
  ['lucide-react', 'ISC', 'https://github.com/lucide-icons/lucide'],
  ['Vite', 'MIT', 'https://github.com/vitejs/vite'],
  ['Playwright（測試）', 'Apache-2.0', 'https://github.com/microsoft/playwright'],
  ['glTF-Transform（建模管線）', 'MIT', 'https://github.com/donmccurdy/glTF-Transform'],
  ['trimesh（座標校準）', 'MIT', 'https://github.com/mikedh/trimesh'],
  ['odfpy（讀取樂詞網 ODS）', 'Apache-2.0 / GPL-2.0+ / LGPL-2.1+', 'https://github.com/eea/odfpy'],
]
export function About() {
  const open = useStore((s) => s.aboutOpen)
  const setAbout = useStore((s) => s.setAbout)
  if (!open) return null
  const srcs = Object.entries(content.sources)
  return (
    <div className="about-wrap" role="dialog" aria-modal="true" aria-label="關於與授權" onClick={() => setAbout(false)}>
      <article className="about " onClick={(e) => e.stopPropagation()} data-testid="about">
        <button className="close icon-btn" onClick={() => setAbout(false)} aria-label="關閉" data-testid="about-close"><X size={16} /></button>
        <h2>關於・授權</h2>
        <p className="lead">學習用，非醫療建議。器官位置因人而異；經絡為傳統醫學示意；十脈輪只依妙天禪師系統公開文獻，未確認者不補點。</p>

        <h3>限制</h3>
        <ul className="tight">
          <li>男、女模型各為單一成人個體；位置會因人、姿勢與呼吸改變。準確度分級見「準確度」面板。</li>
          <li>女性模型（HRA VH_F）此版沒有胃、食道、腎上腺、腦下垂體網格，骨骼只有下肢、髂骨與胸骨；本站不補畫。</li>
          <li>男性模型（BodyParts3D）沒有尾骨與 T12/L1 椎間盤網格；下段脊髓為依教科書規則推導的細管。</li>
          <li>經絡是傳統醫學概念，沒有對應的解剖構造；穴位依 WHO 2008 文字以「寸」換算，不能代替面授取穴。</li>
          <li>微觀 3D 為程式產生的示意，非實測結構。</li>
          <li>十脈輪：吉祥、二空為「待確認」，不在身上標點；如意、法眼為部分確認（虛線）。</li>
        </ul>

        <h3>3D 模型</h3>
        <p className="attr" data-testid="bp3d-line">{BP3D_LINE}</p>
        <p className="fine">男：BodyParts3D 4.0（DBCLS），Mitsuhashi N. et al. (2009) Nucleic Acids Res. doi:10.1093/nar/gkn613。依官方授權頁標示 CC BY 4.0。
          <b>改動：</b>擷取皮膚、器官、脊椎、骨骼、神經、血管等網格，毫米轉公尺、Z 軸向上轉 Y 軸向上，減面並以 Meshopt 壓縮；不移動器官。
          <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noreferrer"> 授權頁<ExternalLink size={11} /></a>
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer"> CC BY 4.0<ExternalLink size={11} /></a></p>
        <p className="attr" data-testid="hra-line">Human Reference Atlas 3D Reference Object Library (VH_F, Visible Human Female), HuBMAP, licensed under CC BY 4.0</p>
        <p className="fine">女：HuBMAP HRA 3D 參考器官庫（VH_F united v1.10）。Börner K. et al. (2021) Nat Cell Biol 23:1117–1128, doi:10.1038/s41556-021-00788-6。
          <b>改動：</b>擷取器官、脊椎（含 L6 變異）、脊髓分節、神經、血管、生殖器官，整體只做一次剛體平移讓腳底落地，減面並以 Meshopt 壓縮。
          <a href="https://humanatlas.io/3d-reference-library" target="_blank" rel="noreferrer"> HRA 3D 庫<ExternalLink size={11} /></a>
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer"> CC BY 4.0<ExternalLink size={11} /></a></p>
        <p className="fine">細胞、DNA、端粒、核小體等微觀模型為本專案程式產生（CC0）。</p>

        <h3>術語與穴位</h3>
        <ul className="tight">
          <li>中文解剖名：國家教育研究院「樂詞網」開放資料（人體解剖學、醫學名詞 ODS 下載檔）<a href="https://terms.naer.edu.tw/download/" target="_blank" rel="noreferrer"> 下載頁<ExternalLink size={11} /></a>。</li>
          <li>拉丁／英文名：Terminologia Anatomica 2<a href="https://ta2viewer.openanatomy.org/" target="_blank" rel="noreferrer"> TA2 viewer<ExternalLink size={11} /></a>。</li>
          <li>穴位：WHO Standard Acupuncture Point Locations in the Western Pacific Region (2008) 僅引用代碼與章節，位置文字為本站自寫，未轉載原書圖文。</li>
          <li>教科書：OpenStax Anatomy and Physiology 2e（CC BY 4.0，僅引用連結）；Gray's Anatomy 42e、Moore Clinically Oriented Anatomy 8e（僅引用）。</li>
        </ul>

        <h3>圖片授權</h3>
        <div className="tbl">
          <table>
            <thead><tr><th>檔案</th><th>授權</th><th>作者／署名・改動</th></tr></thead>
            <tbody>
              {content.creditsAssets.map((a) => (
                <tr key={a.file} className={a.shipped ? '' : 'ref'}>
                  <td>{a.page ? <a href={a.page} target="_blank" rel="noreferrer">{a.file}</a> : a.file}</td>
                  <td>{a.licenseUrl ? <a href={a.licenseUrl} target="_blank" rel="noreferrer">{a.license}</a> : a.license}</td>
                  <td>{a.author}{a.source && <> <a href={a.source} target="_blank" rel="noreferrer">來源</a></>}{a.modified && <small className="mod">改動：{a.modified}</small>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="fine">淡色列為研究參考、未隨站發布。CC BY-SA 圖檔（如 Chromosome.svg、Nucleosome_structure-2.png、Telomere.png、Water_molecule_dimensions.svg）依原授權 CC BY-SA 3.0 提供，再利用須署名並以相同授權分享。David O. Morgan 圖須署名。</p>

        <h3>資料來源</h3>
        <ul className="srcs cols">
          {srcs.map(([k, s]) => (
            <li key={k}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}</li>
          ))}
        </ul>

        <h3>開源函式庫</h3>
        <ul className="srcs cols">
          {LIBS.map(([n, l, u]) => <li key={n}><a href={u} target="_blank" rel="noreferrer">{n}</a> <small>{l}</small></li>)}
        </ul>
        <p className="fine">網站程式碼：<a href="https://github.com/aa0968111723-prog/zen-body-atlas" target="_blank" rel="noreferrer">github.com/aa0968111723-prog/zen-body-atlas</a></p>
      </article>
    </div>
  )
}
