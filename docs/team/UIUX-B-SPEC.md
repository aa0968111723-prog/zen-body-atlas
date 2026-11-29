# 氣脈人體圖譜 zen-body-atlas — 手機版與互動流程規格（UI/UX B）

- 版本：r1　日期：2026-11-29（台北時間）　作者：UI/UX B
- 範圍：手機版與互動流程。① 脈輪卡片（怎麼找／專注位置／方法）② 禪定模式 ③ 男女切換 ④ 神經、脊椎、動畫圖層的操作
- 依據：原始碼 `/workspace/zen-body-atlas` @ `40a8c05`（只讀，另有未追蹤的 `public/models/{m,f}/`、`src/data/generated/bodies.json`、`tools/build_bodies.py`）；線上版 https://aa0968111723-prog.github.io/zen-body-atlas/ （2026-11-29 15:28 台北時間部署）
- 截圖：`shots/<寬>-<編號>.png`，寬度 320、360、390、430、768。用 headless Chromium（SwiftShader WebGL）拍線上版。
- 方向：**明亮、正面、專業醫學圖譜風**。不用光暈、陰影、模糊或濾鏡效果。3D 與動畫只用來幫助理解。
- 定位：本站**僅供冥想與教育用途，不是醫療建議**。所有文案都不得寫成療效或診斷。

---

## 0. 一頁摘要

| 項目 | 現況 | 規格要點 |
|---|---|---|
| 色調 | 深色全像風，到處是光暈（Bloom、box-shadow、text-shadow、背景模糊） | 白底、石板灰文字、深青綠主色；平面色塊加 1px 細線；不用光暈與陰影 |
| 脈輪卡片 | 只有「位置／出處說法／把握度」，詳細內容藏在一個「詳細與出處」裡 | 固定三段分頁「怎麼找｜專注位置｜方法」，可以拖動的底部 sheet，可以切換上一輪和下一輪，返回時回到原本的清單位置 |
| 禪定 | 控制面板一直佔著畫面；點「圖譜」分頁或搜尋會直接中斷；沒有呼吸引導 | 設定 → 專注畫面（只保留身體、目前脈輪、計時），長按 0.6 秒才能結束，有可選的呼吸節拍，螢幕保持亮著 |
| 男女 | 不存在，只有 ♂ 模型 | 頂列用分段切換「男｜女」，鏡頭和選取都保留，各圖層依性別標出可用或不可用 |
| 圖層 | 9 顆平鋪的 chip，沒有分組、沒有透明度、沒有圖例 | 分成「身體結構／系統／能量與經絡／顯示」四組，每組可以開關，可以調透明度，附圖例；新增神經、脊椎、動畫三個圖層 |
| 觸控目標 | 320–430 寬時，56 個可見控制項小於 44px | 全部 ≥44×44px（視覺可以比較小，但點擊範圍要補足） |
| Safe area | `viewport-fit=cover` 已經設了，但全站沒有任何 `env(safe-area-inset-*)` | 頂列、底部 sheet、禪定控制都要加 inset |

---

## 1. 現況問題（附檔案位置與截圖）

> 行號以 `40a8c05` 為準。小於 44px 的數字是在線上版用 `getBoundingClientRect` 量的（見 `shots/`）。

### 1.1 全域與版面
| # | 問題 | 位置 / 證據 |
|---|---|---|
| G1 | 320 和 360 寬時，模式分頁「圖譜／禪定／微觀」寬只有 33 和 40px，字被擠成直排兩行；品牌名也折成兩行 | `src/ui/TopBar.tsx:29-35`、`src/styles.css:247-254`；`shots/320-01-atlas.png`、`shots/360-01-atlas.png` |
| G2 | 768 寬（平板）也是同樣的直排情形，桌機版面直接套用在平板上：左側面板 272px 加右側卡片 348px，把人體夾在中間 | `src/styles.css:63,97,245`（斷點只有 760）；`shots/768-01-atlas.png`、`shots/768-04-chakra-card.png` |
| G3 | 觸控目標不足：模式分頁在 390 和 430 寬是 44×29、搜尋和關於按鈕 34×34、圖層 chip 高 38、清單分段高 31、臟腑 tag 高 34、脈輪 3D 標籤高 25、禪定的 select 高 30、停止鍵 36×32、卡片關閉鍵 30×30 | `src/styles.css:36,100,137,156,186,188,253,276`；量測方式：headless Chromium 在線上版逐一取可見按鈕的尺寸 |
| G4 | 沒有使用 safe area：在有瀏海或 Home 條的機型上，頂列和底部 sheet 會被系統 UI 壓到 | `index.html:7`（`viewport-fit=cover`）；`grep safe-area src` 沒有結果 |
| G5 | 「是否手機」只在掛載時判斷一次，轉向或分割畫面時鏡頭距離和 DPR 不會跟著更新 | `src/three/Scene.tsx:33`、`src/three/CameraRig.tsx:56` |
| G6 | 與視覺方向衝突：大量光暈和模糊，例如 `.glass` 背景模糊加大陰影、`.logo`／`.chip.on i`／`.ckdot`／`.badge .dot`／`.ck-label i` 的發光陰影、`.med-focus h2` 和 `.scale-read .val` 的文字發光；3D 場景還有 Bloom 和 Vignette 後製 | `src/styles.css:28-35,45,71,84,87,105,157,169,173,183,201,204`；`src/three/Scene.tsx:65-70` |
| G7 | 免責聲明在手機上只有 10.5px，放在頂列下方，而且英文被隱藏 | `src/styles.css:262-263`、`src/ui/Hud.tsx:26-31` |
| G8 | `theme-color` 是深色 `#03080c`，和明亮方向不符 | `index.html:8` |

### 1.2 脈輪卡片
| # | 問題 | 位置 / 證據 |
|---|---|---|
| C1 | 沒有「怎麼找／專注位置／方法」結構。資料只有 `front_or_back`、`position_official`、`known_without_coordinates`、`disagreements`、`do_not`、`quotes`，卡片把它們攤成「位置／出處說法」，其餘全部塞進一個「詳細與出處」 | `src/ui/InfoCard.tsx:115-154`；`src/data/generated/content.json` 的 `chakras[]` |
| C2 | 從 3D 點脈輪時直接 `select()`，不會呼叫 `pick()`：鏡頭不會飛過去，圖層也不會自動打開，和從清單或標籤進入的行為不一致 | `src/three/Chakras.tsx:68-73` 對照 `src/lib/select.ts:159-174` |
| C3 | 3D 脈輪精靈的命中範圍只有幾個像素，手機上很難點到；標籤在 320 寬時「禪心／智慧／法眼」三顆疊在頭部 | `src/three/Chakras.tsx:77`；`shots/320-01-atlas.png` |
| C4 | 手機卡片固定 `max-height:56vh`，不能拖動，沒有收合狀態；打開時面板被隱藏，關掉卡片後回不到原本的清單分頁和捲動位置 | `src/styles.css:280-282`；`src/ui/Panel.tsx:25`（tab 是元件內的 state） |
| C5 | 「詳細與出處」按鈕沒有 `aria-expanded`、`aria-controls`；分段按鈕沒有 `role="tab"` | `src/ui/InfoCard.tsx:22-30`、`src/ui/Panel.tsx:31-36` |
| C6 | 卡片沒有上一輪和下一輪，要比較十輪時只能反覆關掉再點 | `src/ui/InfoCard.tsx:156-171` |
| C7 | 開卡和關卡時沒有焦點管理：開卡後焦點不會移到卡片標題，關卡後也不會回到觸發的元素 | `src/App.tsx:38-44`、`src/ui/InfoCard.tsx:163` |
| C8 | 「把握度」和「待確認」等狀態只靠虛線或點線圓點表達，沒有圖例說明 | `src/styles.css:88-93,106-108`；`src/ui/Panel.tsx:79` 只有一行小字 |

