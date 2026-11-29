# 模型出處與授權

本目錄網格是為教學網站準備的衍生作品，不是臨床工具。

## BodyParts3D（人體皮膚與臟器）

必要標示（官方指定文句）：

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

- 資料集：BodyParts3D 4.0，Database Center for Life Science（DBCLS / NBDC）
- 授權：CC BY 4.0
- 授權頁：https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- 授權條文：https://creativecommons.org/licenses/by/4.0/
- 下載：https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- 來源檔：`partof_BP3D_4.0_obj_99.zip`（PART-OF 樹，99% 減面 OBJ）；脾臟取自 `isa_BP3D_4.0_obj_99.zip` 的 `FJ2561.obj`
- 文獻：Mitsuhashi N, Fujieda K, Tamura T, Kawamoto S, Takagi T, Okubo K. BodyParts3D: 3D structure database for anatomical concepts. *Nucleic Acids Research* 2009;37(Database issue):D782–D785. https://doi.org/10.1093/nar/gkn613

改動說明：只擷取指定臟器與皮膚網格；座標由毫米、Z 軸向上改為公尺、Y 軸向上（x'=x/1000，y'=z/1000，z'=-y/1000）；以二次誤差減面到網頁可用的三角形預算；合併同一器官的 ELEMENT 網格；寫入簡易 PBR 材質；再以 glTF-Transform 做 Meshopt 或 Draco 壓縮。解剖相對位置保留。

授權說明：官方資料庫授權已於 2025-02-27 更新為 CC BY 4.0。NBDC 於 2026-11-26 公告，部分 OBJ 檔頭仍寫 CC BY-SA 2.1 Japan，但目前有效授權是 CC BY 4.0。本專案依官方有效授權標示。

這是成人男性參考模型（TARO），不是女性全身圖譜，也不能當診斷工具。

## 微觀模型（細胞、DNA、端粒）

`micro/cell.glb`、`micro/dna_helix.glb`、`micro/telomere.glb` 與 `src/proceduralMicro.js` 都是本專案程式產生的示意幾何，沒有使用付費或第三方網格，可當 CC0 使用。它們不是實測分子或組織切片模型。

## 未採用、但評估過的來源

- Z-Anatomy（CC BY-SA 4.0，衍生自 BodyParts3D）：ShareAlike 會要求衍生作品同樣以 CC BY-SA 釋出；且腎臟（Lissie Cowley, CC BY-NC 4.0）與內耳（University of Dundee, CC BY-NC-SA 4.0）不得用於可公開、授權需乾淨的網站包。本包沒有使用 Z-Anatomy 網格。
- HuBMAP / Human Reference Atlas 3D organs：多數為 CC BY 4.0，已是 GLB，但各器官座標獨立，要再對位才能放進同一具身體。日後可補甲狀腺等 BodyParts3D 沒有的構造。
- Open Anatomy Project：3D Slicer License Part B，不同受試者、檔案偏重，不適合作為單一全身網頁模型。
- Sketchfab、NIH 3D 其他條目：授權依單件而異，沒有整包採用。
