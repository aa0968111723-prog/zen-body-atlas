# 氣脈人體圖譜 Zen Body Atlas

互動 3D 人體解剖、經絡與妙天禪師「十脈輪」學習網站。**學習用，非醫療建議。**

**線上版：** https://aa0968111723-prog.github.io/zen-body-atlas/

| 圖譜 | 經絡 | 微觀 |
|---|---|---|
| ![](docs/screenshots/01-atlas-desktop.png) | ![](docs/screenshots/05-meridian-ST.png) | ![](docs/screenshots/11-micro-4.png) |

## 功能
- **3D 人體**：全息皮膚、五臟六腑與其他器官分層、點選器官看卡片（位置／功能／中醫）、搜尋、正背左右視角。
- **經絡**：十二正經 + 奇經八脈，和 GLB 同一座標系校準（見 [docs/CALIBRATION.md](docs/CALIBRATION.md)），點經絡看穴位與走向。
- **十脈輪**：只畫出處明確者。實心：無始、無明、名色、明心、智慧、禪心；虛線（部分確認）：如意、法眼；吉祥、二空「待確認」不標點。**不以瑜伽七脈輪補位。** 每張卡片附出處與把握度。
- **禪定模式**：脈輪依序發光，可選次序、每輪秒數與總時長。
- **微觀縮放**：人體 → 心臟/肝 → 組織 → 細胞 → 細胞核 → 染色體 → 端粒末端 → 核小體 → DNA → 端粒 TTAGGG（約 0.1 nm），對數尺度讀數。
- **關於／授權**：全部素材、資料來源與開源套件的授權。

## 限制
- 只有一個成人男性參考模型（BodyParts3D／TARO），器官位置因人而異。
- 模型沒有甲狀腺網格；松果體、下視丘、腦下垂體、第三腦室為示意點。
- 經絡線為示意走向，不可作取穴依據；微觀 3D 為程式產生的示意。

## 開發
```bash
npm install
npm run dev        # 開發
npm run build      # typecheck (tsgo) + vite build → dist/
npm run lint       # oxlint
npm run preview    # http://localhost:4173/
npx playwright install chromium
npx playwright test          # 桌機 1440×900 + 手機 390×844 煙霧測試（SwiftShader WebGL）
./tools/screenshots.sh       # 重新產生 docs/screenshots
```
資料管線（Python，可選）：`tools/calibrate.py`（經絡／脈輪 3D 校準 → `src/data/generated/anatomy3d.json`）、`tools/build_content.py`（文字與圖片 → `content.json`、`public/img`）。

## 技術
Vite + React + TypeScript、three.js、React Three Fiber、drei、postprocessing（Bloom / Vignette）、zustand、framer-motion、fuse.js、lucide-react；GLB 以 Meshopt 壓縮（Draco 備援）。

## 授權與致謝
BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

3D 模型細節見 [docs/ATTRIBUTION-3D.md](docs/ATTRIBUTION-3D.md)；圖片授權（含 CC BY-SA 標示）與全部資料來源列於網站「關於」頁。
開源套件依其各自授權（MIT / ISC / Apache-2.0 等），清單見「關於」頁。