### 1.3 禪定模式
| # | 問題 | 位置 / 證據 |
|---|---|---|
| M1 | 會被誤觸中斷：點頂列「圖譜／微觀」或任何搜尋結果都會呼叫 `setMode`，`setMode` 會把 `medRunning` 歸零，不會詢問 | `src/store.ts:112`、`src/lib/select.ts:161`、`src/ui/TopBar.tsx:31` |
| M2 | 進行中畫面沒有簡化：次序、每輪秒數、計時三個 select 和整排十輪 chip 一直在，佔掉螢幕下方約 1/4 | `src/ui/Meditation.tsx:70-109`；`shots/390-07-meditate-running.png` |
| M3 | 呼吸圈是固定 8 秒循環的裝飾動畫，和每輪秒數、使用者設定都沒有關係，還帶光暈 | `src/styles.css:172-174` |
| M4 | 專注文字疊在頭部模型上：在 390 和 768 寬時，脈輪名稱和說明壓在頭與胸前；提示語在 390 寬時因字距 0.3em 斷成「…十脈／輪」 | `src/styles.css:168-171`；`shots/390-06-meditate.png`、`shots/768-07-meditate-running.png` |
| M5 | 沒有保持螢幕亮著（Wake Lock），也沒有處理切到背景：一段 10 分鐘的禪定會因為螢幕自動鎖定而中斷 | `src/ui/Meditation.tsx:15-45`（沒有 `visibilitychange` 或 wake lock） |
| M6 | `aria-live="polite"` 包住整塊專注區，進度條每 200ms 重繪一次；朗讀內容只有名稱，沒有「第幾輪／共幾輪」 | `src/ui/Meditation.tsx:58-69` |
| M7 | 「停止」只有一個方塊圖示，36×32px，就在「暫停」旁邊，誤觸會直接清除進度 | `src/ui/Meditation.tsx:104`、`src/styles.css:188` |

### 1.4 男女切換與圖層
| # | 問題 | 位置 / 證據 |
|---|---|---|
| L1 | 沒有男女切換。目前只載入一顆 `models/body_organs.glb`，HUD 寫死「BP3D・TARO ♂」。不過 `public/models/m|f/*.glb` 和 `bodies.json` 已經在工作區（未追蹤） | `src/three/useBody.ts:6-7`、`src/ui/Hud.tsx:141` |
| L2 | 兩個性別可用的圖層不同：f 有 `core, neuro, repro, skeleton, spine, vessels`，m 有 `core, neuro, repro, skeleton, spine`（沒有 vessels） | `ls public/models/{m,f}` |
| L3 | `Layers` 型別裡沒有神經、脊椎、骨骼、血管、動畫 | `src/store.ts:61-64` |
| L4 | 圖層是 9 顆平鋪的開關，沒有分組、透明度、圖例，也沒有「全部關閉／重設」 | `src/ui/Panel.tsx:8-22` |
| L5 | 打開 sheet 時標籤會被隱藏，但沒有任何提示，看起來像是壞掉 | `src/styles.css:283-284` |

---

## 2. 資訊架構與主要流程

### 2.1 畫面層級（手機，<768px）
```
App
├─ 頂列 TopBar（高 56 + safe-top）
│   ├─ 品牌（只放圖示＋「氣脈圖譜」）
│   ├─ 模式分段：圖譜｜禪定｜微觀
│   ├─ 男｜女 分段（只在圖譜和禪定設定畫面顯示）
│   └─ ⋯ 更多：搜尋、關於與授權、免責說明
├─ 3D 舞台（全幅）
│   ├─ 脈輪標籤（DOM，可點）
│   └─ 視角盤（右側直排，正／背／左／右／重置）
├─ 底部 Sheet（三段：收合 64｜半開 50%｜全開 88%）
│   ├─ 分頁：圖層｜清單
│   └─ 選取後原地切成「詳情卡」（不再另疊一張卡片）
├─ 禪定：設定 sheet → 專注畫面（全幅）→ 結束摘要
└─ 免責條（常駐，sheet 上緣）
```

### 2.2 主要流程
```mermaid
flowchart TD
  A[進站：載入男模型＋十脈輪] --> B{入口}
  B -->|點 3D 脈輪點或標籤| C[pick chakra：開圖層＋鏡頭飛到該輪]
  B -->|Sheet 清單 › 十脈輪 › 某輪| C
  B -->|搜尋結果| C
  C --> D[Sheet 升到半開，顯示脈輪詳情卡，分頁停在『怎麼找』]
  D -->|左右滑或點 ‹ ›| D2[上一輪／下一輪：鏡頭跟著移動]
  D -->|點分頁| D3[怎麼找｜專注位置｜方法]
  D -->|上拉| D4[全開：可以看到出處、爭議、引文]
  D -->|返回鍵、下滑到收合或 Esc| E[回到原本來源：清單分頁和捲動位置還原；3D 入口則回到收合]
  D -->|方法頁「用這一輪開始禪定」| F[禪定設定：預設只練這一輪]
  B -->|模式：禪定| F
  F -->|開始| G[專注畫面：只留身體、目前輪、計時、呼吸節拍]
  G -->|點畫面任一處| G1[顯示控制 4 秒後淡出]
  G1 -->|暫停／繼續| G
  G1 -->|長按『結束』0.6 秒| H[結束摘要：時長、完成幾輪]
  G -->|點模式分頁或搜尋| X[對話框：要結束目前的禪定嗎？]
  X -->|繼續禪定| G
  X -->|結束| H
  H --> A
```

### 2.3 脈輪卡片三段內容與資料對應
現有資料裡沒有三段欄位。建議在 `tools/build_content.py` 產出時加上下列欄位；在欄位補齊之前，先用右欄的現有欄位組出內容（不另外杜撰）。

| 分頁 | 目的 | 新欄位（建議） | 暫用來源（現有欄位） | 不可出現 |
|---|---|---|---|---|
| 怎麼找 | 在身體上**找到大概位置**：正面或背面、和哪個解剖結構相近 | `how_to_find: string[]`（每條一句，附出處 id） | `front_or_back`；`disagreements[]` 中的體表參照（如「肚臍後方約三指寬」，並且標明出處等級） | 用瑜伽七脈輪補位；把兩種深度合成一個數字（`do_not`） |
| 專注位置 | 冥想時心念**放在哪裡**（體內深度、範圍、點或區域） | `focus_point: string`、`focus_style: 'point'|'region'|'pair'|'none'` | `position_official`；`place_style`（`region_not_point`、`pair_on_kidneys…`、`dashed_with_dispute_label`） | 確定的公分數；「刺激、治療」等字眼 |
| 方法 | 這一輪在禪定時**怎麼練**：次序、建議時長、呼吸 | `method: string[]`、`order_index` | `content.meditation.practice_order` 的順位；`meditation.timer`（「由使用者自訂」）；`unconfirmed_behavior`（待確認的輪只默念名稱） | 療效、保證、「可以治…」 |

