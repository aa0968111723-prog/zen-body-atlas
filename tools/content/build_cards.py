"""Structure cards: TA2 Latin + English, 繁中 from 國家教育研究院 樂詞網 open data (醫學名詞 / 人體解剖學),
textbook location (vertebral level / landmarks) with citations.  Output: src/data/generated/cards.json"""
import json, sys
sys.path.insert(0, '../terms'); import os; os.chdir('../terms')
from naer_index import look
os.chdir('../content')

OS = 'https://openstax.org/books/anatomy-and-physiology-2e/pages/'
SOURCES = {
  'ta2': dict(title='FIPAT. Terminologia Anatomica, 2nd ed. (TA2), 2019 — TA2 Viewer', url='https://ta2viewer.openanatomy.org/'),
  'naer': dict(title='國家教育研究院 樂詞網 學術名詞開放資料（醫學名詞、人體解剖學；ODS 下載 2023/2026 版）', url='https://terms.naer.edu.tw/download/'),
  'grays42': dict(title="Standring S (ed.). Gray's Anatomy: The Anatomical Basis of Clinical Practice, 42nd ed. Elsevier, 2021", url=None),
  'moore8': dict(title='Moore KL, Dalley AF, Agur AMR. Clinically Oriented Anatomy, 8th ed. Wolters Kluwer, 2018', url=None),
  'os-7-3': dict(title='OpenStax A&P 2e, 7.3 The Vertebral Column', url=OS + '7-3-the-vertebral-column'),
  'os-7-2': dict(title='OpenStax A&P 2e, 7.2 The Skull', url=OS + '7-2-the-skull'),
  'os-7-4': dict(title='OpenStax A&P 2e, 7.4 The Thoracic Cage', url=OS + '7-4-the-thoracic-cage'),
  'os-8-2': dict(title='OpenStax A&P 2e, 8.2 Bones of the Upper Limb', url=OS + '8-2-bones-of-the-upper-limb'),
  'os-8-3': dict(title='OpenStax A&P 2e, 8.3 The Pelvic Girdle and Pelvis', url=OS + '8-3-the-pelvic-girdle-and-pelvis'),
  'os-8-4': dict(title='OpenStax A&P 2e, 8.4 Bones of the Lower Limb', url=OS + '8-4-bones-of-the-lower-limb'),
  'os-13-2': dict(title='OpenStax A&P 2e, 13.2 The Central Nervous System', url=OS + '13-2-the-central-nervous-system'),
  'os-13-3': dict(title='OpenStax A&P 2e, 13.3 Circulation and the Central Nervous System', url=OS + '13-3-circulation-and-the-central-nervous-system'),
  'os-13-4': dict(title='OpenStax A&P 2e, 13.4 The Peripheral Nervous System', url=OS + '13-4-the-peripheral-nervous-system'),
  'os-17-3': dict(title='OpenStax A&P 2e, 17.3 The Pituitary Gland and Hypothalamus', url=OS + '17-3-the-pituitary-gland-and-hypothalamus'),
  'os-17-6': dict(title='OpenStax A&P 2e, 17.6 The Adrenal Glands', url=OS + '17-6-the-adrenal-glands'),
  'os-17-7': dict(title='OpenStax A&P 2e, 17.7 The Pineal Gland', url=OS + '17-7-the-pineal-gland'),
  'os-19-1': dict(title='OpenStax A&P 2e, 19.1 Heart Anatomy', url=OS + '19-1-heart-anatomy'),
  'os-20-5': dict(title='OpenStax A&P 2e, 20.5 Circulatory Pathways', url=OS + '20-5-circulatory-pathways'),
  'os-21-1': dict(title='OpenStax A&P 2e, 21.1 Anatomy of the Lymphatic and Immune Systems', url=OS + '21-1-anatomy-of-the-lymphatic-and-immune-systems'),
  'os-22-1': dict(title='OpenStax A&P 2e, 22.1 Organs and Structures of the Respiratory System', url=OS + '22-1-organs-and-structures-of-the-respiratory-system'),
  'os-22-2': dict(title='OpenStax A&P 2e, 22.2 The Lungs', url=OS + '22-2-the-lungs'),
  'os-23-3': dict(title='OpenStax A&P 2e, 23.3 The Mouth, Pharynx, and Esophagus', url=OS + '23-3-the-mouth-pharynx-and-esophagus'),
  'os-23-4': dict(title='OpenStax A&P 2e, 23.4 The Stomach', url=OS + '23-4-the-stomach'),
  'os-23-5': dict(title='OpenStax A&P 2e, 23.5 The Small and Large Intestines', url=OS + '23-5-the-small-and-large-intestines'),
  'os-23-6': dict(title='OpenStax A&P 2e, 23.6 Accessory Organs in Digestion', url=OS + '23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder'),
  'os-25-2': dict(title='OpenStax A&P 2e, 25.2 Gross Anatomy of Urine Transport', url=OS + '25-2-gross-anatomy-of-urine-transport'),
  'os-25-3': dict(title='OpenStax A&P 2e, 25.3 Gross Anatomy of the Kidney', url=OS + '25-3-gross-anatomy-of-the-kidney'),
  'os-27-1': dict(title='OpenStax A&P 2e, 27.1 Anatomy and Physiology of the Testicular Reproductive System', url=OS + '27-1-anatomy-and-physiology-of-the-testicular-reproductive-system'),
  'os-27-2': dict(title='OpenStax A&P 2e, 27.2 Anatomy and Physiology of the Ovarian Reproductive System', url=OS + '27-2-anatomy-and-physiology-of-the-ovarian-reproductive-system'),
  'bp3d': dict(title='BodyParts3D (DBCLS), CC BY 4.0 — 男性模型來源', url='https://dbarchive.biosciencedbc.jp/en/bodyparts3d/'),
  'hra': dict(title='HuBMAP Human Reference Atlas, 3D Reference Organs (VH_F), CC BY 4.0 — 女性模型來源', url='https://humanatlas.io/3d-reference-library'),
}
# key: (TA2 Latin, English, [NAER lookup names], layer, location text, sources)
S = {
 'heart': ('Cor', 'Heart', ['heart', 'Cor'], 'core', '中縱隔、兩肺之間，約三分之二在正中線左側。後方約對 T5–T8 椎體；心尖常在左第 5 肋間、鎖骨中線內側。', ['os-19-1', 'moore8']),
 'liver': ('Hepar', 'Liver', ['liver', 'Hepar'], 'core', '右季肋區為主，橫膈下方。上界（肝頂）約平右第 5 肋／T8–T9 椎；下緣大致沿右肋弓。', ['os-23-6', 'moore8']),
 'spleen': ('Splen', 'Spleen', ['spleen', 'Splen', 'Lien'], 'core', '左季肋區，長軸沿第 9–11 肋；正常時在肋弓下摸不到。', ['moore8', 'grays42']),
 'left_lung': ('Pulmo sinister', 'Left lung', ['lung', 'Pulmo'], 'core', '兩葉，前緣有心切跡。肺尖高出鎖骨內 1/3 上方約 2–3 cm；平靜呼吸時下緣：鎖骨中線第 6 肋、腋中線第 8 肋、後方約 T10。', ['os-22-2', 'moore8']),
 'right_lung': ('Pulmo dexter', 'Right lung', ['lung', 'Pulmo'], 'core', '三葉。肺尖高出鎖骨內 1/3 上方約 2–3 cm；平靜呼吸時下緣：鎖骨中線第 6 肋、腋中線第 8 肋、後方約 T10。', ['os-22-2', 'moore8']),
 'left_kidney': ('Ren sinister', 'Left kidney', ['kidney', 'Ren'], 'core', '腹膜後，約 T12–L3；腎門約平 L1（幽門平面）。左腎通常比右腎高約 1–2 cm。', ['os-25-3', 'moore8']),
 'right_kidney': ('Ren dexter', 'Right kidney', ['kidney', 'Ren'], 'core', '腹膜後，約 T12–L3；因肝臟在上，右腎通常較左腎低約 1–2 cm。', ['os-25-3', 'moore8']),
 'left_adrenal': ('Glandula suprarenalis sinistra', 'Left suprarenal gland', ['suprarenal gland', 'adrenal gland', 'Glandula suprarenalis'], 'core', '左腎上極內側，呈半月形；約平 T11–T12。', ['os-17-6', 'moore8']),
 'right_adrenal': ('Glandula suprarenalis dextra', 'Right suprarenal gland', ['suprarenal gland', 'adrenal gland', 'Glandula suprarenalis'], 'core', '右腎上極，呈錐形，緊貼下腔靜脈後方；約平 T11–T12。', ['os-17-6', 'moore8']),
 'stomach': ('Gaster', 'Stomach', ['stomach', 'Gaster', 'Ventriculus'], 'core', '左上腹。賁門約平 T11（正中線左側）；幽門約平 L1（幽門平面）。位置隨充盈與姿勢改變。', ['os-23-4', 'moore8']),
 'gallbladder': ('Vesica biliaris', 'Gallbladder', ['gallbladder', 'Vesica fellea', 'gall bladder'], 'core', '肝臟臟面的膽囊窩；膽囊底體表投影在右第 9 肋軟骨尖、鎖骨中線與肋弓交點附近。', ['os-23-6', 'moore8']),
 'pancreas': ('Pancreas', 'Pancreas', ['pancreas'], 'core', '腹膜後，橫跨 L1–L2（幽門平面附近）；胰頭在十二指腸 C 形彎內，胰尾伸向脾門。', ['os-23-6', 'moore8']),
 'small_intestine': ('Intestinum tenue', 'Small intestine', ['small intestine', 'Intestinum tenue'], 'core', '十二指腸約 L1–L3 環繞胰頭；空腸多在左上中腹，迴腸多在右下腹與盆腔。', ['os-23-5', 'moore8']),
 'large_intestine': ('Intestinum crassum', 'Large intestine', ['large intestine', 'Intestinum crassum'], 'core', '盲腸在右髂窩，升結腸、橫結腸、降結腸、乙狀結腸框住小腸；直腸約自 S3 起。模型含直腸。', ['os-23-5', 'moore8']),
 'appendix': ('Appendix vermiformis', 'Vermiform appendix', ['vermiform appendix', 'Appendix vermiformis'], 'core', '盲腸後內側；闌尾根部體表常取麥氏點（髂前上棘至臍連線外 1/3）。尖端位置變異大。', ['os-23-5', 'moore8']),
 'bladder': ('Vesica urinaria', 'Urinary bladder', ['urinary bladder', 'Vesica urinaria'], 'core', '空虛時位於骨盆內、恥骨聯合後方；充盈時可升入腹腔。', ['os-25-2', 'moore8']),
 'brain': ('Encephalon', 'Brain', ['brain', 'Encephalon'], 'core', '顱腔內。模型為整體腦表面；深部結構見神經圖層。', ['os-13-2']),
 'thymus': ('Thymus', 'Thymus', ['thymus'], 'core', '前上縱隔、胸骨柄後方；青春期後逐漸萎縮（胸腺退化，OpenStax 21.1）。', ['os-21-1', 'moore8']),
 'esophagus': ('Oesophagus', 'Oesophagus', ['esophagus', 'oesophagus', 'Oesophagus'], 'core', '起於 C6（環狀軟骨下緣）接咽，於 T10 穿過橫膈食道裂孔，約 T11 接賁門。', ['os-23-3', 'moore8']),
 'trachea': ('Trachea', 'Trachea', ['trachea'], 'core', '起於 C6（環狀軟骨下緣），於胸骨角平面（約 T4–T5）分成左右主支氣管（氣管隆嵴）。', ['os-22-1', 'moore8']),
 'prostate': ('Prostata', 'Prostate', ['prostate', 'prostate gland', 'Prostata'], 'core', '膀胱頸下方、恥骨聯合後方，環繞尿道前列腺部；後方鄰直腸。', ['os-27-1', 'moore8']),
 'skin': ('Cutis', 'Skin', ['skin', 'Cutis'], 'core', '體表。', ['os-13-2']),
 # neuro
 'pineal': ('Glandula pinealis', 'Pineal gland', ['pineal body', 'Corpus pineale', 'pineal gland'], 'neuro', '正中線、第三腦室後壁上方，位於上丘上方；分泌褪黑激素。', ['os-17-7', 'grays42']),
 'pituitary': ('Hypophysis', 'Pituitary gland', ['hypophysis', 'pituitary gland', 'Hypophysis'], 'neuro', '蝶骨蝶鞍的垂體窩內，以漏斗柄連到下視丘。', ['os-17-3', 'grays42']),
 'hypothalamus': ('Hypothalamus', 'Hypothalamus', ['hypothalamus'], 'neuro', '位於視丘下方，構成第三腦室的底與下外側壁；經漏斗連到腦下垂體。', ['os-17-3', 'grays42']),
 'third_ventricle': ('Ventriculus tertius', 'Third ventricle', ['third ventricle', 'Ventriculus tertius'], 'neuro', '正中線上、兩側視丘之間的狹窄腔隙；經室間孔通側腦室，經中腦導水管通第四腦室。', ['os-13-3', 'grays42']),
 'lateral_ventricle_left': ('Ventriculus lateralis', 'Lateral ventricle (left)', ['lateral ventricle', 'Ventriculus lateralis'], 'neuro', '左大腦半球內的 C 形腦室。', ['os-13-3']),
 'lateral_ventricle_right': ('Ventriculus lateralis', 'Lateral ventricle (right)', ['lateral ventricle', 'Ventriculus lateralis'], 'neuro', '右大腦半球內的 C 形腦室。', ['os-13-3']),
 'fourth_ventricle': ('Ventriculus quartus', 'Fourth ventricle', ['fourth ventricle', 'Ventriculus quartus'], 'neuro', '橋腦、延腦背側與小腦之間；向下續為脊髓中央管。', ['os-13-3']),
 'cerebral_aqueduct': ('Aqueductus mesencephali', 'Aqueduct of midbrain', ['cerebral aqueduct', 'Aqueductus cerebri', 'aqueduct of Sylvius'], 'neuro', '穿過中腦，連接第三與第四腦室。', ['os-13-3']),
 'spinal_cord': ('Medulla spinalis', 'Spinal cord', ['spinal cord', 'Medulla spinalis'], 'neuro', '自枕骨大孔起，成人脊髓圓錐約止於 L1–L2 椎間；以下為馬尾。BodyParts3D 男性網格只有上頸段，其餘節段依椎管推導。', ['os-13-2', 'grays42']),
 # vessels & airway
 'aorta': ('Aorta', 'Aorta', ['aorta'], 'vessels', '升主動脈出左心室；主動脈弓約在胸骨角（T4–T5）平面；於 T12 穿橫膈主動脈裂孔；約 L4 分成左右髂總動脈。', ['os-20-5', 'moore8']),
 'superior_vena_cava': ('Vena cava superior', 'Superior vena cava', ['superior vena cava', 'Vena cava superior'], 'vessels', '在右第 1 肋軟骨後方由左右頭臂靜脈匯成，約在右第 3 肋軟骨平面進入右心房。', ['os-20-5', 'moore8']),
 'inferior_vena_cava': ('Vena cava inferior', 'Inferior vena cava', ['inferior vena cava', 'Vena cava inferior', 'vena cava'], 'vessels', '約 L5 由左右髂總靜脈匯成，沿脊柱右前方上行，於 T8 穿橫膈腔靜脈孔，入右心房。', ['os-20-5', 'moore8']),
 'pulmonary_trunk': ('Truncus pulmonalis', 'Pulmonary trunk', ['pulmonary trunk', 'Truncus pulmonalis'], 'vessels', '出右心室，在主動脈弓凹面下方（約 T5–T6）分成左右肺動脈。', ['os-20-5', 'moore8']),
 'common_carotid_left': ('Arteria carotis communis sinistra', 'Left common carotid artery', ['common carotid artery', 'Arteria carotis communis', 'A. carotis communis'], 'vessels', '直接起自主動脈弓，沿氣管左側上行，約在甲狀軟骨上緣（C3–C4）分成內、外頸動脈。', ['os-20-5', 'moore8']),
 'subclavian_left': ('Arteria subclavia sinistra', 'Left subclavian artery', ['subclavian artery', 'Arteria subclavia'], 'vessels', '直接起自主動脈弓，越過第 1 肋外緣後續為腋動脈。', ['os-20-5', 'moore8']),
 'diaphragm': ('Diaphragma', 'Diaphragm', ['diaphragm', 'Diaphragma'], 'vessels', '呼氣末右穹頂約達第 5 肋、左穹頂約第 5 肋間；腔靜脈孔 T8、食道裂孔 T10、主動脈裂孔 T12。', ['moore8', 'grays42']),
 'hyoid': ('Os hyoideum', 'Hyoid bone', ['hyoid bone', 'Os hyoideum'], 'vessels', '頸前、下頜骨下方，約平 C3。', ['moore8']),
 'thyroid_cartilage': ('Cartilago thyroidea', 'Thyroid cartilage', ['thyroid cartilage', 'Cartilago thyroidea', 'Cartilago thyreoides'], 'vessels', '喉的最大軟骨，喉結；約平 C4–C5。', ['os-22-1', 'moore8']),
 'cricoid_cartilage': ('Cartilago cricoidea', 'Cricoid cartilage', ['cricoid cartilage', 'Cartilago cricoidea', 'Cartilago cricoides'], 'vessels', '喉最下方的完整環狀軟骨，約平 C6；其下接氣管。', ['os-22-1', 'moore8']),
 'larynx': ('Larynx', 'Larynx', ['larynx'], 'vessels', '頸前，約 C3–C6。', ['os-22-1', 'moore8']),
 'bronchus_left': ('Bronchus principalis sinister', 'Left main bronchus', ['bronchus', 'Bronchus'], 'vessels', '自氣管隆嵴（約 T4–T5）斜向左下，較右側細長而水平。', ['os-22-1']),
 'bronchus_right': ('Bronchus principalis dexter', 'Right main bronchus', ['bronchus', 'Bronchus'], 'vessels', '自氣管隆嵴（約 T4–T5）向右下，較左側短、寬、陡。', ['os-22-1']),
 'bronchi': ('Bronchi principales', 'Main bronchi', ['bronchus', 'Bronchus'], 'vessels', '自氣管隆嵴（約 T4–T5）分成左右主支氣管。', ['os-22-1']),
 # reproductive
 'testis_left': ('Testis sinister', 'Left testis', ['testis', 'Testis'], 'repro', '陰囊內；左側通常略低。', ['os-27-1']),
 'testis_right': ('Testis dexter', 'Right testis', ['testis', 'Testis'], 'repro', '陰囊內。', ['os-27-1']),
 'corpus_cavernosum': ('Corpus cavernosum penis', 'Corpus cavernosum of penis', ['corpus cavernosum', 'Corpus cavernosum penis', 'corpus cavernosum penis'], 'repro', '陰莖背側成對的勃起組織。', ['os-27-1']),
 'corpus_spongiosum': ('Corpus spongiosum penis', 'Corpus spongiosum of penis', ['corpus spongiosum', 'Corpus spongiosum penis', 'Corpus spongiosum urethrae', 'Corpus spongiosumurethræ'], 'repro', '陰莖腹側包住尿道海綿體部的勃起組織，遠端擴大為龜頭。', ['os-27-1']),
 'uterus': ('Uterus', 'Uterus', ['uterus'], 'repro', '盆腔內，膀胱與直腸之間；通常前傾前屈。', ['os-27-2', 'moore8']),
 'ovary_left': ('Ovarium sinistrum', 'Left ovary', ['ovary', 'Ovarium'], 'repro', '盆腔側壁的卵巢窩，以卵巢韌帶連子宮。', ['os-27-2', 'moore8']),
 'ovary_right': ('Ovarium dextrum', 'Right ovary', ['ovary', 'Ovarium'], 'repro', '盆腔側壁的卵巢窩，以卵巢韌帶連子宮。', ['os-27-2', 'moore8']),
 'fallopian_tube_left': ('Tuba uterina sinistra', 'Left uterine tube', ['uterine tube', 'Tuba uterina', 'fallopian tube', 'oviduct'], 'repro', '約 10 cm，位於子宮闊韌帶上緣，從子宮角伸向卵巢。', ['os-27-2', 'moore8']),
 'fallopian_tube_right': ('Tuba uterina dextra', 'Right uterine tube', ['uterine tube', 'Tuba uterina', 'fallopian tube', 'oviduct'], 'repro', '約 10 cm，位於子宮闊韌帶上緣，從子宮角伸向卵巢。', ['os-27-2', 'moore8']),
 'vagina': ('Vagina', 'Vagina', ['vagina'], 'repro', '自子宮頸延伸到陰道前庭；前方為膀胱與尿道，後方為直腸。', ['os-27-2', 'moore8']),
 'mammary_left': ('Glandula mammaria sinistra', 'Left mammary gland', ['mammary gland', 'Glandula mammaria', 'Mamma'], 'repro', '胸大肌筋膜前方；垂直約第 2–6 肋，水平自胸骨外緣到腋中線。', ['moore8']),
 'mammary_right': ('Glandula mammaria dextra', 'Right mammary gland', ['mammary gland', 'Glandula mammaria', 'Mamma'], 'repro', '胸大肌筋膜前方；垂直約第 2–6 肋，水平自胸骨外緣到腋中線。', ['moore8']),
 # skeleton
 'sternum': ('Sternum', 'Sternum', ['sternum'], 'skeleton', '胸骨柄上緣頸靜脈切跡約平 T2–T3；胸骨角平 T4–T5；劍胸結合約平 T9。', ['os-7-4', 'moore8']),
 'skull': ('Cranium', 'Skull', ['skull', 'Cranium'], 'skeleton', '腦顱與面顱（不含下頜骨）。', ['os-7-2']),
 'mandible': ('Mandibula', 'Mandible', ['mandible', 'Mandibula'], 'skeleton', '下頜骨，唯一可活動的顱骨。', ['os-7-2']),
 'clavicle_left': ('Clavicula', 'Clavicle', ['clavicle', 'Clavicula'], 'skeleton', '連接胸骨柄與肩峰。', ['os-8-2']),
 'clavicle_right': ('Clavicula', 'Clavicle', ['clavicle', 'Clavicula'], 'skeleton', '連接胸骨柄與肩峰。', ['os-8-2']),
 'scapula_left': ('Scapula', 'Scapula', ['scapula'], 'skeleton', '上角約平 T2，肩胛岡內端約平 T3，下角約平 T7（雙臂自然下垂時）。', ['os-8-2', 'moore8']),
 'scapula_right': ('Scapula', 'Scapula', ['scapula'], 'skeleton', '上角約平 T2，肩胛岡內端約平 T3，下角約平 T7（雙臂自然下垂時）。', ['os-8-2', 'moore8']),
 'humerus_left': ('Humerus', 'Humerus', ['humerus', 'humeral bone'], 'skeleton', '上臂骨。', ['os-8-2']), 'humerus_right': ('Humerus', 'Humerus', ['humerus', 'humeral bone'], 'skeleton', '上臂骨。', ['os-8-2']),
 'radius_left': ('Radius', 'Radius', ['radius'], 'skeleton', '前臂外側（拇指側）。', ['os-8-2']), 'radius_right': ('Radius', 'Radius', ['radius'], 'skeleton', '前臂外側（拇指側）。', ['os-8-2']),
 'ulna_left': ('Ulna', 'Ulna', ['ulna'], 'skeleton', '前臂內側（小指側）。', ['os-8-2']), 'ulna_right': ('Ulna', 'Ulna', ['ulna'], 'skeleton', '前臂內側（小指側）。', ['os-8-2']),
 'bones_hand_left': ('Ossa manus', 'Bones of hand', ['Ossa manus', 'manus'], 'skeleton', '腕骨、掌骨、指骨。', ['os-8-2']), 'bones_hand_right': ('Ossa manus', 'Bones of hand', ['Ossa manus', 'manus'], 'skeleton', '腕骨、掌骨、指骨。', ['os-8-2']),
 'ribs_left': ('Costae', 'Ribs', ['rib', 'Costa', 'Costae'], 'skeleton', '12 對；BodyParts3D 網格不含肋軟骨。', ['os-7-4']), 'ribs_right': ('Costae', 'Ribs', ['rib', 'Costa', 'Costae'], 'skeleton', '12 對；BodyParts3D 網格不含肋軟骨。', ['os-7-4']),
 'hip_left': ('Os coxae', 'Hip bone', ['hip bone', 'Os coxae', 'hipbone'], 'skeleton', '髂骨、坐骨、恥骨癒合而成；髂嵴最高點約平 L4（棘突間）。', ['os-8-3', 'moore8']),
 'hip_right': ('Os coxae', 'Hip bone', ['hip bone', 'Os coxae', 'hipbone'], 'skeleton', '髂骨、坐骨、恥骨癒合而成；髂嵴最高點約平 L4（棘突間）。', ['os-8-3', 'moore8']),
 'hip_bones': ('Ilium', 'Ilium (HRA VH_F)', ['ilium', 'Os ilium'], 'skeleton', 'HRA 女性網格只有髂骨（無坐骨、恥骨）；髂嵴最高點約平 L4。', ['os-8-3', 'moore8']),
 'femur_left': ('Femur', 'Femur', ['femur'], 'skeleton', '大腿骨，人體最長的骨。', ['os-8-4']), 'femur_right': ('Femur', 'Femur', ['femur'], 'skeleton', '大腿骨，人體最長的骨。', ['os-8-4']),
 'patella_left': ('Patella', 'Patella', ['patella'], 'skeleton', '股四頭肌腱內的種子骨。', ['os-8-4']), 'patella_right': ('Patella', 'Patella', ['patella'], 'skeleton', '股四頭肌腱內的種子骨。', ['os-8-4']),
 'tibia_left': ('Tibia', 'Tibia', ['tibia'], 'skeleton', '小腿內側承重骨。', ['os-8-4']), 'tibia_right': ('Tibia', 'Tibia', ['tibia'], 'skeleton', '小腿內側承重骨。', ['os-8-4']),
 'fibula_left': ('Fibula', 'Fibula', ['fibula'], 'skeleton', '小腿外側細骨。', ['os-8-4']), 'fibula_right': ('Fibula', 'Fibula', ['fibula'], 'skeleton', '小腿外側細骨。', ['os-8-4']),
 'bones_foot_left': ('Ossa pedis', 'Bones of foot', ['Ossa pedis', 'pes'], 'skeleton', '跗骨、蹠骨、趾骨。', ['os-8-4']), 'bones_foot_right': ('Ossa pedis', 'Bones of foot', ['Ossa pedis', 'pes'], 'skeleton', '跗骨、蹠骨、趾骨。', ['os-8-4']),
 'cerebellum': ('Cerebellum', 'Cerebellum', ['cerebellum', 'Cerebellum'], 'neuro', '位於顱後窩、大腦枕葉下方，經小腦腳連到腦幹；參與動作協調與平衡。', ['os-13-2', 'grays42']),
 'midbrain': ('Mesencephalon', 'Midbrain', ['midbrain', 'mesencephalon', 'Mesencephalon'], 'neuro', '腦幹最上段，介於間腦與橋腦之間；中腦導水管穿過其中。', ['os-13-2', 'grays42']),
 'pons': ('Pons', 'Pons', ['pons', 'Pons'], 'neuro', '腦幹中段，位於中腦與延腦之間、小腦前方。', ['os-13-2', 'grays42']),
 'medulla_oblongata': ('Medulla oblongata', 'Medulla oblongata', ['medulla oblongata', 'Medulla oblongata'], 'neuro', '腦幹最下段，在枕骨大孔處續為脊髓；含調節呼吸、心跳的中樞。', ['os-13-2', 'grays42']),
 'sacrum': ('Os sacrum', 'Sacrum', ['sacrum', 'Os sacrum'], 'spine', '五節薦椎癒合；髂後上棘約平 S2。', ['os-7-3', 'moore8']),
 'coccyx': ('Os coccygis', 'Coccyx', ['coccyx', 'Os coccygis', 'coccygeal bone'], 'spine', '3–5 節尾椎癒合，位於薦骨下端。', ['os-7-3']),
}
# display term (Taiwan clinical usage); NAER hits are listed beside it so the reader can check
ZH = dict(heart='心臟', liver='肝臟', spleen='脾臟', left_lung='左肺', right_lung='右肺', left_kidney='左腎', right_kidney='右腎', left_adrenal='左腎上腺', right_adrenal='右腎上腺',
  stomach='胃', gallbladder='膽囊', pancreas='胰臟', small_intestine='小腸', large_intestine='大腸', appendix='闌尾', bladder='膀胱', brain='腦', thymus='胸腺', esophagus='食道（食管）', trachea='氣管',
  prostate='攝護腺（前列腺）', skin='皮膚', pineal='松果體', pituitary='腦下垂體', hypothalamus='下視丘', third_ventricle='第三腦室', lateral_ventricle_left='左側腦室', lateral_ventricle_right='右側腦室',
  fourth_ventricle='第四腦室', cerebral_aqueduct='中腦導水管（大腦導水管）', spinal_cord='脊髓', aorta='主動脈', superior_vena_cava='上腔靜脈', inferior_vena_cava='下腔靜脈', pulmonary_trunk='肺動脈幹',
  common_carotid_left='左頸總動脈', subclavian_left='左鎖骨下動脈', diaphragm='橫膈', hyoid='舌骨', thyroid_cartilage='甲狀軟骨', cricoid_cartilage='環狀軟骨', larynx='喉', bronchus_left='左主支氣管',
  bronchus_right='右主支氣管', bronchi='主支氣管', testis_left='左睪丸', testis_right='右睪丸', corpus_cavernosum='陰莖海綿體', corpus_spongiosum='尿道海綿體', uterus='子宮', ovary_left='左卵巢', ovary_right='右卵巢',
  fallopian_tube_left='左輸卵管', fallopian_tube_right='右輸卵管', vagina='陰道', mammary_left='左乳房（乳腺）', mammary_right='右乳房（乳腺）', sternum='胸骨', skull='顱骨', mandible='下頜骨', clavicle_left='左鎖骨', clavicle_right='右鎖骨',
  scapula_left='左肩胛骨', scapula_right='右肩胛骨', humerus_left='左肱骨', humerus_right='右肱骨', radius_left='左橈骨', radius_right='右橈骨', ulna_left='左尺骨', ulna_right='右尺骨', bones_hand_left='左手骨', bones_hand_right='右手骨',
  ribs_left='左肋骨', ribs_right='右肋骨', hip_left='左髖骨', hip_right='右髖骨', hip_bones='髂骨（左右）', femur_left='左股骨', femur_right='右股骨', patella_left='左髕骨', patella_right='右髕骨', tibia_left='左脛骨', tibia_right='右脛骨',
  cerebellum='小腦', midbrain='中腦', pons='橋腦', medulla_oblongata='延腦（延髓）', fibula_left='左腓骨', fibula_right='右腓骨', bones_foot_left='左足骨', bones_foot_right='右足骨', sacrum='薦骨', coccyx='尾骨')
