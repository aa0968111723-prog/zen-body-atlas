"""Ten-chakra guides: 怎麼找 / 專注位置 / 方法. Every line carries a source id and a source level.
Levels: 禪師開示 (master's own talk/quote) | 基金會整理 (foundation/editor-compiled) | 英論文 (2015 paper co-authored by the master)
        | 弟子轉述 | 本站對照 (our anatomical cross-reference on this model; cites an anatomy text) | 待確認 (gap)."""
import json
G = lambda t, s, lv: dict(t=t, s=s, lv=lv)
GAP = lambda t: dict(t=t, s=None, lv='待確認')
COMMON = [  # general focus method that applies to every chakra
  G('先選一個最舒服的禪坐姿勢坐好，合十禮敬，手結大圓滿印，以腹部呼吸調息，「吸十分，吐七分」，舌頂上顎。', 'zencosmos-easy-sit', '基金會整理'),
  G('閉上眼睛，嘗試去接觸自己的身體，不要從外界去專注。', 'zencosmos-hunpo-2026', '禪師開示'),
  G('要專注在脈輪的中心點，不是專注一大塊區域。', 'zencosmos-hunpo-2026', '禪師開示'),
  G('不是去「想」或「看」那個脈輪，而是去「接觸」它、和它貼在一起。', 'zencosmos-hunpo-2026', '禪師開示'),
  G('禪坐時保持身體不動，也要意念不動；精神與呼吸要同步合一。', 'keyuan-mingse', '基金會整理'),
]
GUIDES = {
 'mingse': dict(
   find=[G('正面：先找肚臍，從肚臍往身體裡面、往後方深入。不是肚臍皮膚表面。', 'zencosmos-kaiwu', '禪師開示'),
         G('也可以從腰的後面往前找；或由丹田往上、由明心（心臟中央）往下找到名色。', 'keyuan-mingse', '基金會整理'),
         G('本模型：肚臍為皮膚凹陷最深點；深度兩種說法分別畫成兩個候選點。', 'moore8', '本站對照')],
   focus=[G('「位於肚臍後方再深入進去」；名色是生命的源頭、母胎中生命起始之處。', 'zencosmos-kaiwu', '禪師開示'),
          G('深度說法一：肚臍後方約一寸三分。', 'zencosmos-easy-sit', '基金會整理'),
          G('深度說法二：肚臍後方約三指寬。', 'keyuan-mingse', '基金會整理'),
          GAP('兩種深度未見禪師本人給出統一數字，本站並列不合併。')],
   method=[G('調身調息後，先把注意力放在心臟去感受它，感應到了，再把全部的意念往下帶，貫注在名色輪上。', 'zencosmos-easy-sit', '基金會整理'),
           G('不可從肚臍直接導氣（會引起脹氣）；可由下而上（丹田）、由上而下（明心）、由後而前（腰後）三個方向把氣導到名色。', 'keyuan-mingse', '基金會整理'),
           G('名色呼吸：吸氣時往下吸到丹田，呼氣時往上到肚臍上面，氣在手掌大小的範圍內上下起伏。', 'keyuan-mingse', '基金會整理'),
           G('要從深呼吸到腹部呼吸，再到名色呼吸，練得純熟；不要求快，要求紮實。', 'keyuan-mingse', '基金會整理')]),
 'wushi': dict(
   find=[G('無始的位置在會陰（盆底，前後交界）。', 'zencosmos-hunpo-2026', '禪師開示'),
         G('無始位於腹部下方，但專注時往下腹部去找是不對的。', 'zencosmos-hunpo-2026', '禪師開示'),
         G('體會方式：站在高樓往下看，會覺得有個地方癢癢的、會緊張，那就是無始脈輪。', 'zencosmos-hunpo-2026', '禪師開示'),
         G('本模型：會陰取兩股之間軀幹最低點（男性陰囊後方、女性陰道口後方的皮膚中點）。', 'moore8', '本站對照')],
   focus=[G('「魄在會陰的部位，是十脈輪之中的無始脈輪」。', 'zencosmos-hunpo', '禪師開示')],
   method=[G('腦部保養的一種方法：先從無始開始，把能量經過脊椎神經，走督脈到腦部。', 'zencosmos-hunpo-2026', '禪師開示'),
           GAP('專注無始時的專屬呼吸法未找到公開原文；請依通用要領。')]),
 'wuming': dict(
   find=[G('「魂在脊椎骨下方，靠近腰骨附近」。', 'zencosmos-hunpo', '禪師開示'),
         G('本模型：以背面下腰段為範圍（L3 棘突以下至薦骨上緣）；髂嵴最高點約平 L4。不指定單一椎體。', 'moore8', '本站對照')],
   focus=[G('背面為主，脊柱下段、近腰骨（本站依原文「脊椎骨」判讀為背側）。', 'zencosmos-hunpo', '本站對照'),
          GAP('沒有椎體級的精確點；本站只畫區域括號，不標成某一節椎或尾閭穴。')],
   method=[GAP('專注無明的專屬方法未找到公開原文；請依通用要領。')]),
 'jixiang': dict(
   find=[GAP('找不到禪師原文的精確定位，本站不標點。'),
         G('2015 英論文附圖把吉祥畫在背面；由下而上次序放在無明與名色之間。', 'lo-huang-2015', '英論文'),
         G('科園會館的由下而上名單則為「無明、名色、吉祥」，兩種次序互相衝突。', 'keyuan-mingse', '基金會整理')],
   focus=[GAP('待確認：本站不在身上放點，也不用其他體系的位置補點。')],
   method=[GAP('專屬方法未找到公開原文；禪定模式只在清單中高亮。')]),
 'ruyi': dict(
   find=[G('英論文 Figure 6：RuYi (a pair inside the left and right kidneys)。', 'lo-huang-2015', '英論文'),
         G('弟子聽講後記為「腎臟（如意脈輪）」。', 'zencosmos-2023-witness', '弟子轉述'),
         G('本模型：左右腎位於背部第 12 肋附近、脊柱兩側，約 T12–L3；右腎略低。', 'os-25-3', '本站對照')],
   focus=[G('左右兩腎內各一點（一對）。', 'lo-huang-2015', '英論文'),
          GAP('尚未找到禪師中文講述稿的同一句，把握度低於會陰、心臟。')],
   method=[GAP('專屬方法未找到公開原文；請依通用要領。')]),
 'mingxin': dict(
   find=[G('明心的心，就是心臟。', 'zencosmos-hunpo-2026', '禪師開示'),
         G('禪師建議參考生理解剖圖，知道五臟六腑的位置。', 'zencosmos-hunpo-2026', '禪師開示'),
         G('本模型：心臟在胸骨後方、兩肺之間，約三分之二偏左；後方約 T5–T8。', 'os-19-1', '本站對照')],
   focus=[G('心臟中央（明心輪）。', 'zencosmos-easy-sit', '基金會整理'),
          G('要直接到心裡面，和明心脈輪貼在一起，而不是在外面「看」。', 'zencosmos-hunpo-2026', '禪師開示')],
   method=[G('先找到心臟，專注它，感覺它的熱能，再把這個熱能擴散到全身。', 'zencosmos-hunpo-2026', '禪師開示'),
           G('不是去「想」，而是去「感覺」這個心在哪裡。', 'zencosmos-hunpo-2026', '禪師開示')]),
 'erkong': dict(
   find=[GAP('器官未寫，找不到禪師原文的精確定位，本站不標點。'),
         G('英論文正面由上而下：禪心、法眼、二空、明心……相對高度在法眼與明心之間。', 'lo-huang-2015', '英論文')],
   focus=[GAP('待確認：不使用其他體系（例如喉輪）的位置補點。')],
   method=[GAP('專屬方法未找到公開原文。')]),
 'zhihui': dict(
   find=[G('智慧脈輪就是松果體。', 'zencosmos-hunpo-2026', '禪師開示'),
         G('本模型：松果體在顱內正中線、第三腦室後上方，是腦深部構造，不在眉心皮膚上。', 'os-17-7', '本站對照')],
   focus=[G('松果體（會產生褪黑激素）。', 'zencosmos-hunpo-2026', '禪師開示')],
   method=[G('入睡前可讓心神歸位在明心或智慧脈輪；歸位要放鬆，不是像專注那樣集中精神。', 'zencosmos-hunpo-2026', '禪師開示')]),
 'fayan': dict(
   find=[G('FaYan locates at hypothalamus（法眼位於下視丘）。', 'lo-huang-2015', '英論文'),
         G('同系統另有「腦下垂體」與「附近的下視丘及腦下垂體」寫法。', 'zencosmos-2023-witness', '弟子轉述'),
         G('本模型：下視丘在第三腦室底部；腦下垂體在其下方的蝶鞍。', 'os-17-3', '本站對照')],
   focus=[G('主點畫在下視丘（虛線），並列腦下垂體說法；兩者都不與禪心、智慧重疊。', 'lo-huang-2015', '英論文'),
          GAP('有爭議：未見禪師中文講述稿明確二選一。')],
   method=[GAP('專屬方法未找到公開原文；請依通用要領。')]),
 'chanxin': dict(
   find=[G('一般講百會穴，其實不是；百會穴是指頭蓋骨，禪心還要再深入到腦的中心點，也就是第三腦室。', 'zencosmos-qingjing', '禪師開示'),
         G('本模型：先找頭頂百會（GV20，虛線參考），再往下深入到兩側視丘之間的第三腦室。', 'os-13-3', '本站對照')],
   focus=[G('第三腦室（腦的中心點）。', 'zencosmos-qingjing', '禪師開示')],
   method=[G('禪心是很重要的脈輪，平常要多用；禪定時先用心、用元神清淨，再去接禪心脈輪。', 'zencosmos-hunpo-2026', '禪師開示')]),
}
SRC = {
  'zencosmos-2023-witness': dict(title='施青志〈印心禪法真修實證〉心得，禪天下 2023-05（弟子轉述）', url='https://www.zencosmos.com.tw/2023/05/chanwitness/41893/'),
  'moore8': dict(title='Moore KL, Dalley AF, Agur AMR. Clinically Oriented Anatomy, 8th ed., 2018', url=None),
}
json.dump(dict(common=COMMON, guides=GUIDES, extraSources=SRC,
               note='每行標示出處與層級；「待確認」表示尚未找到公開原文。學習用，非醫療建議。'),
          open('../../src/data/generated/guides.json', 'w'), ensure_ascii=False, indent=0)
n = sum(len(v[k]) for v in GUIDES.values() for k in v); g = sum(1 for v in GUIDES.values() for k in v for x in v[k] if x['lv'] == '待確認')
print('lines', n + len(COMMON), 'gaps', g)