- 三段下方固定放：**把握度**、**狀態徽章**（已確認／部分確認／待確認）和「出處與爭議」（可展開）。
- 待確認的輪（吉祥、二空）：「怎麼找」顯示「待確認：找不到禪師原文的精確定位，本站不標點」，3D 不飛鏡頭，只在清單中高亮。
- 每張卡片底部固定提示語：「僅供冥想與教育參考，非醫療建議；身體不適請諮詢醫師。」

---

## 3. 元件規格與狀態

### 3.1 設計 token（明亮醫學圖譜）
```css
:root {
  --bg: #F8FAFC;        /* 頁面 */
  --surface: #FFFFFF;   /* sheet、卡片 */
  --surface-2: #F1F5F9; /* 次層、選中底 */
  --ink: #0F172A;       /* 主要文字 17.1:1 on --bg */
  --ink-2: #334155;     /* 內文 9.5:1 on --surface-2 */
  --mut: #475569;       /* 次要文字 7.6:1 on #FFF；不要用 #94A3B8 當文字 */
  --line: #CBD5E1;      /* 1px 分隔 */
  --line-strong: #64748B;
  --pri: #0F766E;       /* 主色（深青綠）5.5:1 on #FFF；白字放在主色上也是 5.5:1 */
  --pri-weak: #CCFBF1;  /* 選中底色 */
  --warn: #B45309;      /* 待確認文字 5.0:1 on #FFF */
  --warn-weak: #FFF7ED;
  --focus: #0E7490;     /* 焦點外框 5.4:1 */
  --r-sm: 8px; --r: 12px; --r-lg: 16px;
  --tap: 44px;
  --font: 'Noto Sans TC', 'PingFang TC', system-ui, sans-serif;
  color-scheme: light;
}
```
- 不用 `box-shadow`、`text-shadow`、背景模糊、CSS 濾鏡或 Bloom。層次只靠 **1px `--line` 細線＋底色差**。
- 脈輪的天、人、地三組顏色只用在**色點與左邊色條**上，文字一律用 `--ink`，避免彩色字不到 4.5:1。
- 已確認用實心點，部分確認用 1.5px 虛線圈，待確認用 1px 點線圈加「待確認」文字。**一定要有文字，不能只靠形狀。**
- `index.html` 的 `theme-color` 改成 `#F8FAFC`。3D 場景背景色由視覺線決定；如果還是深色，sheet 與卡片仍然用白底。

### 3.2 狀態總表
| 元件 | 預設 | 按下 | 選中 | 停用 | 載入 | 空狀態 |
|---|---|---|---|---|---|---|
| 模式分段 | `--mut` 字，透明底 | 底 `--surface-2` | 白字放在 `--pri` 上，`aria-selected=true` | — | 模型載入中時禪定和微觀可以點，進入後顯示骨架 | — |
| 男｜女 分段 | 同上 | 同上 | 同上，`aria-checked` | 另一個性別模型載入失敗時：灰字＋「暫不可用」 | 切換時該鈕顯示 16px 進度環，舊模型保留到新模型可以顯示為止 | — |
| 圖層開關列 | 左色點＋名稱＋開關 | 列底 `--surface-2` | 開關為 `--pri`；顯示透明度滑桿 | 這個性別沒有此圖層：灰字＋「此模型無此圖層」，`aria-disabled=true`，仍可以聚焦 | 首次開啟時才載入 GLB：開關旁顯示進度，列可以點但開關是半透明的 | — |
| 透明度滑桿 | 0–100%，預設見 §6 | thumb 放大到 28px | — | 圖層關閉時隱藏 | — | — |
| 脈輪清單列 | 色點＋名稱＋狀態徽章 | 列底 `--surface-2` | 底 `--pri-weak`、左邊 3px `--pri` 色條 | 待確認：可以點，進入卡片但不飛鏡頭 | 骨架列 ×10 | 搜尋無結果：「找不到『xx』。試試：名色、明心、心經」 |
| 3D 脈輪標籤 | 白底、1px 組色框、`--ink` 字，高 28px（點擊範圍 44px） | 底 `--surface-2` | 底 `--pri`、白字 | 被 sheet 擋住時隱藏，並顯示提示（L5） | 模型未載入時不顯示 | — |
| 詳情卡分頁 | `--mut` 字 | — | `--ink` 字＋2px `--pri` 底線 | 該段沒有內容時顯示「本段資料待補」，分頁仍然可以點 | 骨架三行 | 「本段資料待補，見出處」 |
| ‹ › 上一輪／下一輪 | 44×44 圖示鈕 | 底 `--surface-2` | — | 第一輪或最後一輪：`aria-disabled`、40% 不透明 | — | — |
| 禪定 主鈕 | `--pri` 底、白字「開始」 | 底色加深到 #115E59 | 進行中變成「暫停」 | 模型未載入：文字改成「載入中…」 | 同停用 | — |
| 禪定 結束鈕 | 外框鈕「按住結束」 | 0.6 秒內環形進度填滿 | — | — | — | — |

---

## 4. 手勢與按鈕配置（單手操作）

### 4.1 拇指熱區
- 螢幕下方 40% 是**主要操作區**：模式外的所有高頻操作（圖層、清單、卡片分頁、‹ ›、禪定開始和暫停）都放在這裡。
- 頂列只放**低頻**項目（模式、男女、更多選單）。頂列按鈕的點擊範圍一律 44×44。
- 視角盤從右上（`styles.css:286`）移到右側中段偏下（`bottom: calc(50% - 110px)`），左撇子模式不另外處理，但視角盤可以在設定裡換到左邊（P2）。

### 4.2 底部 Sheet（取代現在的面板加浮動卡片）
| 段位 | 高度 | 內容 |
|---|---|---|
| 收合 | 64px + safe-bottom | 抓手、分頁「圖層｜清單」、目前選取的名稱（有的話） |
| 半開 | 50dvh | 詳情卡的標頭與目前分頁（3D 身體上半部仍然看得到，鏡頭會讓選取點落在上方 45% 處） |
| 全開 | 88dvh | 完整內容、出處 |

- 手勢：在抓手區上下拖動，速度 >0.5px/ms 時直接吸附到下一段；內容區已經捲到頂端時繼續下拉，sheet 就降一段。
- 一定要有**按鈕替代手勢**：抓手本身是 `<button aria-expanded>`，點一下就循環收合、半開、全開。
- 選中項目時 sheet 升到半開，並把內容換成詳情卡。**不再另外疊一張卡片**（刪掉 `.card-wrap` 的手機版規則 `styles.css:280-282`）。
- 768px 以上：sheet 改成右側抽屜，寬 360px；左側不再常駐面板，人體置中。

