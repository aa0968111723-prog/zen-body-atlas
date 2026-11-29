# 3D 校準方法（v2）

座標：公尺、+Y 向上、+Z 向前（腹側）、+X＝受試者的**左**側。兩具身體共用同一座標系（女性做一次剛體平移，見 ACCURACY_AUDIT.md）。

## 重建前置
原始網格不在 repo 內（授權允許，但檔案大）。重跑需先自行下載：
- BodyParts3D 4.0 `partof_BP3D_4.0_obj_99.zip`、`isa_BP3D_4.0_obj_99.zip`（https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html）
- HRA VH_F united v1.10 各器官 GLB（https://humanatlas.io/3d-reference-library）

然後依序：`tools/build_bodies.py` → `tools/anthro/patch_male_v2.py` → `tools/anthro/run_lm.py` → `run_points.py` → `run_lines.py` → `export_geo.py` → `self_guide.py`。Python 需要 numpy、scipy、trimesh、rtree。處理完請刪除原始下載。

## 1. 標誌點（`tools/anthro/landmarks.py`）
每個標誌記錄取得方式：`bone`（量本體骨骼／器官網格）、`skin`（量本體皮膚）、`transfer`（本體沒有網格，用男性骨架比例套到本體座標）。男 126 個（bone 83、skin 37、transfer 6）；女 123 個（bone 67、skin 41、transfer 15）。

## 2. 經穴（`tools/anthro/engine.py`、`run_points.py`）
WHO 2008 骨度分寸：胸骨上窩→劍突胸骨連接 9 寸、劍突胸骨連接→肚臍 8 寸、肚臍→恥骨聯合 5 寸、兩乳頭（鎖骨中線）間 8 寸、背後正中→肩胛內緣 3 寸、兩乳突間 9 寸、四肢各段依關節標誌分寸。每穴以本站改寫的規則（`who_points_*.txt`）在本體網格上求點，再貼到皮膚外層。狀態與估計誤差見 ACCURACY_AUDIT.md。

## 3. 經絡線（`lines.py`）
相鄰 WHO 穴位之間沿皮膚的最短路徑，平滑後留在外層皮膚並沿法線抬高 2.5 mm。

## 4. 三焦
上下界取自本體網格：橫膈（男：橫膈網格；女：VH_F 無橫膈 → 肝頂）與肚臍平面，沿皮膚切出分區。

## 5. 男性跨體轉移（`patch_male_v2.py`）
BodyParts3D 沒有尾骨與 T12/L1 椎間盤。以兩點相似變換（尾骨：薦骨尖→岬軸；椎間盤：T12→L1 椎體中心）把女性網格搬到男性，並在資料與卡片標「跨體轉移」。ICP 會把尾骨對到薦骨尖上方，已棄用。

## 6. 我的視角（`self_guide.py`）
- 眼睛：鼻根高度下 1.0 cm；中線兩側 3.2 cm 處向後射線到臉部皮膚，再往內 1.2 cm 取平均（近似）。頭部在下巴最低點（menton）上方 4 mm 以上的皮膚於第一人稱時切除，讓視線能往下看。
- 觸摸標誌：骨性標誌沿 ±Z 投影到皮膚。
- 每個目標：器官＝網格頂點重心；脈輪＝網站畫的錨點（如意取兩腎中點）。皮膚點＝目標正前方（背側目標：正後方）的皮膚；深度＝皮膚點到目標的距離；以最近的觸摸標誌為起點，用上面分寸換算成寸與指（1 指≈¾ 寸）。
