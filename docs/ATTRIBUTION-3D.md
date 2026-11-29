# 3D 模型與分子結構出處

本專案的網格是為教學網站準備的衍生作品，不是臨床工具。

## BodyParts3D（男性人體）
> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

- 資料集：BodyParts3D 4.0，Database Center for Life Science（DBCLS）；授權 CC BY 4.0（https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html、https://creativecommons.org/licenses/by/4.0/）
- 文獻：Mitsuhashi N, et al. BodyParts3D: 3D structure database for anatomical concepts. *Nucleic Acids Res* 2009;37:D782–D785. doi:10.1093/nar/gkn613
- 改動：擷取指定構造；mm、Z-up → m、Y-up（x'=x/1000、y'=z/1000、z'=−y/1000）；合併同一構造的元件網格；減面；Meshopt + 量化壓縮。腦部小腦、中腦、橋腦、延腦由 PART-OF 樹加入。相對位置未改動。
- 尾骨與 T12/L1 椎間盤**不是** BodyParts3D 資料，是由下方 HRA 女性網格跨體轉移（見 CALIBRATION.md §5）。

## HuBMAP Human Reference Atlas（女性人體）
- 3D Reference Object Library，VH_F（Visible Human Female）united v1.10；授權 CC BY 4.0；https://humanatlas.io/3d-reference-library
- 文獻：Börner K, et al. Anatomical structures, cell types and biomarkers of the Human Reference Atlas. *Nat Cell Biol* 2021;23:1117–1128. doi:10.1038/s41556-021-00788-6
- 改動：只用 GLB 中需要的器官；一次整體剛體平移 [0, 0.71461, 0.15652] m；減面、Meshopt 壓縮。無縮放、無逐器官移動。

## 蛋白質與 DNA 結構（醫學動畫、微觀）
- RCSB Protein Data Bank 檔案為 CC0：4HHB（Fermi & Perutz, *J Mol Biol* 1984;175:159–174）、6AGF（Pan et al., *Science* 2018, eaau2486）、1BNA（Drew et al., *PNAS* 1981）、1AOI（Luger et al., *Nature* 1997）。改動：去除水分子與氫原子；6AGF、1AOI 只留主鏈原子以縮小檔案。
- 檢視器：3Dmol.js 2.5.5（BSD-3-Clause），延遲載入。套件內含一處 `eval`（字串回呼），本站未使用該功能。

## 微觀程式幾何
`src/three/micro/` 下的細胞、DNA、端粒等是本專案程式產生的示意幾何，不是實測模型。

## 未採用
- Z-Anatomy（CC BY-SA 4.0，且部分 NC 授權）、Open Anatomy（3D Slicer License）、NIH 腰椎模型（NC-ND）：授權不適合公開網站包，未使用。
