#!/usr/bin/env python3
"""Build the male (BodyParts3D 4.0) and female (HuBMAP HRA VH_F united v1.10) layer GLBs.

Frame for both bodies: metres, +Y up, +Z anterior, +X = subject's left.
 - Male: BodyParts3D mm Z-up -> x/1000, z/1000, -y/1000 (same as the original organ pack).
 - Female: HRA is already metres / Y-up / +Z anterior; ONE rigid translation puts the soles on the
   male floor and centres the skin box in z on the male one (no per-organ moves, no scaling).
Outputs public/models/{m,f}/<layer>.glb (Meshopt) and src/data/generated/bodies.json (geometry facts).
"""
from __future__ import annotations
import json, pickle, subprocess, sys, zipfile, io, re
from collections import defaultdict
from pathlib import Path
import numpy as np
import trimesh
import fast_simplification

ROOT = Path(__file__).resolve().parents[1]
BP = Path('/workspace/anatomy-chakra/3d/tmp')
HRA_PKL = Path('/workspace/hra/f_world.pkl')
HRA_GLB = Path('/workspace/hra/3d-vh-f-united.glb')
GT = '/workspace/anatomy-chakra/3d/node_modules/.bin/gltf-transform'
OUT = ROOT / 'public/models'
GEN = ROOT / 'src/data/generated'
FLOOR = -0.078  # male sole height; female is translated onto this floor

def log(*a):
    print(*a, file=sys.stderr, flush=True)

# ---------------------------------------------------------------- simplify / export
def simplify(m: trimesh.Trimesh, budget: int | None) -> trimesh.Trimesh:
    m = trimesh.Trimesh(m.vertices, m.faces, process=True)
    if budget and len(m.faces) > budget:
        v, f = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32), 1 - budget / len(m.faces))
        m = trimesh.Trimesh(v, f, process=True)
    return m

