"""Security-review fixes to image credits in content.json (idempotent).
- 2423 liver: Commons tags it {{PD-ineligible}}; original is OpenStax A&P (CC BY 4.0) -> state both, drop '(recommended)'.
- Morgan figures: complete the source (book + PMC open-access chapter, CC BY 4.0 notice on Commons).
- Mark modifications for shipped raster images converted to WebP; link license texts.
"""
import json, os
P = os.path.join(os.path.dirname(__file__), '../../src/data/generated/content.json')
c = json.load(open(P))
LIC = {'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
       'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
       'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/'}
webp = set(f[:-5] for f in os.listdir(os.path.join(os.path.dirname(P), '../../../public/img')) if f.endswith('.webp'))
for a in c['creditsAssets']:
    f = a['file']
    if f.startswith('2423_'):
        a['license'] = 'Public domain（Commons 標記 PD-ineligible）'
        a['author'] = 'OpenStax College, Anatomy & Physiology（原書 CC BY 4.0），via Wikimedia Commons'
        a['licenseUrl'] = 'https://commons.wikimedia.org/wiki/Template:PD-ineligible'
    if 'Morgan' in (a.get('author') or ''):
        a['license'] = 'Attribution（Commons {{Attribution}}；原文 CC BY 4.0 notice）'
        a['author'] = 'David O. Morgan, The Cell Cycle: Principles of Control (New Science Press, 2007)；開放章節 PMC2248297'
        a['source'] = 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC2248297/'
        a['licenseUrl'] = 'https://creativecommons.org/licenses/by/4.0/'
    base = f.rsplit('.', 1)[0]
    if a.get('license') in LIC: a['licenseUrl'] = LIC[a['license']]
    if a.get('shipped') and base in webp:
        a['modified'] = '已縮圖並轉成 WebP（品質 82）；內容未改繪'
json.dump(c, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print('ok', sum(1 for a in c['creditsAssets'] if a.get('modified')))
