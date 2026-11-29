"""Cross-check our 361 WHO codes + Chinese names against Wikidata (CC0).

Query: items with P31/P279* Q3197706 (acupuncture point). Wikidata has no WHO-code
property for acupoints, so the code is parsed from the English label/aliases
(e.g. 'ST-43', 'L.I. 4', 'Ki 15') and the Chinese label is compared after
stripping 穴 and folding simplified→traditional for the characters that occur.
Usage: python3 wikidata_check.py [--fetch]   (snapshot kept in wikidata_snapshot.json)
"""
import json, re, sys, urllib.request, urllib.parse, datetime, collections, pathlib
HERE = pathlib.Path(__file__).parent
ROOT = HERE.parent.parent
SNAP = HERE / 'wikidata_snapshot.json'
Q = '''SELECT ?i (SAMPLE(?en_) AS ?en) (GROUP_CONCAT(DISTINCT ?zh_;separator="|") AS ?zh) (GROUP_CONCAT(DISTINCT ?al;separator="|") AS ?als) WHERE {
 ?i wdt:P31/wdt:P279* wd:Q3197706 .
 OPTIONAL{?i rdfs:label ?en_ FILTER(lang(?en_)="en")}
 OPTIONAL{?i rdfs:label|skos:altLabel ?zh_ FILTER(lang(?zh_) IN ("zh","zh-hant","zh-tw","zh-hk","zh-hans","zh-cn","ja","ko"))}
 OPTIONAL{?i rdfs:label|skos:altLabel ?al FILTER(lang(?al) IN ("en","de","fr","es","ru","pt","it","nl","pl","uk"))} } GROUP BY ?i'''
if '--fetch' in sys.argv or not SNAP.exists():
    url = 'https://query.wikidata.org/sparql?' + urllib.parse.urlencode({'query': Q})
    req = urllib.request.Request(url, headers={'Accept': 'application/sparql-results+json', 'User-Agent': 'zen-body-atlas-audit/1.0 (github.com/aa0968111723-prog/zen-body-atlas)'})
    rows = json.load(urllib.request.urlopen(req, timeout=60))['results']['bindings']
    items = [{k: v['value'] for k, v in r.items()} for r in rows]
    for it in items: it['i'] = it['i'].rsplit('/', 1)[1]
    items.sort(key=lambda x: int(x['i'][1:]))
    SNAP.write_text(json.dumps({'fetched': datetime.date.today().isoformat(), 'query': Q, 'items': items}, ensure_ascii=False, indent=1))
snap = json.loads(SNAP.read_text())
ALIAS = {'LU': 'LU', 'L': 'LU', 'LI': 'LI', 'L.I.': 'LI', 'LIV': 'LR', 'LR': 'LR', 'ST': 'ST', 'S': 'ST', 'SP': 'SP', 'HT': 'HT', 'H': 'HT', 'HE': 'HT',
         'SI': 'SI', 'S.I.': 'SI', 'BL': 'BL', 'UB': 'BL', 'B': 'BL', 'KI': 'KI', 'K': 'KI', 'PC': 'PC', 'P': 'PC', 'TE': 'TE', 'SJ': 'TE', 'TB': 'TE', 'TW': 'TE',
         'GB': 'GB', 'LV': 'LR', 'CV': 'CV', 'REN': 'CV', 'GV': 'GV', 'DU': 'GV'}
pat = re.compile(r'(?<![A-Za-z])(L\.I\.|S\.I\.|LIV|LV|LU|LI|LR|ST|SP|HT|HE|SI|BL|UB|KI|PC|TE|SJ|TB|TW|GB|CV|REN|GV|DU|[LSHBKP])[\s\-\.]*0*(\d{1,2})(?!\d)', re.I)
S2T = str.maketrans('机内侠泽冲络门关间阳阴脉谷气泽络冲枢灵骨颅颊颔仑会钟维庭陵乡荣枢庐窍关处兑厉丰纲脑听窗风顶临溪隐历隙经胆肾胃脾肺肠焦膀胱俞輸寿赵', '機內俠澤衝絡門關間陽陰脈谷氣澤絡衝樞靈骨顱頰頷崙會鐘維庭陵鄉榮樞廬竅關處兌厲豐綱腦聽窗風頂臨谿隱歷隙經膽腎胃脾肺腸焦膀胱俞俞壽趙')
VAR = str.maketrans({'兪': '俞', '関': '關', '気': '氣', '舎': '舍', '霊': '靈', '胆': '膽', '総': '總', '鍼': '針', '陥': '陷', '渓': '溪', '庫': '庫', '縁': '緣', '対': '對', '頚': '頸', '歩': '步', '巣': '巢', '経': '經', '営': '營', '戸': '戶', '竜': '龍', '亀': '龜', '髄': '髓', '衝': '衝', '沢': '澤', '転': '轉', '腸': '腸', '倶': '俱', '谿': '溪', '輸': '俞', '腧': '俞', '鉅': '巨', '於': '于', '迴': '回', '髎': '髎', '臑': '臑', '甲': '甲'})
def norm(z): return (z or '').replace('穴', '').strip().translate(S2T).translate(VAR)
ours = {p['code']: p for p in json.load(open(ROOT / 'src/data/generated/acupoints.json'))['points']}
hits = collections.defaultdict(list); extra = []
by_name = collections.defaultdict(list)
for c, p in ours.items(): by_name[norm(p['zh'])].append(c)
def zh_names(it): return {norm(z) for z in (it.get('zh') or '').split('|') if z}
for it in snap['items']:
    txt = ' | '.join([it.get('en', ''), it.get('als', '')])
    cands = set()
    for m in pat.finditer(txt):
        k = m.group(1)
        keys = ['LI', 'LR'] if k == 'Li' else [ALIAS.get(k.upper())]  # 'Li 02' is used for both 大腸 and 肝 on Wikidata
        cands |= {f'{x}{int(m.group(2))}' for x in keys if x}
    cands = {c for c in cands if c in ours}
    names = zh_names(it)
    good = {c for c in cands if norm(ours[c]['zh']) in names}
    if len(good) == 1 or len(cands) == 1: it['how'] = 'code'; hits[(good or cands).pop()].append(it)
    elif not cands and names and len({c for n in names for c in by_name.get(n, [])}) == 1:
        it['how'] = 'name-only'; hits[next(c for n in names for c in by_name.get(n, []))].append(it)
    else: extra.append({'item': it, 'ambiguous': sorted(cands)})