VERT = {}
LAND = {  # surface/level landmarks (Moore 8e Table 'vertebral levels'; Gray's 42e)
  'C2': '齒突與寰椎形成寰樞關節', 'C3': '舌骨約平 C3', 'C4': '甲狀軟骨上緣（頸總動脈分叉）約 C3–C4', 'C6': '環狀軟骨約平 C6（咽→食道、喉→氣管）',
  'C7': '隆椎：低頭時最突出的棘突', 'T2': '頸靜脈切跡約平 T2–T3；肩胛上角約平 T2', 'T3': '肩胛岡內端約平 T3', 'T4': '胸骨角約平 T4–T5（氣管分叉、主動脈弓起止）',
  'T7': '肩胛下角約平 T7', 'T8': '下腔靜脈穿橫膈約 T8', 'T9': '劍胸結合約平 T9', 'T10': '食道穿橫膈約 T10', 'T12': '主動脈穿橫膈約 T12',
  'L1': '幽門平面約 L1（幽門、胰頸、腎門）；成人脊髓圓錐約止於 L1–L2', 'L3': '肋下平面約 L3', 'L4': '髂嵴最高點（Jacoby 線）約 L4；主動脈分叉約 L4', 'L5': '下腔靜脈起始約 L5',
}
def vname(l):
    r, n = l[0], int(l[1:])
    if l == 'C1': return ('Atlas', 'Atlas (C1)', '寰椎（第 1 頸椎）')
    if l == 'C2': return ('Axis', 'Axis (C2)', '樞椎（第 2 頸椎）')
    if l == 'C7': return ('Vertebra prominens', 'Vertebra prominens (C7)', '隆椎（第 7 頸椎）')
    reg = {'C': ('cervicalis', 'cervical', '頸椎'), 'T': ('thoracica', 'thoracic', '胸椎'), 'L': ('lumbalis', 'lumbar', '腰椎')}[r]
    return (f'Vertebra {reg[0]} {n}', f'{reg[1].capitalize()} vertebra {n} ({l})', f'第 {n} {reg[2]}')