### 4.3 3D 舞台手勢
| 手勢 | 動作 |
|---|---|
| 單指點擊 | 選取脈輪、器官或經絡（移動 <8px 才算，沿用 `e.delta > 8`） |
| 單指拖動 | 旋轉 |
| 雙指捏合 | 縮放 |
| 雙指拖動 | 平移 |
| 雙擊空白處 | 重置視角（等同視角盤的「重置」鈕） |
- 脈輪點的**命中範圍**：在 3D sprite 外另放一個看不見的圓，半徑換算成螢幕上至少 22px（直徑 44px）。重疊時取離鏡頭最近的一個；標籤彼此重疊時，在 360px 以下改成「只顯示選中的那一輪＋其餘只顯示色點」。

---

## 5. 脈輪卡片詳細規格

### 5.1 版面（半開狀態，390 寬）
```
┌──────────────────────────────────┐
│  ───  (抓手 button)               │
│ ‹  ● 名色脈輪   已確認・地   ›   ✕ │  ← 44px 列；‹ › 換輪；✕ 返回
│ 第 1 / 10 輪（修持次序）            │
│ ┌ 怎麼找 ┬ 專注位置 ┬ 方法 ┐        │  ← role=tablist，44px 高
│ │ • 正面肚臍後方，也可以從腰後找     │
│ │ • 體表參照：肚臍後方約三指寬       │
│ │   （科園會館轉述，把握：中）       │
│ └──────────────────────────┘        │
│ 把握度：高（深度數字未確認）          │
│ ▸ 出處與爭議（3）                   │
│ 僅供冥想與教育參考，非醫療建議。      │
└──────────────────────────────────┘
```

### 5.2 互動
- **進入**：所有入口（3D 點、3D 標籤、清單、搜尋、禪定的「看說明」）都呼叫同一個 `pick('chakra', id)`。修正 C2：`Chakras.tsx:68-73` 改成呼叫 `pick`。
- **分頁切換**：點分頁，或在內容區左右滑動（水平位移 >48px，且水平量大於垂直量的 1.5 倍）。**分頁之間的左右滑**和**換輪的 ‹ ›** 不能共用手勢：左右滑只換分頁，換輪只用 ‹ › 按鈕或鍵盤 ←/→（焦點在標頭時）。
- **分頁記憶**：換輪時停在同一個分頁（方便比較十輪的「專注位置」）。
- **換輪**：依目前「次序」（修持次序、由下而上、科園或 2015 論文）。待確認的輪也列入，但鏡頭不飛。
- **返回**：
  1. ✕ 按鈕、裝置返回鍵（`history.pushState`，見 §5.3）、Esc、下滑到收合，四種都一樣。
  2. 從清單進來：回到清單分頁、**恢復捲動位置與當時的分段（臟腑／經絡／十脈輪）**。要把 `Panel.tsx:25` 的 tab state 提升到 store。
  3. 從 3D 進來：sheet 回到收合，鏡頭**不重置**（保留使用者看的角度），選取的高亮淡出。
  4. 焦點回到觸發的元素；觸發元素已經不存在（例如 3D）時，焦點回到 sheet 抓手。
- **展開出處**：`<button aria-expanded aria-controls>`；展開時 sheet 自動升到全開。

### 5.3 路由（深連結與返回鍵）
- 用 hash：`#/chakra/mingse?tab=focus&sex=f`。選取時 `pushState`，換輪和換分頁時用 `replaceState`（避免返回鍵要按十次）。
- `popstate` 時關閉卡片。這樣 Android 返回鍵和 iOS 邊緣右滑會關卡片，不會離開網站。

---

## 6. 圖層：神經、脊椎、動畫

### 6.1 分組與預設
| 組 | 圖層 key | 名稱 | 預設 | 預設透明度 | 男 | 女 | 來源 |
|---|---|---|---|---|---|---|---|
| 身體結構 | `skin` | 皮膚 | 開 | 25% | ✓ | ✓ | core.glb |
| | `skeleton` | 骨骼 | 關 | 60% | ✓ | ✓ | skeleton.glb |
| | `spine` | 脊椎 | 關 | 100% | ✓ | ✓ | spine.glb（`bodies.json` 的 `vert_*` 分節） |
| 系統 | `zang`／`fu`／`other` | 五臟／六腑／其他器官 | 開／開／關 | 100% | ✓ | ✓ | core.glb |
| | `neuro` | 神經 | 關 | 100% | ✓ | ✓ | neuro.glb |
| | `vessels` | 血管 | 關 | 80% | ✗（停用，附說明） | ✓ | vessels.glb |
| | `repro` | 生殖系統 | 關 | 100% | ✓ | ✓ | repro.glb |
| 能量與經絡 | `chakras` | 十脈輪 | 開 | — | ✓ | 見 §7.3 | anatomy3d.json |
| | `m12`／`m8` | 十二正經／奇經八脈 | 關 | — | ✓ | 見 §7.3 | |
| | `sanjiao` | 三焦分區 | 關 | 40% | ✓ | 見 §7.3 | |
| 顯示 | `flow` | 流動動畫 | 關 | — | ✓ | ✓ | 經絡走向的方向箭頭動畫、脈輪依序亮起 |
| | `labels` | 標籤 | 開 | — | ✓ | ✓ | |

- 「流動動畫」只用來表示**方向與次序**：沿經絡的小三角箭頭以 0.15 單位／秒移動、脈輪依次序淡入淡出。不做光暈或粒子。在 `prefers-reduced-motion` 時預設是關的；如果使用者硬要打開，改成靜態箭頭加編號。
- 脊椎打開時：在 sheet 裡顯示分節捲尺（C1–C7、T1–T12、L1–L5、骶骨），點節段就高亮並讓鏡頭看過去；無明脈輪（`region_not_point`，脊柱下段）用括號標出區間，不畫成一個點。
- 神經打開時：皮膚透明度自動降到 15%（只是提示，可以手動調回），並用 toast 告知「已調淡皮膚以便看到神經」，附「復原」按鈕。

### 6.2 列的版面
```
[●色點] 神經                         [開關 44×28]
        透明度 ──────●──── 80%        ← 只在開啟時顯示
        圖例：▬ 中樞  ┄ 周邊           ← 只在開啟時顯示
```
- 一組的標題列有「全組開關」（三態：全開、部分、全關，`aria-checked="mixed"`）。
- sheet 最上方固定兩顆：**「重設圖層」**和**「只看選中」**（隱藏和目前選取無關的圖層）。
- **疊加規則**：同時開的半透明圖層，繪製順序固定為 皮膚 → 骨骼 → 脊椎 → 器官 → 血管 → 神經 → 經絡 → 脈輪 → 標籤（由外而內、由形體到能量）。透明度 <100% 的網格關閉 depthWrite，避免互相吃掉。
- **圖例**：每個開著的圖層在 3D 舞台左下角顯示精簡圖例（色條＋名稱，最多 4 列，超過的話收成「+2」，點了打開 sheet 的圖層分頁）。圖例的背景是白底加 1px 線，沒有陰影。

---

## 7. 男女切換

