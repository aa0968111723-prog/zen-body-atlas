import re, json
from naer_parse import DB
norm = lambda s: re.sub(r'[^a-z]', '', s.lower())
IDX = {}
for c, field in DB:
    for part in re.split(r'[;；]', c[1]):
        k = norm(re.sub(r'\(.*?\)', '', part))
        if k: IDX.setdefault(k, []).append(dict(id=c[0], en=c[1], zh=c[2], field=field))
def look(*names):
    out = []
    for n in names:
        for h in IDX.get(norm(n), []):
            if h not in out: out.append(h)
    return out
