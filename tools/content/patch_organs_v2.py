"""v2 organ list fixes (idempotent): real neuro meshes for pineal/pituitary/third ventricle, hypothalamus as a selectable organ (DEF-007),
thymus citation (DEF-008), confidence text updated after checking OpenStax 21.1."""
import json, os
P = os.path.join(os.path.dirname(__file__), '../../src/data/generated/content.json')
c = json.load(open(P))
S = c['sources']
S.setdefault('openstax-21-1', {'title': 'OpenStax A&P 2e, 21.1 Anatomy of the Lymphatic and Immune Systems', 'url': 'https://openstax.org/books/anatomy-and-physiology-2e/pages/21-1-anatomy-of-the-lymphatic-and-immune-systems'})
S.setdefault('openstax-17-3', {'title': 'OpenStax A&P 2e, 17.3 The Pituitary Gland and Hypothalamus', 'url': 'https://openstax.org/books/anatomy-and-physiology-2e/pages/17-3-the-pituitary-gland-and-hypothalamus'})
by = {o['id']: o for o in c['organs']}
for k in ('pineal', 'pituitary', 'third_ventricle'):
    by[k]['mesh'] = k; by[k]['noMesh'] = False
t = by['thymus']
t['sources'] = ['openstax-21-1']
t['confidence'] = '中高（OpenStax 21.1：位於胸骨與主動脈之間、心臟上方；青春期後逐漸萎縮）'
if 'hypothalamus' not in by:
    i = [o['id'] for o in c['organs']].index('pituitary')
    c['organs'].insert(i + 1, {'id': 'hypothalamus', 'mesh': 'hypothalamus', 'name': '下視丘', 'en': 'Hypothalamus', 'group': 'other', 'tcm': None, 'meridians': [],
        'region': '間腦，位於視丘下方，構成第三腦室的底與下外側壁', 'side': '中線', 'landmarks': '顱內深部；經漏斗柄連到腦下垂體。',
        'function': '調節體溫、飢渴、睡眠節律，並以釋放／抑制激素控制腦下垂體。', 'tcmNote': '本站以下視丘作為法眼脈輪的模型錨點（見十脈輪卡片「部分確認」說明）。',
        'confidence': '高（解剖位置）', 'sources': ['openstax-17-3'], 'noMesh': False, 'zones': None})
json.dump(c, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print('organs', len(c['organs']))