### 7.1 位置與行為
- 頂列模式分段的右邊放「男｜女」小型分段（每段 44×44，文字「男」「女」，不用 ♂♀ 符號當唯一標示）。320 寬時收進「⋯ 更多」選單的第一項。
- 切換時：
  1. 保留**鏡頭姿態、選取、已開的圖層、透明度**。
  2. 新模型下載完成以前，舊模型留在畫面上，按鈕上顯示進度環；完成後用 200ms 交叉淡入淡出換上（reduced-motion 時直接換）。
  3. 新性別沒有的圖層（例如男性的血管）會**保持開關狀態但改成停用**，並顯示 toast：「男性模型目前沒有血管圖層」。
  4. 寫入 hash `sex=m|f` 與 `localStorage`，下次開站沿用。
- HUD 的「BP3D・TARO ♂」（`Hud.tsx:141`）依性別顯示：男「BodyParts3D（TARO）」，女「HuBMAP HRA VH-F」，並改成可以點的出處連結（打開關於頁的授權段落）。

### 7.2 狀態
| 狀態 | 表現 |
|---|---|
| 載入中 | 按鈕上的進度環，`aria-busy=true`；朗讀「正在載入女性模型，xx%」 |
| 失敗 | 退回原本的性別，toast「女性模型載入失敗，已保留男性模型」，附「重試」 |
| 離線 | 只能選已經快取的性別，另一個停用 |

### 7.3 能量層在女性模型上的處理
- 脈輪與經絡座標目前是在男性模型上校準的（`docs/CALIBRATION.md`、`anatomy3d.json`）。在女性模型校準完成之前：
  - 脈輪和經絡**仍然顯示**，但卡片和圖例要加註「位置依男性參考模型校準，女性模型上為示意」。
  - 由資料線提供 `anatomy3d.json` 的 `f` 區段後，再移除這段註記。

---

## 8. 禪定模式

### 8.1 三個階段
1. **設定**（底部 sheet 半開）：次序（分段控制，取代 select）、每輪秒數（10、20、30、60 的晶片）、總時長（一輪、5、10、15、20 分）、呼吸節拍（關、4–4、4–6；預設關）、提示音（關或輕聲鐘；預設關）。底部放大的主鈕「開始禪定」，以及提示語「請在安全、舒適的地方練習；如有不適請停止。」
2. **專注畫面**（全幅）：
   - 只保留：身體（鏡頭固定，`CameraControls.enabled=false`，已有）、目前這一輪的位置點、畫面上方 1/4 的「輪名＋第 n / 10 輪」、底部細進度條、剩餘時間。
   - **隱藏**頂列、圖層、視角盤、標籤、免責條（但在結束摘要裡顯示）。
   - 專注文字放在 safe-top 加 24px 的位置，最寬 80vw，**不和頭部重疊**：鏡頭讓身體落在畫面 30%–95% 的高度（修正 M4）。
   - 呼吸節拍開啟時：輪名下方一個 64px 的圓圈，吸氣時線性放大到 100%，吐氣時縮回 60%，**時間和設定一致**（例如 4–6 是吸 4 秒、吐 6 秒），附文字「吸」「吐」。不加光暈。
3. **結束摘要**：「完成 1 輪・10 分 00 秒」。按鈕「再來一次」和「回到圖譜」，以及提示語。

### 8.2 進入與離開
| 動作 | 行為 |
|---|---|
| 進入 | 頂列「禪定」，或在脈輪卡片「方法」分頁點「只用這一輪開始」 |
| 暫停 | 點一下畫面任何地方，叫出控制列（暫停／繼續、按住結束、音量），4 秒沒有操作就淡出 |
| 結束 | **按住**「結束」0.6 秒，環形進度填滿才結束；一般點一下只會出現提示「按住以結束」 |
| 切換模式或搜尋 | 進行中時頂列已經隱藏；如果從深連結、鍵盤或返回鍵觸發，跳出對話框「要結束目前的禪定嗎？」，選項是「繼續禪定」（預設焦點）和「結束」 |
| 返回鍵／Esc | 等同於叫出控制列，第二次才跳出確認對話框 |
| 切到背景 | `visibilitychange` 為 hidden 時自動暫停；回來時顯示「已暫停於 03:12」和「繼續」 |

### 8.3 防誤觸與裝置
- 專注畫面裡**單擊不會改變狀態**，只會叫出控制列；控制列內的按鈕在出現後 300ms 才可以點，避免叫出控制列的那一下同時按到按鈕。
- 進行中時要求 Screen Wake Lock（`navigator.wakeLock.request('screen')`），失敗就略過，並在設定裡顯示「請關閉自動鎖定」。暫停或結束時釋放。
- 防止 3D 舞台被雙指縮放：`touch-action: none` 已有；專注畫面的 overlay 也要設 `touch-action: manipulation`，避免雙擊縮放。

### 8.4 計時邏輯
- 繼續沿用 `MeditationRunner`，把 setInterval 改成「以時間戳計算經過時間」（`Date.now()` 減去開始時刻再扣掉暫停的總時長），這樣背景節流也不會飄。
- 朗讀：只在**換輪時**用 `aria-live="polite"` 朗讀「第 3 輪，無明脈輪，背面脊柱下段」；進度條加 `aria-hidden`。剩餘時間每分鐘朗讀一次（可以在設定裡關閉）。

---

## 9. 動效規格

| 情境 | 時長 | easing | prefers-reduced-motion 時 |
|---|---|---|---|
| Sheet 段位吸附 | 280ms | `cubic-bezier(.2,.8,.2,1)` | 0ms，直接到位 |
| 詳情卡分頁切換 | 180ms，左右位移 12px＋淡入 | `ease-out` | 只淡入 120ms |
| 換輪 ‹ › 的鏡頭飛行 | 沿用 CameraControls `smoothTime 0.45`（約 600ms） | 內建 | `setLookAt(..., false)` 立即到位 |
| 選取高亮（3D 脈輪點縮放） | 1 次，240ms 放大到 1.3 倍再回來 | `ease-in-out` | 改成外框加粗，沒有縮放 |
| 男女切換交叉淡入 | 200ms | `linear` | 直接換 |
| 禪定換輪 | 前一輪淡出 400ms，下一輪淡入 400ms | `ease-in-out` | 直接換 |
| 呼吸圈 | 跟設定的秒數一樣 | `linear` | 圈不動，只顯示「吸 4」「吐 6」倒數文字 |
| 按住結束的環 | 600ms | `linear` | 保留（這是功能，不是裝飾） |
| 流動動畫圖層 | 0.15 單位/秒 | `linear` | 預設關；打開時改成靜態箭頭加編號 |
| Toast | 進 160ms、停 3s、出 160ms | `ease-out` | 不位移，只切換顯示 |

- 移除 `.logo i` 的無限旋轉（`styles.css:46`）。
- 3D：把 `Scene.tsx:65-70` 的 Bloom 和 Vignette 後製移除（視覺限制）；`Chakras.tsx` 精靈的 halo 材質改成平面實心圓加細線環。

---

## 10. 無障礙