rows = []
for code, p in ours.items():
    for it in hits.get(code, []):
        names = zh_names(it)
        rows.append({'code': code, 'ours': p['zh'], 'qid': it['i'], 'how': it['how'], 'wd_en': it.get('en', ''), 'wd_zh': it.get('zh') or '', 'agree': (norm(p['zh']) in names) if names else None})
covered = sorted({r['code'] for r in rows}, key=list(ours).index)
code_cov = sorted({r['code'] for r in rows if r['how'] == 'code'}, key=list(ours).index)
agree = [r for r in rows if r['agree']]; dis = [r for r in rows if r['agree'] is False]; nozh = [r for r in rows if r['agree'] is None]
missing = [c for c in ours if c not in hits]
out = {'fetched': snap['fetched'], 'wikidata_items': len(snap['items']), 'ours': len(ours), 'unique_codes_ours': len(set(ours)), 'covered_codes': len(covered), 'code_verified': len(code_cov), 'name_only': len(covered) - len(code_cov),
       'name_agree': len(agree), 'name_disagree': dis, 'no_zh_label': [r['code'] for r in nozh], 'not_in_wikidata': missing,
       'wikidata_unmatched': [{'qid': e['item']['i'], 'en': e['item'].get('en', ''), 'zh': e['item'].get('zh', ''), 'ambiguous': e['ambiguous']} for e in extra], 'rows': rows}
(ROOT / 'docs/data').mkdir(parents=True, exist_ok=True)
(ROOT / 'docs/data/wikidata_acupoint_check.json').write_text(json.dumps(out, ensure_ascii=False, indent=1))
per = collections.Counter(c.rstrip('0123456789') for c in covered); tot = collections.Counter(p['mer'] for p in ours.values())
md = [f'# 361 經穴代碼 × Wikidata 對照（{snap["fetched"]} 快照）', '',
      f'- 本站經穴：{len(ours)} 筆，唯一 WHO 代碼 {len(set(ours))} 個（WHO 2008 標準，只引用、不轉錄原文）。',
      f'- Wikidata「腧穴」(Q3197706) 及其子類實例：{len(snap["items"])} 項。Wikidata 沒有 WHO 代碼屬性，代碼由英文標籤／別名解析（如 `ST-43`、`L.I. 4`）。',
      f'- Wikidata 有對應項目的：**{len(covered)} / 361**（其中 {len(code_cov)} 個由標籤裡的代碼直接對上；{len(covered) - len(code_cov)} 個 Wikidata 沒寫代碼，只能以唯一中文名對上，代碼未被 Wikidata 獨立證實）；其中中文名一致 **{len(agree)}**、不一致 **{len(dis)}**、Wikidata 無中文標籤 {len(nozh)}。',
      f'- Wikidata 沒有對應項目的代碼：{len(missing)} 個（Wikidata 覆蓋不足，不代表代碼錯；這些仍以 WHO 2008 表為準）。',
      f'- Wikidata 中無法解析出單一代碼的項目：{len(extra)} 個（多為經外奇穴、阿是穴等，本站不收）。', '',
      '## 各經覆蓋', '', '| 經 | 本站 | Wikidata 可對 |', '|---|---:|---:|'] + [f'| {m} | {tot[m]} | {per.get(m, 0)} |' for m in tot] + ['',
      '## 中文名不一致（需人工判讀）', '', '| 代碼 | 本站 | Wikidata | QID |', '|---|---|---|---|'] + [f'| {r["code"]} | {r["ours"]} | {r["wd_zh"]} | {r["qid"]} |' for r in dis] + ['',
      '## Wikidata 缺少的代碼', '', ', '.join(missing), '',
      '重跑：`python3 tools/acu/wikidata_check.py --fetch`（Wikidata 資料為 CC0）。']
(ROOT / 'docs/WIKIDATA_CHECK.md').write_text('\n'.join(md) + '\n')
print(json.dumps({k: (v if not isinstance(v, list) else len(v)) for k, v in out.items() if k != 'rows'}, ensure_ascii=False))
for r in dis: print(r['code'], r['ours'], r['wd_zh'], r['wd_en'], r['qid'])
