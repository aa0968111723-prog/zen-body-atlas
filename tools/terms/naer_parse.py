"""Parse 國家教育研究院 樂詞網 open-data glossaries (ODS) and look up our English/Latin terms.
Source: https://terms.naer.edu.tw/download/ (醫學名詞、人體解剖學). Output naer_terms.json"""
import zipfile, re, glob, json, html
def rows(path):
    x = zipfile.ZipFile(path).read('content.xml').decode('utf8')
    for r in re.findall(r'(?s)<table:table-row[^>]*>(.*?)</table:table-row>', x):
        cells = []
        for m in re.finditer(r'(?s)<table:table-cell([^>]*)(?:/>|>(.*?)</table:table-cell>)', r):
            rep = re.search(r'number-columns-repeated="(\d+)"', m.group(1)); n = min(int(rep.group(1)), 5) if rep else 1
            txt = html.unescape(re.sub('<[^>]+>', '', (m.group(2) or '').replace('</text:p><text:p>', ' '))).strip()
            cells += [txt] * n
        yield cells
DB = []
for f in sorted(glob.glob('raw/*.ods')):
    field = '人體解剖學' if '解剖' in f else '醫學名詞'
    for i, c in enumerate(rows(f)):
        if i == 0: continue
        if len(c) >= 2 and c[0]: DB.append((c, field))

norm = lambda s: re.sub(r'[^a-z]', '', s.lower())
idx = {}
for c, field in DB:
    for part in re.split(r'[;；,，]', c[1] if field == '醫學名詞' else c[1]):
        pass