- **觸控目標**：所有可點擊的元素 ≥44×44 CSS px。視覺比較小的元素（例如 28px 高的脈輪標籤）用 `::before` 擴大點擊範圍：
```css
.hit44 { position: relative; }
.hit44::before { content: ''; position: absolute; left: 50%; top: 50%; width: max(100%, 44px); height: max(100%, 44px); transform: translate(-50%, -50%); }
```
- **對比**：內文 ≥4.5:1、大字（≥18.66px 粗體或 ≥24px）和圖示 ≥3:1。§3.1 的 token 都已經驗過（數值寫在註解裡）。**不要**把 `#94A3B8`、`#0D9488` 當成白底上的文字顏色（只有 2.6:1 和 3.7:1）。
- **aria**：
  - 模式分段 `role="tablist"`，各鈕 `role="tab" aria-selected aria-controls`；男女用 `role="radiogroup"`，各鈕 `role="radio" aria-checked`。
  - Sheet 抓手是 `<button aria-expanded aria-controls="sheet" aria-label="圖層與清單，目前半開">`（label 跟著段位變動，修正 `Panel.tsx:7` 固定的「展開面板」）。
  - 詳情卡 `role="region" aria-labelledby="card-title"`；三段分頁用 `role="tablist"`，內容用 `role="tabpanel"`。
  - 圖層開關 `role="switch" aria-checked`；透明度 `<input type="range" aria-label="神經 透明度" aria-valuetext="80%">`。
  - 3D 畫布 `role="img" aria-label="3D 人體模型，目前顯示：皮膚、五臟、十脈輪"`（跟著圖層更新），旁邊必須有可以操作的清單作為等價入口（現在的清單已經符合）。
  - 禪定對話框 `role="alertdialog" aria-modal="true"`，開啟時焦點在「繼續禪定」。
- **焦點順序**：頂列（品牌 → 模式 → 男女 → 更多）→ 3D 舞台的脈輪標籤（依修持次序，而不是 DOM 位置）→ 視角盤 → sheet 抓手 → sheet 內容。sheet 全開時把焦點鎖在 sheet 內，Esc 或 ✕ 才釋放。
- **焦點可見**：`:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }`。不要用陰影做焦點環。
- **朗讀文字範例**：
  - 脈輪標籤：「名色脈輪，已確認，地。按兩下開啟說明。」
  - 部分確認：「法眼脈輪，部分確認，位置有爭議。」
  - 待確認：「吉祥脈輪，待確認，本站不在身上標點。」
  - 換輪：「第 2 輪，共 10 輪：無始脈輪。」
  - 圖層停用：「血管，此模型無此圖層，已停用。」

---

## 11. 斷點、safe area 與鍵盤

| 斷點 | 寬度 | 版面 |
|---|---|---|
| xs | <360 | 頂列：圖示品牌＋模式分段（只放文字，不放圖示）＋「⋯」；男女收進「⋯」。標籤：只顯示選中的那一輪的名字 |
| sm | 360–429 | 頂列加上男女分段；標籤全部顯示，重疊時避讓 |
| md | 430–767 | 同 sm，sheet 半開 45dvh |
| lg | 768–1023（平板） | 右側抽屜 360px 取代 sheet；視角盤在左下；人體置中，可用寬度 = 100vw − 360px |
| xl | ≥1024 | 沿用桌機版，套用新 token |

- 「是否手機」改成監聽 `matchMedia('(max-width: 767.98px)')` 的 change 事件，讓 `Scene.tsx:33` 的 dpr 和 `CameraRig.tsx:56` 的距離跟著轉向更新（修正 G5）。
```css
.topbar { padding-top: env(safe-area-inset-top); height: calc(56px + env(safe-area-inset-top)); padding-left: max(10px, env(safe-area-inset-left)); padding-right: max(10px, env(safe-area-inset-right)); }
.sheet { padding-bottom: env(safe-area-inset-bottom); }
.sheet[data-snap='collapsed'] { height: calc(64px + env(safe-area-inset-bottom)); }
.med-focus { top: calc(env(safe-area-inset-top) + 24px); }
.med-ctrl { bottom: calc(env(safe-area-inset-bottom) + 16px); }
.viewpad { right: max(8px, env(safe-area-inset-right)); }
```
- 高度用 `dvh`，舊瀏覽器退回 `vh`：`height: 50vh; height: 50dvh;`。
- **鍵盤彈出（搜尋）**：
  - 搜尋改成全幅的搜尋頁（從「⋯」或頂列的放大鏡進入），輸入框固定在頂部，結果清單在下方，所以鍵盤不會擋到輸入框。
  - 用 `visualViewport` 的 resize 事件，把結果清單的高度設為 `visualViewport.height − 頂部高度`；sheet 在搜尋時隱藏。
  - 輸入框加 `enterkeyhint="search"`、`inputmode="search"`，字級 ≥16px，避免 iOS 自動放大。
  - 選了結果以後先讓輸入框失去焦點（把焦點移到 sheet 抓手），再呼叫 `pick`，等鍵盤收起再升起 sheet。

---

## 12. 驗收清單

在 320×640、360×740、390×844、430×932、768×1024 各跑一次。每格打勾。

