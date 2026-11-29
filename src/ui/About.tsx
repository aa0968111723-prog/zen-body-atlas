import { ExternalLink, X } from 'lucide-react'
import { content } from '../data'
import { useStore } from '../store'

export const BP3D_LINE = 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International'
const LIBS: [string, string, string][] = [
  ['three.js', 'MIT', 'https://github.com/mrdoob/three.js'],
  ['React', 'MIT', 'https://github.com/facebook/react'],
  ['@react-three/fiber', 'MIT', 'https://github.com/pmndrs/react-three-fiber'],
  ['@react-three/drei', 'MIT', 'https://github.com/pmndrs/drei'],
  ['@react-three/postprocessing / postprocessing', 'MIT / Zlib', 'https://github.com/pmndrs/postprocessing'],
  ['camera-controls', 'MIT', 'https://github.com/yomotsu/camera-controls'],
  ['meshoptimizer（MeshoptDecoder）', 'MIT', 'https://github.com/zeux/meshoptimizer'],
  ['Draco decoder', 'Apache-2.0', 'https://github.com/google/draco'],
  ['zustand', 'MIT', 'https://github.com/pmndrs/zustand'],
  ['Fuse.js', 'Apache-2.0', 'https://github.com/krisk/Fuse'],
  ['framer-motion', 'MIT', 'https://github.com/framer/motion'],
  ['lucide-react', 'ISC', 'https://github.com/lucide-icons/lucide'],
  ['Vite', 'MIT', 'https://github.com/vitejs/vite'],
  ['Playwright（測試）', 'Apache-2.0', 'https://github.com/microsoft/playwright'],
  ['glTF-Transform（建模管線）', 'MIT', 'https://github.com/donmccurdy/glTF-Transform'],
  ['trimesh（座標校準）', 'MIT', 'https://github.com/mikedh/trimesh'],
]
export function About() {
  const open = useStore((s) => s.aboutOpen)
  const setAbout = useStore((s) => s.setAbout)
  if (!open) return null
  const srcs = Object.entries(content.sources)
  return (
    <div className="about-wrap" role="dialog" aria-modal="true" aria-label="關於與授權" onClick={() => setAbout(false)}>
      <article className="about glass" onClick={(e) => e.stopPropagation()} data-testid="about">
        <button className="close icon-btn" onClick={() => setAbout(false)} aria-label="關閉" data-testid="about-close"><X size={16} /></button>
        <h2>關於・授權</h2>
        <p className="lead">學習用，非醫療建議。器官位置因人而異；經絡為傳統醫學示意；十脈輪只依妙天禪師系統公開文獻，未確認者不補點。</p>

        <h3>限制</h3>
        <ul className="tight">
          <li>人體模型只有成人男性參考體（BodyParts3D／TARO），無女性構造。</li>
          <li>模型沒有甲狀腺網格；松果體、下視丘、腦下垂體、第三腦室為示意點。</li>
          <li>經絡由 2D 示意座標校準到模型表面，不可作取穴依據。</li>
          <li>微觀 3D 為程式產生的示意，非實測結構。</li>
          <li>十脈輪：吉祥、二空為「待確認」，不在身上標點；如意、法眼為部分確認（虛線）。</li>
        </ul>

        <h3>3D 模型</h3>
        <p className="attr" data-testid="bp3d-line">{BP3D_LINE}</p>
        <p className="fine">BodyParts3D 4.0（DBCLS／NBDC）。Mitsuhashi N. et al. (2009) Nucleic Acids Res. doi:10.1093/nar/gkn613。官方有效授權為 CC BY 4.0（2025-02-27 更新）；部分 OBJ 檔頭仍寫舊的 CC BY-SA 2.1 Japan，NBDC 已公告以 CC BY 4.0 為準。本站已擷取皮膚與 21 個臟器、轉成公尺／Y 軸向上、減面並以 Meshopt／Draco 壓縮。
          <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noreferrer"> 授權頁<ExternalLink size={11} /></a>
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer"> CC BY 4.0<ExternalLink size={11} /></a></p>
        <p className="fine">細胞、DNA、端粒、核小體等微觀模型為本專案程式產生（CC0）。</p>

        <h3>圖片授權</h3>
        <div className="tbl">
          <table>
            <thead><tr><th>檔案</th><th>授權</th><th>作者／署名</th></tr></thead>
            <tbody>
              {content.creditsAssets.map((a) => (
                <tr key={a.file} className={a.shipped ? '' : 'ref'}>
                  <td>{a.page ? <a href={a.page} target="_blank" rel="noreferrer">{a.file}</a> : a.file}</td>
                  <td>{a.license}</td>
                  <td>{a.author}</td>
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
