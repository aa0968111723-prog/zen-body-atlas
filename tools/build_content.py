"""Compose app content (concise cards + sources) from the research pack."""
import json, os, shutil, re
from PIL import Image
SRC = '/workspace/anatomy-chakra/'
d = json.load(open(SRC + 'data.json'))
mer = json.load(open(SRC + 'meridians/meridians.json'))
mic = json.load(open(SRC + 'micro/micro.json'))
man = json.load(open(SRC + '3d/assets/manifest.json'))

MESH = dict(heart='heart', liver='liver', spleen_anatomical='spleen', lung_right='right_lung', lung_left='left_lung',
            kidney_left='left_kidney', kidney_right='right_kidney', gallbladder='gallbladder', stomach='stomach',
            small_intestine='small_intestine', large_intestine='large_intestine', bladder='bladder', brain='brain',
            pancreas='pancreas', adrenal_left='left_adrenal', adrenal_right='right_adrenal', thymus='thymus')
GROUP = dict(zang='zang', zang_anatomical='zang', fu='fu', fu_tcm_only='fu', other='other')
TCM = dict(heart='心', liver='肝', spleen_anatomical='脾', lung_right='肺', lung_left='肺', kidney_left='腎', kidney_right='腎',
           gallbladder='膽', stomach='胃', small_intestine='小腸', large_intestine='大腸', bladder='膀胱', sanjiao='三焦')
MER_OF = {'心': ['HT'], '肝': ['LR'], '脾': ['SP'], '肺': ['LU'], '腎': ['KI'], '膽': ['GB'], '胃': ['ST'], '小腸': ['SI'],
          '大腸': ['LI'], '膀胱': ['BL'], '三焦': ['TE']}
organs = []
for o in d['organs']:
    organs.append(dict(
        id=o['id'], mesh=MESH.get(o['id']), name=o['name_zh'], en=o['name_en'], group=GROUP[o['category']],
        tcm=TCM.get(o['id']), meridians=MER_OF.get(TCM.get(o['id'], ''), []),
        region=o.get('region'), side=o.get('side'), landmarks=o.get('landmarks'), function=o.get('function_zh'),
        tcmNote=o.get('tcm_vs_anatomy'), confidence=o.get('confidence'), sources=o.get('sources', []),
        noMesh=MESH.get(o['id']) is None, zones=o.get('zones')))
# meshes present in GLB but not in data.json
extra = dict(esophagus=('食道', 'Esophagus', '頸胸部、氣管後方，連接咽與胃。', '把食物由咽送到胃。'),
             trachea=('氣管', 'Trachea', '頸前至胸腔上部，喉下方。', '空氣進出肺的主要管道。'),
             appendix=('闌尾', 'Appendix', '右下腹，盲腸末端。', '淋巴組織豐富，參與腸道免疫。'),
             prostate=('攝護腺', 'Prostate', '骨盆內、膀胱下方（男性）。', '分泌部分精液成分。'))
for k, (zh, en, reg, fn) in extra.items():
    organs.append(dict(id=k, mesh=k, name=zh, en=en, group='other', tcm=None, meridians=[], region=reg, side=None,
                       landmarks=None, function=fn, tcmNote=None, confidence='高（BodyParts3D 網格）',
                       sources=['bodyparts3d'], noMesh=False, zones=None))

chakras = []
for c in d['chakras']:
    chakras.append({k: c.get(k) for k in ['id', 'name_zh', 'order_practice', 'order_bottom_up', 'group', 'position_official',
                                           'front_or_back', 'place_on_diagram', 'place_style', 'confidence', 'disagreements',
                                           'do_not', 'sources', 'quotes', 'known_without_coordinates', 'secondary_unconfirmed']})
meridians = []
for g in ('twelve_regular', 'eight_extraordinary'):
    for m in mer[g]:
        meridians.append(dict(id=m['id'], group=g, name=m['name'], short=m['short'], en=m['name_en'], organ=m.get('organ'),
                              yinYang=m.get('yin_yang'), handFoot=m.get('hand_foot'), category=m.get('category') or m.get('epithet'),
                              paired=m.get('paired'), pointCount=m.get('point_count'), flow=m.get('flow_direction'),
                              start=m.get('start_point'), end=m.get('end_point'), route=m.get('route_landmarks'),
                              classic=m.get('classic_text'), classicSource=m.get('classic_source'), keyPoints=m.get('key_points'),
                              certainty=m.get('certainty'), notes=m.get('notes'), side=m.get('polyline_side')))
sources = {k: v for k, v in d['sources'].items()}
for s in mer['meta']['sources']:
    sources['mer-' + s['id']] = dict(title=s['title'], url=s.get('url'))