| # | 項目 | 320 | 360 | 390 | 430 | 768 |
|---|---|---|---|---|---|---|
| A1 | 沒有水平捲軸；`scrollWidth ≤ clientWidth` | ☐ | ☐ | ☐ | ☐ | ☐ |
| A2 | 所有可見控制項的點擊範圍 ≥44×44（腳本量測，0 個例外） | ☐ | ☐ | ☐ | ☐ | ☐ |
| A3 | 模式分段文字是一行，沒有直排 | ☐ | ☐ | ☐ | ☐ | ☐ |
| A4 | 頂列和 sheet 不被瀏海或 Home 條遮住（用 iPhone 有瀏海的模擬器加 `safe-area` 測試） | ☐ | ☐ | ☐ | ☐ | ☐ |
| A5 | 免責提示在每個模式都看得到（禪定專注畫面除外，摘要裡有），字級 ≥12px | ☐ | ☐ | ☐ | ☐ | ☐ |
| A6 | 全站沒有 `box-shadow`、`text-shadow`、背景模糊、CSS 濾鏡、Bloom | ☐ | ☐ | ☐ | ☐ | ☐ |
| A7 | 內文對比 ≥4.5:1（axe 或 Lighthouse 無對比錯誤） | ☐ | ☐ | ☐ | ☐ | ☐ |
| C-1 | 從 3D 點、3D 標籤、清單、搜尋四種方式打開「名色」，鏡頭都會飛過去，sheet 升到半開，停在「怎麼找」 | ☐ | ☐ | ☐ | ☐ | ☐ |
| C-2 | 三個分頁點擊和左右滑都可以切換；換輪後停在同一個分頁 | ☐ | ☐ | ☐ | ☐ | ☐ |
| C-3 | ‹ › 依目前的次序換輪；第一輪 ‹ 和最後一輪 › 是停用狀態 | ☐ | ☐ | ☐ | ☐ | ☐ |
| C-4 | 用 ✕、返回鍵、Esc、下滑四種方式返回，都會回到來源清單並恢復捲動位置 | ☐ | ☐ | ☐ | ☐ | ☐ |
| C-5 | 吉祥和二空：卡片顯示「待確認・本站不標點」，鏡頭不飛 | ☐ | ☐ | ☐ | ☐ | ☐ |
| C-6 | 每張卡片底部都有「僅供冥想與教育參考，非醫療建議」 | ☐ | ☐ | ☐ | ☐ | ☐ |
| C-7 | 360 以下脈輪標籤不重疊（或只顯示選中的那一輪） | ☐ | ☐ | ☐ | ☐ | ☐ |
| M-1 | 開始後，頂列、圖層、視角盤、標籤都隱藏；專注文字不壓在頭部 | ☐ | ☐ | ☐ | ☐ | ☐ |
| M-2 | 點一下畫面只會叫出控制列，不會暫停或結束 | ☐ | ☐ | ☐ | ☐ | ☐ |
| M-3 | 「結束」要按住 0.6 秒；點一下只有提示 | ☐ | ☐ | ☐ | ☐ | ☐ |
| M-4 | 返回鍵和 Esc：第一次叫出控制列，第二次跳出確認對話框，預設焦點在「繼續禪定」 | ☐ | ☐ | ☐ | ☐ | ☐ |
| M-5 | 切到背景再回來會自動暫停，並顯示暫停時間；計時沒有飄（誤差 ≤1 秒/10 分） | ☐ | ☐ | ☐ | ☐ | ☐ |
| M-6 | 呼吸 4–6：圓圈吸 4 秒、吐 6 秒，誤差 ≤100ms | ☐ | ☐ | ☐ | ☐ | ☐ |
| M-7 | 支援 Wake Lock 的瀏覽器上，10 分鐘內螢幕不會自動關閉 | ☐ | ☐ | ☐ | ☐ | ☐ |
| S-1 | 男→女：鏡頭、選取、圖層都保留；舊模型留到新模型可以顯示 | ☐ | ☐ | ☐ | ☐ | ☐ |
| S-2 | 男性模型的血管圖層停用並附說明；女性模型的能量層有「示意」註記 | ☐ | ☐ | ☐ | ☐ | ☐ |
| S-3 | 重新整理以後，性別沿用（hash 或 localStorage） | ☐ | ☐ | ☐ | ☐ | ☐ |
| L-1 | 神經、脊椎、流動動畫三個圖層可以開關；開啟後出現透明度和圖例 | ☐ | ☐ | ☐ | ☐ | ☐ |
| L-2 | 透明度 0% 到 100% 即時生效；圖層疊加時沒有互相遮擋或閃爍 | ☐ | ☐ | ☐ | ☐ | ☐ |
| L-3 | 「重設圖層」恢復 §6.1 的預設值 | ☐ | ☐ | ☐ | ☐ | ☐ |
| L-4 | 群組三態開關的朗讀正確（mixed） | ☐ | ☐ | ☐ | ☐ | ☐ |
| R-1 | 開啟 `prefers-reduced-motion` 後：sheet、鏡頭、男女切換都直接到位；呼吸改成文字倒數；流動動畫預設關 | ☐ | ☐ | ☐ | ☐ | ☐ |
| K-1 | 搜尋時鍵盤彈出，輸入框和第一筆結果都看得到；選了結果以後鍵盤收起，sheet 升起 | ☐ | ☐ | ☐ | ☐ | ☐ |
| V-1 | VoiceOver 或 TalkBack：§10 的朗讀範例逐條相符；焦點順序符合 §10 | ☐ | ☐ | ☐ | ☐ | ☐ |

---

## 13. 改動清單（依優先序；給 Grok Build 或合併者）

> 只列建議，UI/UX B 沒有動 `main` 或 `src`。檔案位置以 `40a8c05` 為準。

### P0（不做就不能上線手機版）
| # | 改動 | 檔案位置 |
|---|---|---|
| P0-1 | 換成明亮 token、移除所有光暈、陰影、背景模糊與 Bloom、Vignette；`theme-color` 改淺色 | `src/styles.css:1-35` 以及 §1 G6 列的行；`src/three/Scene.tsx:4,65-70`；`index.html:8` |
| P0-2 | 全部觸控目標 ≥44px（模式分段、icon-btn、chip、seg、tag、ck-label、select、停止鍵、卡片關閉鍵、視角盤） | `src/styles.css:36,49,68,74,78,100,137,156,186,188,253,276-278,287` |
| P0-3 | 加 safe area 和 dvh；「是否手機」改成可以響應的 media query | `src/styles.css:40,63,266-268,286,290-292`；`src/three/Scene.tsx:33`；`src/three/CameraRig.tsx:56` |
| P0-4 | 手機改成三段式底部 sheet，詳情卡在 sheet 裡（拿掉疊加的 `.card-wrap`），返回時恢復來源清單與捲動位置；清單 tab 狀態提升到 store | `src/ui/Panel.tsx:24-105`、`src/App.tsx:37-44`、`src/store.ts`（加 `sheetSnap`、`listTab`、`returnTo`）、`src/styles.css:266-288` |
| P0-5 | 所有脈輪入口統一走 `pick()`，並加大 3D 命中範圍 | `src/three/Chakras.tsx:68-77`、`src/lib/select.ts` |
| P0-6 | 禪定防誤觸：進行中隱藏頂列、模式切換或搜尋要確認、按住才能結束、返回鍵和 Esc 的兩段式處理 | `src/store.ts:112`、`src/lib/select.ts:161`、`src/ui/Meditation.tsx:98-106`、`src/App.tsx:22-28` |
| P0-7 | 免責提示放大到 ≥12px，放在每張卡片底部和禪定的設定與摘要中；文案不寫療效 | `src/ui/Hud.tsx:26-31`、`src/ui/InfoCard.tsx`、`src/ui/Meditation.tsx`、`src/styles.css:262-263` |

### P1（這一輪應該完成）
| # | 改動 | 檔案位置 |
|---|---|---|
| P1-1 | 脈輪卡片改成「怎麼找｜專注位置｜方法」三分頁，加上 ‹ › 換輪與分頁記憶；資料先用現有欄位組出內容，再由資料線補新欄位 | `src/ui/InfoCard.tsx:115-154`；`src/data/index.ts`（型別）；`tools/build_content.py` |
| P1-2 | 禪定專注畫面簡化（只留身體、目前這一輪、計時），設定改到 sheet 裡；專注文字避開頭部 | `src/ui/Meditation.tsx:47-112`、`src/styles.css:168-190`、`src/three/CameraRig.tsx:85-90` |
| P1-3 | 呼吸節拍（關、4–4、4–6）跟設定一起計時；用時間戳計時；切到背景自動暫停；Wake Lock | `src/ui/Meditation.tsx:15-45`、`src/store.ts:82-83` |
| P1-4 | 男女切換：store 加 `sex`，依 `bodies.json` 載入 `models/{m,f}/core.glb`，切換時保留狀態，失敗時退回；HUD 出處跟著性別換 | `src/store.ts`、`src/three/useBody.ts:6-29`、`src/three/Body.tsx`、`src/ui/TopBar.tsx`、`src/ui/Hud.tsx:141` |
| P1-5 | 圖層改成四組，加上神經、脊椎、骨骼、血管、生殖、流動動畫；依性別停用；每層有透明度和圖例；加「重設圖層」 | `src/store.ts:61-68,101`、`src/ui/Panel.tsx:8-22`、新增 `src/three/LayerMeshes.tsx`（依 `models/{sex}/<layer>.glb` 延遲載入） |
| P1-6 | aria：tablist、tab、switch、radio、`aria-expanded`、焦點管理（開卡時聚焦標題、關卡時回到觸發元素）、換輪朗讀 | `src/ui/TopBar.tsx:29`、`src/ui/Panel.tsx:7,31-36`、`src/ui/InfoCard.tsx:22-30,162-163`、`src/ui/Meditation.tsx:58` |
| P1-7 | 768 平板改成右側抽屜，人體置中 | `src/styles.css:63,97,245` 新增 768–1023 斷點 |