REGION_DESC = {'C': '頸椎：有橫突孔（椎動脈通過，C7 常無）、棘突短且多分叉。', 'T': '胸椎：椎體與橫突有肋凹接肋骨，棘突長而下斜。', 'L': '腰椎：椎體最大、無肋凹與橫突孔，棘突寬短呈斧形。'}
LEVELS = [f'C{i}' for i in range(1, 8)] + [f'T{i}' for i in range(1, 13)] + [f'L{i}' for i in range(1, 7)]
for l in LEVELS:
    la, en, zh = vname(l)
    nerve = (f'C{int(l[1:])} 脊神經在 {l} 上方穿出（頸神經在同序數椎骨上方）' + ('；C8 在 C7 下方穿出' if l == 'C7' else '')) if l[0] == 'C' else f'{l} 脊神經在 {l} 椎弓根下方的椎間孔穿出'
    VERT[f'vert_{l}'] = dict(la=la, en=en, zh=zh, layer='spine', loc=(REGION_DESC[l[0]] + ('' if l != 'C1' else ' 寰椎無椎體與棘突，只有前後弓與後結節。')), landmark=LAND.get(l), nerve=nerve,
                             variant=('腰椎數目變異：VH_F 捐贈者有 6 節腰椎（L6）。本站經穴椎級從 T12 往下數 L1–L5。' if l == 'L6' else None),
                             naer=[h for h in look(*(['atlas'] if l == 'C1' else ['Epistropheus'] if l == 'C2' else ['vertebra prominens'] if l == 'C7' else [['cervical vertebrae', 'thoracic vertebrae', 'lumbar vertebra'][['C', 'T', 'L'].index(l[0])]]))][:2],
                             src=['os-7-3', 'moore8', 'ta2', 'naer'])
    if l != 'C1':
        nxt = LEVELS[LEVELS.index(l) + 1] if l not in ('L5', 'L6') else 'S1'
        VERT[f'disc_{l}'] = dict(la='Discus intervertebralis', en=f'Intervertebral disc {l}/{nxt.split("（")[0]}', zh=f'椎間盤 {l}/{nxt}', layer='spine',
                                 loc='纖維環包住髓核，連接相鄰椎體；寰枕與寰樞（C1/C2）之間沒有椎間盤。網格依「上方椎骨」命名。', naer=look('intervertebral disc')[:2], src=['os-7-3', 'ta2', 'naer'])
        if l == 'L5': VERT['disc_L5'].update(zhF='椎間盤 L5/L6（VH_F 有 L6）', enF='Intervertebral disc L5/L6')
