#!/usr/bin/env python3
"""v2 patch for the male (BodyParts3D) body, run once with the BP3D partof zip in ../../tmp-bp3d (deleted afterwards).

1. Brain subdivisions from BodyParts3D 4.0 partof tree -> neuro layer: cerebellum, midbrain, pons, medulla oblongata.
2. BodyParts3D has NO coccyx and NO T12/L1 intervertebral disc mesh. To keep the column complete (26 segments) we
   TRANSFER the HRA VH_F coccyx / disc_T12 onto the male with a two-landmark similarity transform
   (sacral apex->promontory axis; T12->L1 body centres) that maps the female neighbours onto the male ones. These parts are flagged
   'transfer' in bodies.json and in the UI (not BodyParts3D data).
Rewrites public/models/m/{spine,neuro}.glb, tools/calib-meshes/m_meshes.pkl, src/data/generated/bodies.json.
"""
import io, json, pickle, subprocess, zipfile
from collections import defaultdict
from pathlib import Path
import numpy as np, trimesh, fast_simplification

ROOT = Path(__file__).resolve().parents[2]
TMP = ROOT / 'tmp-bp3d'
CM = ROOT / 'tools/calib-meshes'
GT = '/tmp/gt/node_modules/.bin/gltf-transform'
M = pickle.load(open(CM / 'm_meshes.pkl', 'rb'))
F = pickle.load(open(CM / 'f_meshes.pkl', 'rb'))
B = json.load(open(ROOT / 'src/data/generated/bodies.json'))

def tm(t): return trimesh.Trimesh(np.asarray(t[0], float), np.asarray(t[1], int), process=False)
def simplify(m, budget):
    m = trimesh.Trimesh(m.vertices, m.faces, process=True)
    if len(m.faces) > budget:
        v, f = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32), 1 - budget / len(m.faces))
        m = trimesh.Trimesh(v, f, process=True)
    return m
def facts(m):
    b = m.bounds; c = m.center_mass if m.is_volume else m.vertices.mean(0)
    return {'min': b[0].round(4).tolist(), 'max': b[1].round(4).tolist(), 'centroid': np.asarray(c).round(4).tolist(), 'faces': int(len(m.faces))}

# ---- 1. brain parts
names, el = {}, defaultdict(list)
for line in (TMP / 'partof_element_parts.txt').read_text(errors='replace').splitlines()[1:]:
    c = line.split('\t')
    if len(c) >= 3: el[c[0]].append(c[2]); names[c[0]] = c[1]
by = {v: k for k, v in names.items()}
z = zipfile.ZipFile(TMP / 'p.zip'); zn = set(z.namelist())
def bp(name, budget):
    ms = []
    for e in dict.fromkeys(el[by[name]]):
        n = f'partof_BP3D_4.0_obj_99/{e}.obj'
        if n in zn:
            m = trimesh.load(io.BytesIO(z.read(n)), file_type='obj', force='mesh', process=False)
            v = np.asarray(m.vertices, float) / 1000.0
            ms.append(trimesh.Trimesh(np.c_[v[:, 0], v[:, 2], -v[:, 1]], m.faces, process=False))
    return simplify(trimesh.util.concatenate(ms), budget)
add_neuro = {'cerebellum': ('cerebellum', 6000), 'midbrain': ('midbrain', 1500), 'pons': ('pons', 1500), 'medulla_oblongata': ('medulla oblongata', 1500)}
for k, (nm, b) in add_neuro.items():
    m = bp(nm, b); M['neuro'][k] = (m.vertices.astype(np.float32), m.faces.astype(np.int32))
    B['m']['parts'][k] = {**facts(m), 'layer': 'neuro', 'source': 'BodyParts3D 4.0', 'fma': by[nm]}
    print('brain', k, len(m.faces))

# ---- 2. transfers: two-landmark similarity transform (translate a->a', rotate axis a->b onto a'->b', uniform scale by axis length)
GM = json.load(open(ROOT / 'src/data/generated/body_m.json'))['spine']['levels']
GF = json.load(open(ROOT / 'src/data/generated/body_f.json'))['spine']['levels']
def rot_between(u, v):
    u = u / np.linalg.norm(u); v = v / np.linalg.norm(v); c = np.cross(u, v); d = float(np.dot(u, v))
    if np.linalg.norm(c) < 1e-9: return np.eye(3)
    K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]])
    return np.eye(3) + K + K @ K * (1 / (1 + d))
def sim(af, bf, am, bm):
    af, bf, am, bm = map(lambda x: np.asarray(x, float), (af, bf, am, bm))
    R = rot_between(bf - af, bm - am); s = np.linalg.norm(bm - am) / np.linalg.norm(bf - af)
    T = np.eye(4); T[:3, :3] = s * R; T[:3, 3] = am - s * R @ af
    return T, s
def apex_prom(v):
    v = np.asarray(v, float); lo = v[v[:, 1] <= v[:, 1].min() + 0.004].mean(0); hi = v[v[:, 1] >= v[:, 1].max() - 0.006].mean(0)
    return lo, hi
af, pf = apex_prom(F['spine']['sacrum'][0]); am, pm = apex_prom(M['spine']['sacrum'][0])
T1, s1 = sim(af, pf, am, pm); cocc = tm(F['spine']['coccyx']).copy(); cocc.apply_transform(T1)
T2, s2 = sim(GF['T12']['body'], GF['L1']['body'], GM['T12']['body'], GM['L1']['body']); disc = tm(F['spine']['disc_T12']).copy(); disc.apply_transform(T2)
r1 = r2 = 0.0
print('coccyx scale %.3f' % s1, cocc.bounds.round(3).tolist(), 'disc scale %.3f' % s2, disc.bounds.round(3).tolist())
for k, m, s, r, how in [('coccyx', cocc, s1, r1, 'HRA VH_F coccyx, mapped by sacral apex->promontory axis (similarity) from female to male sacrum'),
                        ('disc_T12', disc, s2, r2, 'HRA VH_F T12/L1 disc, mapped by T12->L1 vertebral body centres (similarity)')]:
    M['spine'][k] = (m.vertices.astype(np.float32), m.faces.astype(np.int32))
    B['m']['parts'][k] = {**facts(m), 'layer': 'spine', 'source': 'transfer: ' + how, 'transfer': {'scale': round(s, 3), 'method': 'two-landmark similarity'}}
for lay in ('spine', 'neuro'):
    B['m']['layers'][lay] = sorted(M[lay].keys())

# ---- export
def export(layer):
    sc = trimesh.Scene()
    for name in sorted(M[layer]):
        v, f = M[layer][name]
        sc.add_geometry(trimesh.Trimesh(v, f, process=False), node_name=name, geom_name=name)
    out = ROOT / f'public/models/m/{layer}.glb'; raw = out.with_suffix('.raw.glb')
    sc.export(raw)
    subprocess.run([GT, 'meshopt', str(raw), str(out), '--level', 'medium'], check=True, capture_output=True)
    raw.unlink(); print('wrote', out, out.stat().st_size // 1024, 'KB')
export('spine'); export('neuro')
pickle.dump(M, open(CM / 'm_meshes.pkl', 'wb'))
json.dump(B, open(ROOT / 'src/data/generated/bodies.json', 'w'), ensure_ascii=False, separators=(',', ':'))