### P2（下一輪）
| # | 改動 | 檔案位置 |
|---|---|---|
| P2-1 | Hash 深連結（`#/chakra/<id>?tab=&sex=`）和返回鍵關卡 | `src/App.tsx`、`src/lib/select.ts` |
| P2-2 | 脊椎分節捲尺（C1–骶骨），點了就高亮；無明脈輪用區間括號表示 | 新增 `src/ui/SpineRuler.tsx`；`bodies.json` 的 `vert_*` |
| P2-3 | 標籤在 360 以下的避讓或精簡策略 | `src/ui/ChakraLabels.tsx`、`src/three/Chakras.tsx:86-130` |
| P2-4 | 全幅搜尋頁（`visualViewport` 處理、`enterkeyhint`） | `src/ui/TopBar.tsx:36-55`、`src/styles.css:255-259` |
| P2-5 | 女性模型的脈輪與經絡校準完成後，移除「示意」註記 | `tools/calibrate.py`、`src/data/generated/anatomy3d.json` |
| P2-6 | 視角盤可以換邊；雙擊空白處重置視角 | `src/ui/ViewPad.tsx`、`src/three/Scene.tsx:40-42` |
| P2-7 | 把本文件 §12 的觸控目標與溢出量測加進 `tests/smoke.spec.ts` 的手機專案 | `tests/smoke.spec.ts` |

---

## 14. 元件片段（建議）

### 14.1 脈輪卡片分頁（只是示意）
```tsx
const TABS = [
  { id: 'find', label: '怎麼找' },
  { id: 'focus', label: '專注位置' },
  { id: 'method', label: '方法' },
] as const

function ChakraTabs({ c }: { c: Chakra }) {
  const tab = useStore((s) => s.cardTab)
  const setTab = useStore((s) => s.setCardTab)
  return (
    <>
      <div role="tablist" aria-label="脈輪說明" className="ck-tabs">
        {TABS.map((t) => (
          <button key={t.id} role="tab" id={'tab-' + t.id} aria-selected={tab === t.id}
            aria-controls={'panel-' + t.id} tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      <div role="tabpanel" id={'panel-' + tab} aria-labelledby={'tab-' + tab} className="ck-panel">
        {tab === 'find' && <FindSection c={c} />}
        {tab === 'focus' && <FocusSection c={c} />}
        {tab === 'method' && <MethodSection c={c} />}
      </div>
      <p className="disclaim">僅供冥想與教育參考，非醫療建議；身體不適請諮詢醫師。</p>
    </>
  )
}
```

```css
.ck-tabs { display: flex; border-bottom: 1px solid var(--line); }
.ck-tabs [role='tab'] { flex: 1; min-height: 44px; border: 0; background: none; color: var(--mut); font-size: 15px; border-bottom: 2px solid transparent; }
.ck-tabs [role='tab'][aria-selected='true'] { color: var(--ink); border-bottom-color: var(--pri); font-weight: 600; }
.ck-panel { padding: 12px 0; font-size: 15px; line-height: 1.7; color: var(--ink-2); }
.disclaim { font-size: 12px; color: var(--mut); border-top: 1px solid var(--line); padding-top: 8px; }
```

### 14.2 按住結束
```tsx
function HoldToEnd({ onEnd }: { onEnd: () => void }) {
  const t = useRef<number>()
  const [hold, setHold] = useState(false)
  const start = () => { setHold(true); t.current = window.setTimeout(onEnd, 600) }
  const cancel = () => { setHold(false); window.clearTimeout(t.current) }
  return (
    <button className={'hold-end' + (hold ? ' on' : '')} aria-label="按住以結束禪定"
      onPointerDown={start} onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') start() }} onKeyUp={cancel}>
      結束
    </button>
  )
}
```
```css
.hold-end { min-width: 88px; min-height: 44px; border: 1px solid var(--line-strong); background: var(--surface); color: var(--ink); border-radius: 22px;
  background-image: linear-gradient(var(--pri-weak), var(--pri-weak)); background-repeat: no-repeat; background-size: 0% 100%; }
.hold-end.on { background-size: 100% 100%; transition: background-size 600ms linear; }
```

### 14.3 圖層列
```tsx
<div className="layer-row">
  <span className="sw" style={{ background: color }} aria-hidden />
  <span id={'lbl-' + k}>{label}</span>
  {!available && <small className="na">此模型無此圖層</small>}
  <button role="switch" aria-checked={on} aria-labelledby={'lbl-' + k}
    aria-disabled={!available} className="sw-btn" onClick={() => available && toggle(k)} />
  {on && available && (
    <input type="range" min={0} max={100} value={opacity} aria-label={label + ' 透明度'}
      aria-valuetext={opacity + '%'} onChange={(e) => setOpacity(k, Number(e.target.value))} />
  )}
</div>
```

---

## 15. 文案與提示語

| 位置 | 文案 |
|---|---|
| 常駐 | 僅供冥想與教育用途，非醫療建議 |
| 脈輪卡片底部 | 僅供冥想與教育參考，非醫療建議；身體不適請諮詢醫師。 |
| 部分確認 | 位置有不同說法，虛線表示部分確認，請看「出處與爭議」。 |
| 待確認 | 待確認：找不到禪師原文的精確定位，本站不在身上標點。 |
| 禪定開始前 | 請在安全、舒適的地方練習；駕駛或操作機具時請勿使用。如有不適請停止。 |
| 女性模型能量層 | 脈輪與經絡位置依男性參考模型校準，女性模型上為示意。 |
| 經絡 | 線條為示意走向，不作取穴依據。（沿用 `InfoCard.tsx:102`） |
- 禁用詞：治療、療效、改善疾病、保證、打通（指醫療效果時）、診斷。

---

## 16. 附錄：截圖對照
| 檔名 | 內容 |
|---|---|
| `shots/<w>-01-atlas.png` | 進站預設畫面 |
| `shots/<w>-02-sheet-open.png` | 手機 sheet 打開（只有 <760） |
| `shots/<w>-03-chakra-list.png` | 清單 › 十脈輪 |
| `shots/<w>-04-chakra-card.png` | 名色脈輪卡片 |
| `shots/<w>-05-chakra-more.png` | 展開「詳細與出處」 |
| `shots/<w>-06-meditate.png` | 禪定待機 |
| `shots/<w>-07-meditate-running.png` | 禪定進行中 2.5 秒 |
`<w>` = 320、360、390、430、768。WebGL 是 SwiftShader 軟體算圖，畫面的亮度和顏色和真機略有不同，但版面相同。