for k, v in (mic['sources'].items() if isinstance(mic['sources'], dict) else []):
    sources['mic-' + k] = dict(title=v.get('title') or v.get('citation') or k, url=v.get('url'))
sources['bodyparts3d'] = dict(title='BodyParts3D 4.0 (DBCLS)', url='https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html')

# micro: copy one-two images per level (resized) into public/micro-img
os.makedirs('public/img', exist_ok=True)
def put(src, name, maxw=900):
    dst_base = os.path.splitext(name)[0]
    if src.lower().endswith('.svg'):
        shutil.copy(src, 'public/img/' + name); return 'img/' + name
    im = Image.open(src); im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') else im.convert('RGB')
    if im.width > maxw: im = im.resize((maxw, int(im.height * maxw / im.width)), Image.LANCZOS)
    out = 'public/img/' + dst_base + '.webp'; im.save(out, 'WEBP', quality=82)
    return 'img/' + dst_base + '.webp'
PICK = {'body': ['Male_with_organs.png'], 'organ-heart': ['2005_Surface_Anatomy_of_the_Heart.jpg'], 'organ-liver': ['Gray1086-liver.PNG'],
        'tissue': ['1020_Cardiac_Muscle.jpg', '2423_Microscopic_Anatomy_of_Liver.jpg'], 'cell': ['Animal_cell_structure_en.svg'],
        'organelle': ['Animal_mitochondrion_diagram_en.svg'], 'chromosome': ['Chromosome.svg'], 'nucleosome': ['Nucleosome_structure-2.png'],
        'dna': ['DNA_chemical_structure.svg'], 'telomere': ['Telomere.png', 'Synthesis_of_chromosome_ends_by_telomerase.svg'],
        'atom': ['Water_molecule_dimensions.svg']}
assets = mic['assets']
levels = []
for l in mic['levels']:
    imgs = []
    for fn in PICK.get(l['id'], []):
        a = assets[fn]
        imgs.append(dict(src=put(SRC + 'micro/assets/' + fn, fn), author=a.get('author'), license=a.get('license'),
                         page=a.get('commons'), attribution=a.get('attribution')))
    levels.append(dict(id=l['id'], name=l['name_zh'], en=l['name_en'], optional=l.get('optional'), scale=l['scale'],
                       explanation=l['explanation'], facts=[f['text'] for f in l.get('facts', [])][:4],
                       parts=[dict(id=p['id'], name=p['name_zh'], desc=p.get('desc')) for p in l.get('parts', [])], images=imgs))
mer_imgs = []
for fn, cap in [('Hua_t08.jpg', '《十四經發揮》足太陽膀胱經之圖'), ('Hua_t14.jpg', '《十四經發揮》督脈之圖')]:
    mer_imgs.append(dict(src=put(SRC + 'meridians/assets/' + fn, fn, 700), caption=cap, license='Public Domain',
                         page='https://commons.wikimedia.org/wiki/File:' + fn))
# asset credit table (all licences of everything shipped + research references)
credits_assets = []
for fn, a in assets.items():
    credits_assets.append(dict(file=fn, license=a.get('license'), author=a.get('attribution') or a.get('author'), page=a.get('commons'),
                               shipped=any(fn in PICK[k] for k in PICK)))
for a in mer['meta']['assets']:
    credits_assets.append(dict(file=a['file'], license=a['license'], author=a['author'], page=a['url'],
                               shipped=a['file'] in ('Hua_t08.jpg', 'Hua_t14.jpg')))
for a in d['assets']:
    credits_assets.append(dict(file=os.path.basename(a['file']), license=a['license'], author=a.get('author'), page=a.get('page'), shipped=False))

content = dict(meta=dict(disclaimer=d['meta']['disclaimer'], merDisclaimer=mer['meta']['disclaimer'],
                         flowCycle=mer['meta']['flow_cycle_twelve'], flowRule=mer['meta']['flow_rule']),
               organs=organs, chakras=chakras, meditation=d['meditation_mode'], meridians=meridians,
               central=mer['central_channel'], micro=dict(levels=levels, ui=mic['ui']), merImages=mer_imgs,
               sources=sources, creditsAssets=credits_assets, manifestSource=man['source'],
               missing=man.get('missing_from_bodyparts3d'), notes=man.get('notes'))
json.dump(content, open('src/data/generated/content.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('content ok', len(organs), len(chakras), len(meridians), len(levels), os.path.getsize('src/data/generated/content.json'))
print(man.get('missing_from_bodyparts3d')); print(man.get('notes'))