def export_layer(path: Path, meshes: dict[str, trimesh.Trimesh]):
    path.parent.mkdir(parents=True, exist_ok=True)
    sc = trimesh.Scene()
    for name, m in meshes.items():
        sc.add_geometry(m, node_name=name, geom_name=name)
    raw = path.with_suffix('.raw.glb')
    sc.export(raw)
    subprocess.run([GT, 'meshopt', str(raw), str(path), '--level', 'medium'], check=True, capture_output=True)
    raw.unlink()
    log('wrote', path, path.stat().st_size // 1024, 'KB', len(meshes), 'meshes')

def facts(m: trimesh.Trimesh):
    b = m.bounds
    c = m.center_mass if m.is_volume else m.vertices.mean(0)
    return {'min': b[0].round(4).tolist(), 'max': b[1].round(4).tolist(), 'centroid': np.asarray(c).round(4).tolist(), 'faces': int(len(m.faces))}

# ---------------------------------------------------------------- BodyParts3D (male)
class BP3D:
    def __init__(self):
        self.el = {'partof': defaultdict(list), 'isa': defaultdict(list)}
        self.names = {}
        for k in ('partof', 'isa'):
            for line in (BP / f'{k}_element_parts.txt').read_text(errors='replace').splitlines()[1:]:
                c = line.split('\t')
                if len(c) >= 3:
                    self.el[k][c[0]].append(c[2]); self.names[c[0]] = c[1]
        self.zips = {k: zipfile.ZipFile(BP / f'{k}_BP3D_4.0_obj_99.zip') for k in ('partof', 'isa')}
        self.znames = {k: set(z.namelist()) for k, z in self.zips.items()}
        self.cache = {}

    def element(self, fj: str):
        if fj in self.cache: return self.cache[fj]
        for k in ('partof', 'isa'):
            n = f'{k}_BP3D_4.0_obj_99/{fj}.obj'
            if n in self.znames[k]:
                m = trimesh.load(io.BytesIO(self.zips[k].read(n)), file_type='obj', force='mesh', process=False)
                v = np.asarray(m.vertices, float) / 1000.0
                m = trimesh.Trimesh(np.c_[v[:, 0], v[:, 2], -v[:, 1]], m.faces, process=False)
                self.cache[fj] = m
                return m
        return None

    def elements(self, fma: str) -> list[str]:
        e = self.el['partof'].get(fma) or self.el['isa'].get(fma) or []
        return list(dict.fromkeys(e))

    def mesh(self, fmas, exclude: set[str] = frozenset()):
        if isinstance(fmas, str): fmas = [fmas]
        els = []
        for f in fmas: els += [e for e in self.elements(f) if e not in exclude]
        ms = [self.element(e) for e in dict.fromkeys(els)]
        ms = [m for m in ms if m is not None]
        if not ms: return None, []
        return trimesh.util.concatenate(ms), list(dict.fromkeys(els))

def fma_by_name(bp: BP3D, name: str) -> str:
    for k, v in bp.names.items():
        if v == name: return k
    raise KeyError(name)

def canon_level(t):
    t = t.replace('eigth', 'eighth')
    m = re.match(r'([CS])(\d)_segment', t)
    if m: return m.group(1) + m.group(2)
    if t == 'axis': return 'C2'
    for i, o in enumerate(ORD):
        for reg, code in (('cervical', 'C'), ('thoracic', 'T'), ('lumbar', 'L'), ('sacral', 'S')):
            if t.startswith(f'{o}_{reg}'): return f'{code}{i+1}'
    raise ValueError(t)

AUX = {}
ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']

def build_male():
    bp = BP3D()
    layers = defaultdict(dict); info = {}
    def add(layer, name, fmas, budget, exclude=frozenset()):
        m, els = bp.mesh(fmas, exclude)
        if m is None: log('MISSING', name, fmas); return set()
        m = simplify(m, budget); layers[layer][name] = m
        info[name] = {**facts(m), 'layer': layer, 'source': 'BodyParts3D 4.0', 'fma': fmas if isinstance(fmas, str) else ','.join(fmas)}
        return set(els)
    used = set()
    # spine
    verts = [('C1', 'atlas'), ('C2', 'axis')] + [(f'C{i+1}', f'{ORD[i]} cervical vertebra') for i in range(2, 7)] \
        + [(f'T{i+1}', f'{ORD[i]} thoracic vertebra') for i in range(12)] + [(f'L{i+1}', f'{ORD[i]} lumbar vertebra') for i in range(5)]
    for vid, nm in verts:
        used |= add('spine', 'vert_' + vid, fma_by_name(bp, nm), 2600)
    used |= add('spine', 'sacrum', fma_by_name(bp, 'sacrum'), 4000)
    discs = [('C2', 'axis')] + [(f'C{i+1}', f'{ORD[i]} cervical vertebra') for i in range(2, 7)] \
        + [(f'T{i+1}', f'{ORD[i]} thoracic vertebra') for i in range(12)] + [(f'L{i+1}', f'{ORD[i]} lumbar vertebra') for i in range(5)]
    for vid, nm in discs:
        try: used |= add('spine', 'disc_' + vid, fma_by_name(bp, f'intervertebral disk of {nm}'), 500)
        except KeyError: log('no disc', vid)
    # neuro / deep brain
    for name, nm, b in [('spinal_cord', 'spinal cord', 6000), ('pituitary', 'pituitary gland', 1500), ('pineal', 'pineal body', 800),
                        ('hypothalamus', 'hypothalamus', 2500), ('third_ventricle', 'third ventricle', 2000),
                        ('lateral_ventricle_right', 'right lateral ventricle', 4000), ('lateral_ventricle_left', 'left lateral ventricle', 4000),
                        ('fourth_ventricle', 'fourth ventricle', 2000), ('cerebral_aqueduct', 'cerebral aqueduct', 600)]:
        add('neuro', name, fma_by_name(bp, nm), b)
    # vessels & airways
    for name, nm, b in [('aorta', 'aorta', 9000), ('superior_vena_cava', 'superior vena cava', 1500), ('inferior_vena_cava', 'inferior vena cava', 3000),
                        ('pulmonary_trunk', 'pulmonary trunk', 1500), ('bronchus_right', 'right main bronchus', 1500), ('bronchus_left', 'left main bronchus', 1500),
                        ('diaphragm', 'diaphragm', 5000), ('thyroid_cartilage', 'thyroid cartilage', 1500), ('cricoid_cartilage', 'cricoid cartilage', 800),
                        ('hyoid', 'hyoid bone', 800)]:
        try: add('vessels', name, fma_by_name(bp, nm), b)
        except KeyError: log('no', nm)
    # reproductive (male)
    for name, nm, b in [('testis_right', 'right testis', 1500), ('testis_left', 'left testis', 1500),
                        ('corpus_cavernosum', 'corpus cavernosum of penis', 3000), ('corpus_spongiosum', 'corpus spongiosum of penis', 2500)]:
        try: add('repro', name, fma_by_name(bp, nm), b)
        except KeyError: log('no', nm)
    # skeleton (landmarks + layer)
    bones = [('skull', 'skull', 22000), ('mandible', 'mandible', 3000), ('sternum', 'sternum', 2500),
             ('clavicle_right', 'right clavicle', 1200), ('clavicle_left', 'left clavicle', 1200),
             ('scapula_right', 'right scapula', 3000), ('scapula_left', 'left scapula', 3000),
             ('humerus_right', 'right humerus', 3000), ('humerus_left', 'left humerus', 3000),
             ('radius_right', 'right radius', 2000), ('radius_left', 'left radius', 2000),
             ('ulna_right', 'right ulna', 2000), ('ulna_left', 'left ulna', 2000),
             ('hip_right', 'right hip bone', 5000), ('hip_left', 'left hip bone', 5000),
             ('femur_right', 'right femur', 3500), ('femur_left', 'left femur', 3500),
             ('patella_right', 'right patella', 600), ('patella_left', 'left patella', 600),
             ('tibia_right', 'right tibia', 3000), ('tibia_left', 'left tibia', 3000),
             ('fibula_right', 'right fibula', 1500), ('fibula_left', 'left fibula', 1500)]
    for name, nm, b in bones:
        used |= add('skeleton', name, fma_by_name(bp, nm), b)
    ribs = []
    for side in ('right', 'left'):
        rm = [bp.mesh(fma_by_name(bp, f'{side} {o} rib'))[0] for o in ORD]
        for i, m in enumerate(rm):
            AUX[f'rib{i+1}_{side}'] = simplify(m, 1500)
            info[f'rib{i+1}_{side}'] = {**facts(m), 'layer': 'skeleton', 'source': 'BodyParts3D 4.0'}
        layers['skeleton'][f'ribs_{side}'] = simplify(trimesh.util.concatenate(rm), 14000)
        info[f'ribs_{side}'] = {**facts(layers['skeleton'][f'ribs_{side}']), 'layer': 'skeleton'}
        for e in [e for o in ORD for e in bp.elements(fma_by_name(bp, f'{side} {o} rib'))]: used.add(e)
    # hand and foot bones (named concepts)
    pat = re.compile(r'(metacarp|phalanx|scaphoid|lunate|triquetr|pisiform|trapezi|trapezoid|capitate|hamate|metatars|talus|calcaneus|navicular|cuboid|cuneiform|sesamoid)')
    sidep = re.compile(r'\b(right|left)\b')
    groups = defaultdict(list)
    for fma, nm in bp.names.items():
        mm = sidep.search(nm)
        if not mm or not pat.search(nm) or 'artery' in nm or 'vein' in nm or 'ligament' in nm or 'joint' in nm or 'muscle' in nm or 'tendon' in nm: continue
        side = mm.group(1)
        if 'trapezius' in nm: continue
        for e in bp.elements(fma):
            if e in used: continue
            m = bp.element(e)
            if m is None: continue
            cy = float(m.vertices[:, 1].mean())
            kind = 'hand_' if 0.5 < cy < 0.95 else 'foot_' if cy < 0.15 else None
            if kind: used.add(e); groups[kind + side].append(m)
    for g, ms in groups.items():
        m = simplify(trimesh.util.concatenate(ms), 9000)
        layers['skeleton']['bones_' + g] = m
        info['bones_' + g] = {**facts(m), 'layer': 'skeleton', 'source': 'BodyParts3D 4.0'}
    return layers, info

# ---------------------------------------------------------------- HRA (female)
def build_female():
    import pygltflib
    d = pickle.load(open(HRA_PKL, 'rb'))
    g = pygltflib.GLTF2().load_binary(str(HRA_GLB))
    parent = {}
    for i, n in enumerate(g.nodes):
        for c in n.children or []: parent[g.nodes[c].name] = n.name
    def anc(name):
        out = []
        while name in parent: name = parent[name]; out.append(name)
        return out
    skin_v = d['VH_F_skin'][0]
    # rigid translation only: soles on the male floor, skin box centred on the male skin box in z
    shift = np.array([0.0, FLOOR - float(skin_v[:, 1].min()), 0.101 - float(skin_v[:, 2].min() + skin_v[:, 2].max()) / 2])
    log('female shift', shift)
    def M(nodes):
        ms = [trimesh.Trimesh(d[n][0] + shift, d[n][1], process=False) for n in nodes if n in d]
        return trimesh.util.concatenate(ms) if ms else None
    def under(root, filt=lambda n: True):
        return [n for n in d if (n == root or root in anc(n)) and filt(n)]
    layers = defaultdict(dict); info = {}
    def add(layer, name, nodes, budget):
        m = M(nodes)
        if m is None or len(m.faces) == 0: log('MISSING F', name); return
        m = simplify(m, budget); layers[layer][name] = m
        info[name] = {**facts(m), 'layer': layer, 'source': 'HRA VH_F united v1.10', 'nodes': len(nodes)}
    deep = re.compile(r'pineal|HTH|hypothalamus|third_ventricle|lateral_ventricle|fourth_ventricle|cerebral_aqueduct|atrium_of_lateral|horn_of_lateral|body_of_lateral')
    add('core', 'skin', ['VH_F_skin'], 60000)
    add('core', 'brain', under('Allen_brain', lambda n: not deep.search(n)), 30000)
    add('core', 'heart', under('VH_F_heart'), 16000)
    add('core', 'left_lung', under('VH_F_left_lungs_L'), 12000)
    add('core', 'right_lung', under('VH_F_lungs_R'), 14000)
    add('core', 'liver', [n for n in under('VH_F_liver') if 'ligament' not in n and 'couinaud' not in anc(n)[0] if anc(n)], 18000)
    add('core', 'spleen', under('VH_F_spleen'), 5000)
    add('core', 'left_kidney', [n for n in under('VH_F_kidney') if n.endswith('_L') or 'left' in n], 5000)
    add('core', 'right_kidney', [n for n in under('VH_F_kidney') if n.endswith('_R') or 'right' in n], 5000)
    add('core', 'gallbladder', under('VH_F_gallbladder_'), 2500)
    add('core', 'pancreas', under('VH_F_pancreas'), 6000)
    add('core', 'small_intestine', under('VH_F_small_intestine'), 16000)
    add('core', 'large_intestine', [n for n in under('VH_F_colon') if 'appendix' not in n], 14000)
    add('core', 'appendix', ['VH_F_vermiform_appendix'], 800)
    add('core', 'bladder', under('VH_F_urinary_bladder'), 3000)
    add('core', 'trachea', under('VH_F_trachea_of_respiratory_system'), 4000)
    add('core', 'thymus', under('VH_F_thymus'), 2500)
    add('vessels', 'bronchi', under('VH_F_bronchi'), 9000)
    add('vessels', 'larynx', under('VH_F_larynx'), 3000)
    add('vessels', 'aorta', ['VH_F_ascending_aorta', 'VH_F_aortic_arch', 'VH_F_descending_aorta_a', 'VH_F_descending_aorta_b'], 5000)
    add('vessels', 'superior_vena_cava', ['VH_F_superior_vena_cava'], 1200)
    add('vessels', 'inferior_vena_cava', ['VH_F_inferior_vena_cava_a', 'VH_F_inferior_vena_cava_b'], 2500)
    add('vessels', 'pulmonary_trunk', ['VH_F_pulmonary_trunk'], 1200)
    add('vessels', 'common_carotid_left', ['VH_F_left_common_carotid_artery_a', 'VH_F_left_common_carotid_artery_b'], 800)
    add('vessels', 'subclavian_left', ['VH_F_left_subclavian_artery_a', 'VH_F_left_subclavian_artery_b'], 800)
    add('vessels', 'thyroid_cartilage', ['VH_F_thyroid_cartilage'], 1200)
    # deep brain
    add('neuro', 'pineal', [n for n in d if 'pineal_body' in n], 800)
    add('neuro', 'hypothalamus', [n for n in d if re.search(r'HTH|Allen_hypothalamus', n)], 2500)
    add('neuro', 'third_ventricle', [n for n in d if 'third_ventricle' in n], 2000)
    add('neuro', 'lateral_ventricle_left', [n for n in d if re.search(r'lateral_ventricle_L$', n)], 4000)
    add('neuro', 'lateral_ventricle_right', [n for n in d if re.search(r'lateral_ventricle_R$', n)], 4000)
    add('neuro', 'fourth_ventricle', [n for n in d if 'fourth_ventricle' in n], 2000)
    add('neuro', 'cerebral_aqueduct', [n for n in d if 'cerebral_aqueduct' in n], 600)
    for n in under('VH_F_spinal_cord'):
        seg = n.replace('VH_F_', '')
        add('neuro', 'cord_' + canon_level(seg), [n], 600)
    # spine
    for n in under('VH_F_vertebra'):
        m = re.match(r'VH_F_(cervical|thoracic|lumbar)_vertebra_(\d+)', n)
        if m: add('spine', 'vert_' + m.group(1)[0].upper() + m.group(2), [n] + under(n), 2600)
    add('spine', 'sacrum', ['VH_F_sacrum'], 4000)
    add('spine', 'coccyx', ['VH_F_coccyx'], 800)
    for n in [n for n in d if n.startswith('VH_F_intervertebral_disk')]:
        t = n.replace('VH_F_intervertebral_disk_of_', '')
        if t.startswith('VH_F'): continue
        add('spine', 'disc_' + canon_level(t), [n], 500)
    add('skeleton', 'sternum', ['VH_F_sternum', 'VH_F_manubrium'], 2500)
    add('skeleton', 'hip_bones', under('VH_F_ilium'), 12000)
    for bone, b in (('femur', 3500), ('tibia', 3000), ('fibula', 1500), ('patella', 600)):
        for sfx, side in (('L', 'left'), ('R', 'right')):
            add('skeleton', f'{bone}_{side}', [f'VH_F_{bone}_{sfx}'], b)
    # reproductive + breast
    add('repro', 'uterus', under('VH_F_uterus'), 6000)
    add('repro', 'ovary_left', ['VH_F_left_ovary'], 800)
    add('repro', 'ovary_right', ['VH_F_right_ovary'], 800)
    add('repro', 'fallopian_tube_left', under('VH_F_fallopian_tube_L'), 2000)
    add('repro', 'fallopian_tube_right', under('VH_F_fallopian_tube_R'), 2000)
    add('repro', 'vagina', under('VH_F_vagina'), 2000)
    add('repro', 'mammary_left', [n for n in under('VH_F_mammary_gland_L') if 'fat' not in n], 6000)
    add('repro', 'mammary_right', [n for n in under('VH_F_mammary_gland_R') if 'fat' not in n], 6000)
    return layers, info, shift.tolist()

def main():
    which = sys.argv[1:] or ['m', 'f']
    GEN.mkdir(parents=True, exist_ok=True)
    out = json.loads((GEN / 'bodies.json').read_text()) if (GEN / 'bodies.json').exists() else {}
    if 'm' in which:
        layers, info = build_male()
        for ln, ms in layers.items(): export_layer(OUT / 'm' / f'{ln}.glb', ms)
        # core organs come from the original organ pack (same frame); keep their facts too
        core = {}
        for f in sorted((BP / 'glb_raw').glob('*.glb')):
            if f.stem == 'body_organs': continue
            core[f.stem] = trimesh.load(f, force='mesh')
            info[f.stem] = {**facts(core[f.stem]), 'layer': 'core', 'source': 'BodyParts3D 4.0'}
        layers['core'] = core
        pickle.dump({ln: {k: (np.asarray(m.vertices, np.float32), np.asarray(m.faces, np.int32)) for k, m in ms.items()} for ln, ms in list(layers.items()) + [('aux', AUX)]}, open('/workspace/calib/m_meshes.pkl', 'wb'))
        out['m'] = {'source': 'BodyParts3D 4.0 (DBCLS), adult male (TARO)', 'shift': [0, 0, 0], 'parts': info,
                    'layers': {ln: sorted(ms) for ln, ms in layers.items()}}
    if 'f' in which:
        layers, info, shift = build_female()
        for ln, ms in layers.items(): export_layer(OUT / 'f' / f'{ln}.glb', ms)
        pickle.dump({ln: {k: (np.asarray(m.vertices, np.float32), np.asarray(m.faces, np.int32)) for k, m in ms.items()} for ln, ms in layers.items()}, open('/workspace/calib/f_meshes.pkl', 'wb'))
        out['f'] = {'source': 'HuBMAP HRA 3D Reference Object Library, VH_F united v1.10 (Visible Human Female)', 'shift': shift,
                    'parts': info, 'layers': {ln: sorted(ms) for ln, ms in layers.items()}}
    (GEN / 'bodies.json').write_text(json.dumps(out, ensure_ascii=False))

if __name__ == '__main__':
    main()