# disc naming: BodyParts3D/HRA label each disc by the vertebra ABOVE it? -> resolved at runtime from geometry (y between bodies)
cards = {}
for k, (la, en, names, layer, loc, src) in S.items():
    hits = look(*names)
    med = [h for h in hits if h['field'] == '醫學名詞'] + [h for h in hits if h['field'] != '醫學名詞']
    zh = ZH[k]
    core = zh.replace('左', '').replace('右', '').split('（')[0]
    agree = any(core in h['zh'] or h['zh'].split('；')[0].strip('[]') in zh for h in med)
    cards[k] = dict(la=la, en=en, zh=zh, naer=med[:3], naerAgree=agree, layer=layer, loc=loc, src=src + ['ta2'] + (['naer'] if med else []))
cards.update(VERT)
cards['coccyx']['noteM'] = 'BodyParts3D 沒有尾骨網格：男性此件由 HRA VH_F 尾骨依薦骨尖→岬的軸線做相似變換轉移（跨體轉移，非男性實測）。'
cards['disc_T12']['noteM'] = 'BodyParts3D 沒有 T12/L1 椎間盤網格：男性此件由 HRA VH_F 對應椎間盤依 T12→L1 椎體中心做相似變換轉移（跨體轉移）。'
cards['spinal_cord']['loc'] = '自枕骨大孔起，成人脊髓圓錐約止於 L1–L2 椎間；以下為馬尾。男性：BodyParts3D 只有上頸段網格，其餘依椎管中心推導成細管；女性：HRA VH_F 有 C1–S4 分節網格（無 S5）。'
for v in VERT.values(): v['naerAgree'] = any(h['zh'].split('；')[0] in v['zh'] for h in v['naer'])
miss = [k for k, v in cards.items() if not v['naer']]
print('NAER disagree:', [(k, v['zh'], [h['zh'] for h in v['naer']]) for k, v in cards.items() if v['naer'] and not v['naerAgree']])
print('no NAER hit:', miss)
json.dump(dict(cards=cards, sources=SOURCES), open('../../src/data/generated/cards.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(cards), 'cards')
for k in ['heart', 'pineal', 'hypothalamus', 'pituitary', 'left_adrenal', 'esophagus', 'fallopian_tube_left', 'mammary_left', 'vert_T5', 'disc_L4']:
    print(k, cards[k]['zh'], [(h['zh'], h['field']) for h in cards[k]['naer']])
