"""Export per-body geometry for the web app:
   src/data/generated/body_m.json, body_f.json  (lazy-loaded per sex)
   src/data/generated/acupoints.json             (361 WHO points: names, location text, status)"""
import json, pickle, numpy as np
from landmarks import Landmarks, LEVELS
from engine import Ctx
from run_points import spec, MERID
from lines import ROUTES

OUT = '/workspace/zen-body-atlas/src/data/generated/'
CM = '/workspace/zen-body-atlas/tools/calib-meshes/'
R = lambda v: [round(float(x), 4) for x in v]

M = Landmarks('m'); F = Landmarks('f', male=M)
cm = Ctx(M); cf = Ctx(F, male=cm)
pts, res = pickle.load(open(CM + 'points.pkl', 'rb'))
lines = pickle.load(open(CM + 'lines.pkl', 'rb'))
bodies = json.load(open(OUT + 'bodies.json'))

# --------------------------------------------------------------------------- point status
def method(p, key):
    r = p['rule']; mer = p['mer']
    if r.startswith(('Pb(below', 'Pb(sp', 'Pb(sacral')): cat = 'spine'
    elif r.startswith(('A(', 'Lat(')): cat = 'trunk'
    elif r.startswith(('H(',)): cat = 'scalp'
    elif r.startswith(('face', 'ear', 'neck', 'P[\'nose', 'inside', 'toward(np.array([c.mx,fp')): cat = 'face'
    elif r.startswith(('arm', 'axilla')): cat = 'arm'
    elif r.startswith(('leg', 'legY')): cat = 'leg'
    elif r.startswith(('nail', 'finger', 'meta', 'web', 'tmeta', 'tipc')): cat = 'hand'
    elif r.startswith(('footp', 'toenail')): cat = 'foot'
    else: cat = 'other'
    # (status, residual estimate in mm) -- see docs/ACCURACY_AUDIT.md for the derivation
    table = {
        'm': dict(spine=('measured', 5), trunk=('measured', 8), scalp=('derived', 8), face=('approx', 10), arm=('measured', 10),
                  leg=('measured', 10), hand=('approx', 8), foot=('approx', 10), other=('approx', 15)),
        'f': dict(spine=('measured', 6), trunk=('derived', 15), scalp=('derived', 8), face=('approx', 10), arm=('transfer', 20),
                  leg=('measured', 10), hand=('approx', 10), foot=('approx', 12), other=('approx', 18)),
    }
    st, mm = table[key][cat]
    if key == 'm' and cat == 'trunk' and ('umbilicus' in r): st = 'measured'
    if key == 'f' and cat == 'trunk' and ('pubic' in r): mm = 18
    return cat, st, mm

meta = []
for p in pts:
    e = dict(code=p['code'], zh=p['zh'], mer=p['mer'], loc=p['loc'],
             cite=f"WHO Standard Acupuncture Point Locations in the Western Pacific Region (2008), {p['code']}")
    for key in 'mf':
        cat, st, mm = method(p, key); e['region'] = cat; e[f'st_{key}'] = st; e[f'err_{key}'] = mm
    meta.append(e)
