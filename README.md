# 氣脈人體圖譜 Zen Body Atlas

互動 3D 人體解剖、經絡與妙天禪師「十脈輪」學習網站。**學習用，非醫療建議。**

**線上版：** https://aa0968111723-prog.github.io/zen-body-atlas/

| 圖譜 | 我的視角（第一人稱） | 醫學動畫 |
|---|---|---|
| ![](docs/screenshots/v2/d-atlas.png) | ![](docs/screenshots/v2/d-self-heart.png) | ![](docs/screenshots/v2/d-anim-heart.png) |

## 功能
- **男／女兩具真實比例人體**：男 BodyParts3D（TARO）、女 HuBMAP HRA VH_F；器官不手動移動。皮膚、骨骼、完整脊椎（C1–C7、T1–T12、L1–L5、薦骨、尾骨）、腦與神經、血管、生殖分層。
- **361 經穴**：WHO 代碼（已與 Wikidata 比對，見 [docs/WIKIDATA_CHECK.md](docs/WIKIDATA_CHECK.md)），兩側都畫在皮膚上；位置文字為本站撰寫；每穴標示實測／推導／轉移／近似與估計誤差。
- **十脈輪**：只畫出處明確者；每輪有「怎麼找／專注位置／方法」，逐行標出處層級；吉祥、二空「待確認」不標點。
- **我的視角（第一人稱）**：從自己的眼睛往下看，畫面左＝我的左；內視（半透明皮膚）看見器官、脊椎與脈輪；以肚臍、劍突、胸骨上窩、肋弓、髂嵴等摸得到的標誌為起點，用「指／寸／cm」說明方向與深度，四步驟引導，可隨時切回第三人稱。
- **醫學動畫**：心跳、呼吸、神經動作電位，數字出自 OpenStax；PDB 分子（3Dmol.js 延遲載入）。
- **禪定模式**、**微觀縮放**（人體 → TTAGGG）、**準確度說明**面板與 [docs/ACCURACY_AUDIT.md](docs/ACCURACY_AUDIT.md)。

## 限制
- 兩具都是單一個體，位置會因人、姿勢、呼吸而不同；女性模型缺胃、食道、腎上腺、腦下垂體、上肢與肋骨。
- 沒有周邊神經幹網格；男性尾骨與 T12/L1 椎間盤為跨體轉移。
- 經絡線為穴位間的皮膚最短路徑示意；動畫幅度為示意。
- 學習用，非醫療建議；不是醫療器材，未經醫療認證。

## 開發
```bash
npm install
npm run dev        # 開發
npm run typecheck  # app + tests
npm run build      # tsc -b + vite build → dist/
npm run lint       # oxlint
npm run preview    # http://localhost:4173/
npx playwright install chromium
npx playwright test          # 桌機 1440×900 + 手機 390×844（SwiftShader WebGL）；ATLAS_URL=… 可測線上版
./tools/screenshots.sh       # 重新產生 docs/screenshots
```
資料管線（Python，可選）：見 [docs/CALIBRATION.md](docs/CALIBRATION.md)。

## 技術
Vite + React + TypeScript、three.js、React Three Fiber、drei、zustand、fuse.js、lucide-react、3Dmol.js（延遲載入）；GLB 以 Meshopt + 量化壓縮。

## 授權與致謝
BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

女性模型：HuBMAP Human Reference Atlas 3D Reference Object Library（VH_F），CC BY 4.0。分子結構：RCSB PDB（CC0）。程式碼授權尚未選定（由擁有者決定）。

3D 模型細節見 [docs/ATTRIBUTION-3D.md](docs/ATTRIBUTION-3D.md)；圖片授權（含 CC BY-SA 標示）與全部資料來源列於網站「關於」頁。
開源套件依其各自授權（MIT / ISC / Apache-2.0 等），清單見「關於」頁。