json.dump({'meridians': {k: {'zh': v[0], 'en': v[1]} for k, v in MERID.items()}, 'points': meta}, open(OUT + 'acupoints.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# --------------------------------------------------------------------------- spine
CORD_RULE = {  # cord segment -> vertebral body level (Moore's Clinically Oriented Anatomy 8e, Fig. 4.30; Gray's 42e)
    **{f'C{i}': f'C{max(1, i - 1)}' for i in range(1, 9)},
    **{f'T{i}': f'T{max(1, i - 2) if i <= 6 else i - 3}' for i in range(1, 13)},
    'L1': 'T10', 'L2': 'T10', 'L3': 'T11', 'L4': 'T11', 'L5': 'T12', 'S1': 'T12', 'S2': 'L1', 'S3': 'L1', 'S4': 'L1', 'S5': 'L1'}

def spine(L, key):
    b = L.b; out = {'levels': {}, 'cord': {}, 'nerves': {}}
    canal = {}
    for l in LEVELS:
        if f'spinous_{l}' not in L.P: continue
        bc = L.body_c[l]; tip = L.spinous[l]
        c = bc + (tip - bc) * 0.42; canal[l] = c
        v = b.verts(f'vert_{l}')
        out['levels'][l] = dict(body=R(bc), canal=R(c), spinous=R(tip), skin=R(L.P[f'spinous_{l}']), y=[round(float(v[:, 1].min()), 4), round(float(v[:, 1].max()), 4)])
    for n in ('sacrum', 'coccyx'):
        if b.has(n):
            v = b.verts(n); out['levels'][n] = dict(body=R(v.mean(0)), y=[round(float(v[:, 1].min()), 4), round(float(v[:, 1].max()), 4)])
    order = [l for l in LEVELS if l in canal]
    # cord: VH_F has real segment meshes; BodyParts3D only an upper-cervical stub -> derived tube through the canal
    if b.has('cord_C1'):
        for seg in [s for s in [f'C{i}' for i in range(1, 9)] + [f'T{i}' for i in range(1, 13)] + [f'L{i}' for i in range(1, 6)] + [f'S{i}' for i in range(1, 5)]]:
            if b.has(f'cord_{seg}'): out['cord'][seg] = dict(c=R(b.verts(f'cord_{seg}').mean(0)), how='mesh')
        out['cordHow'] = 'mesh'
    else:
        # conus medullaris at the L1/L2 disc (Gray's 42e: adult conus at L1-L2)
        path = [canal[l] for l in order if order.index(l) <= order.index('L1')]
        conus = (canal['L1'] + canal['L2']) / 2
        out['cordPath'] = [R(p) for p in path] + [R(conus)]
        for seg, lv in CORD_RULE.items():
            if lv in canal: out['cord'][seg] = dict(c=R(canal[lv]), how='rule')
        out['cordHow'] = 'derived'
    # spinal nerve exits: intervertebral foramen between level n and n+1 (C1..C7 exit above their vertebra;
    # C8 below C7; T/L below their vertebra)
    for i, l in enumerate(order[:-1]):
        a, c2 = canal[l], canal[order[i + 1]]
        y = (L.P[f'spinous_{l}'][1] * 0 + (b.verts(f'vert_{l}')[:, 1].min() + b.verts(f'vert_{order[i + 1]}')[:, 1].max()) / 2)
        w = np.ptp(b.verts(f'vert_{l}')[np.abs(b.verts(f'vert_{l}')[:, 2] - a[2]) < 0.01][:, 0]) if True else 0.03
        half = min(0.025, max(0.012, 0.18 * np.ptp(b.verts(f'vert_{l}')[:, 0])))
        z = (a[2] + c2[2]) / 2 + 0.004
        name = (f'C{int(order[i + 1][1:])}' if l.startswith('C') and l != 'C7' else ('C8' if l == 'C7' else l))
        out['nerves'][name] = dict(L=R([L.mx + half, y, z]), R=R([L.mx - half, y, z]), between=f'{l}/{order[i + 1]}')
    return out

# --------------------------------------------------------------------------- chakras (anchored to meshes)
def centroid(L, n): return L.b.verts(n).mean(0)

def chakras(L, c, key):
    b = L.b; P = L.P; ch = {}
    ch['zhihui'] = dict(pos=R(centroid(L, 'pineal')), anchor='pineal', how='mesh')
    ch['chanxin'] = dict(pos=R(centroid(L, 'third_ventricle')), anchor='third_ventricle', how='mesh', ref=R(res[key]['GV20']['M']))
    hy = centroid(L, 'hypothalamus')
    fy = dict(pos=R(hy), anchor='hypothalamus', how='mesh')
    if b.has('pituitary'): fy['alt'] = dict(label='腦下垂體（爭議）', pos=R(centroid(L, 'pituitary')))
    else:
        # VH_F has no pituitary mesh: hypophysis sits ~1 cm inferior (sella turcica) to the hypothalamus (Gray's 42e)
        fy['alt'] = dict(label='腦下垂體（爭議；VH_F 無網格，依下視丘下方 ~1 cm 推估）', pos=R(hy + np.array([0, -0.011, 0.004])))
    ch['fayan'] = fy
    h = b.verts('heart'); ch['mingxin'] = dict(pos=R(h.mean(0)), anchor='heart', how='mesh')
    ch['ruyi'] = dict(pair=[R(centroid(L, 'left_kidney')), R(centroid(L, 'right_kidney'))], anchor='kidneys', how='mesh')
    u = P['umbilicus']; zc = c.axis_z(u[1])
    ch['mingse'] = dict(navel=R(u), pos=R([u[0], u[1], u[2] - 0.042]), axisZ=round(float(zc), 4),
                        depthCandidates=[{'label': '一寸三分', 'depth_m': 0.042, 'note': '約 4 cm（1 寸≈3.3 cm 市寸）'},
                                         {'label': '三指寬', 'depth_m': 0.055, 'note': '約 5–6 cm'}])
    ch['wushi'] = dict(pos=R(P['perineum'] + np.array([0, 0.004, 0])), anchor='perineum skin', how='skin')
    # 無明: region only ("脊椎骨下方，靠近腰骨附近"): from the L4 spinous level down to the sacral top, posterior midline
    lo = P['sacral_S1'][1]; hi = P['spinous_L3'][1]
    mid = (lo + hi) / 2; q = L.b.back(L.mx, mid)
    ch['wuming'] = dict(pos=R(q + np.array([0, 0, 0.02])), region=dict(yMin=round(float(lo), 4), yMax=round(float(hi), 4)),
                        note='區域：L3 棘突以下至骶骨上緣（脊椎骨下方、近腰骨）；不指定椎體', how='region')
    return ch

# --------------------------------------------------------------------------- 三焦 from organ geometry
def sanjiao(L, c, key):
    b = L.b; P = L.P
    if b.has('diaphragm'):
        d = b.verts('diaphragm'); dome = float(np.percentile(d[:, 1], 97)); how = 'diaphragm mesh'
    else:
        lu = np.vstack([b.verts('left_lung'), b.verts('right_lung')]); li = b.verts('liver')
        dome = float(li[:, 1].max()); how = 'liver dome (VH_F has no diaphragm mesh)'
    um = float(P['umbilicus'][1])
    def loop(y):
        Ls = b.section([L.mx, y, 0], [0, 1, 0])
        if not Ls: return []
        T = max([l for l in Ls if abs(l.mean(0)[0] - L.mx) < 0.08], key=len)
        cc = T.mean(0); ang = np.arctan2(T[:, 0] - cc[0], T[:, 2] - cc[2]); T = T[np.argsort(ang)]
        k = max(1, len(T) // 72); T = T[::k]
        return [R(p) for p in T]
    top = float(P['jugular_notch'][1]); bot = float(P['perineum'][1])
    organs = {'upper': ['heart', 'left_lung', 'right_lung', 'thymus', 'trachea', 'esophagus'],
              'middle': ['stomach', 'liver', 'gallbladder', 'spleen', 'pancreas'],
              'lower': ['left_kidney', 'right_kidney', 'small_intestine', 'large_intestine', 'bladder', 'appendix', 'uterus', 'ovary_left', 'ovary_right', 'prostate']}
    zones = []
    for zid, lab, y0, y1 in (('upper', '上焦', dome, top), ('middle', '中焦', um, dome), ('lower', '下焦', bot, um)):
        zones.append(dict(id=zid, label=lab, yMin=round(y0, 4), yMax=round(y1, 4), organs=[o for o in organs[zid] if b.has(o)]))
    return dict(zones=zones, boundaries=dict(diaphragm=dict(y=round(dome, 4), how=how, loop=loop(dome)), umbilicus=dict(y=round(um, 4), how='umbilicus (skin pit)', loop=loop(um))))

def organ_levels(L, key):
    """vertebral levels spanned by each organ on THIS model (nearest vertebral body centres)."""
    lv = [(l, L.body_c[l][1]) for l in LEVELS if l in L.body_c]
    def near(y): return min(lv, key=lambda t: abs(t[1] - y))[0]
    out = {}
    for name, f in bodies[key]['parts'].items():
        if name.startswith(('vert_', 'disc_', 'rib', 'cord_')) or name in ('skin',): continue
        y0, y1 = f['min'][1], f['max'][1]
        if y1 < lv[-1][1] - 0.15 or y0 > lv[0][1] + 0.2: continue
        out[name] = dict(top=near(y1), bottom=near(y0), centre=near(f['centroid'][1]))
    return out

for key, L, c in (('m', M, cm), ('f', F, cf)):
    lm = {k: R(v) for k, v in L.P.items() if not np.isnan(v).any()}
    g = dict(key=key, midlineX=round(L.mx, 4),
             landmarks=lm, how={k: L.how[k] for k in lm},
             cun={k: round(float(v), 5) for k, v in {**L.S, **c.S}.items() if isinstance(v, (float, np.floating)) and not k.startswith(('acro_off', 'sj_off'))},
             flags=sorted(c.flags),
             points=res[key], lines=lines[key], spine=spine(L, key), chakras=chakras(L, c, key), sanjiao=sanjiao(L, c, key),
             organLevels=organ_levels(L, key), parts=bodies[key]['parts'], layers=bodies[key]['layers'], source=bodies[key].get('source'), shift=bodies[key].get('shift'))
    json.dump(g, open(OUT + f'body_{key}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(key, 'flags', sorted(c.flags))
import os
for f in ('acupoints.json', 'body_m.json', 'body_f.json'): print(f, os.path.getsize(OUT + f) // 1024, 'KB')
