"""First-person (「我的視角」) geometry for both bodies -> adds a 'self' block to src/data/generated/body_{m,f}.json.

Everything is measured on the same web meshes the site renders (tools/calib-meshes/*_meshes.pkl):
 - eye: midpoint between the eyes = nasion level - 1.0 cm, 1.2 cm behind the anterior skin 3.2 cm lateral of the midline
   (approximate: the skin meshes have no eyeball geometry -> flagged 'approx').
 - touch landmarks: bony landmarks already measured in body_{m,f}.json, projected straight forward/back to the skin.
 - costal margin (肋弓): male = lowest point of ribs 7-10 within 1.5 cm of the 4-cun line (BodyParts3D rib meshes);
   female has no rib meshes -> male xiphoid-umbilicus ratio transferred (flagged 'transfer').
 - targets (organs = mesh vertex centroid; chakras = the anchors drawn by the site):
   skin point straight in front of / behind the target, depth = skin -> target distance,
   offset from the nearest touch landmark in WHO proportional cun (chest 9 cun notch->xiphisternal,
   upper abdomen 8 cun xiphisternal->umbilicus, lower abdomen 5 cun umbilicus->pubis, 8 cun between nipples / 4 cun
   to the midclavicular line, back 3 cun midline->medial scapular border) and in finger widths (一夫法: 4 fingers = 3 cun).
Frame: metres, +Y up, +Z anterior, +X = subject's LEFT.
"""
import json, numpy as np
from body import Body

OUT = '/workspace/zen-body-atlas/src/data/generated/'
R = lambda v: [round(float(x), 4) for x in v]
bodies = json.load(open(OUT + 'bodies.json'))
ORGANS = ['heart', 'left_lung', 'right_lung', 'liver', 'gallbladder', 'stomach', 'spleen', 'pancreas', 'small_intestine', 'large_intestine',
          'appendix', 'bladder', 'left_kidney', 'right_kidney', 'thymus', 'uterus']
POSTERIOR = {'left_kidney', 'right_kidney', 'wuming', 'ruyi'}

def run(key, male=None):
    g = json.load(open(OUT + f'body_{key}.json'))
    b = Body(key); P = {k: np.array(v) for k, v in g['landmarks'].items()}; C = g['cun']; mx = g['midlineX']
    parts = bodies[key]['parts']
    # ------------------------------------------------------------------ eye
    ey = P['nasion'][1] - 0.010
    fr = [b.front(mx + s * 0.032, ey) for s in (1, -1)]
    ez = float(np.mean([p[2] for p in fr if p is not None])) - 0.012
    eye = [mx, ey, ez]
    clip = float(P['menton'][1]) - 0.004
    # ------------------------------------------------------------------ landmarks on the skin
    def skin_front(p):
        q = b.front(p[0], p[1]); return None if q is None else np.array(q)
    def skin_back(p):
        q = b.back(p[0], p[1]); return None if q is None else np.array(q)
    LM = {}
    def put(id, p, how, label, face='front'):
        if p is not None: LM[id] = {'pos': R(p), 'how': how, 'label': label, 'face': face}
    put('jugular_notch', skin_front(P['jugular_notch']), g['how']['jugular_notch'], '胸骨上窩（喉嚨下方凹處）')
    put('xiphoid', skin_front(P['xiphoid_tip']), g['how']['xiphoid_tip'], '劍突（胸骨下端）')
    put('umbilicus', P['umbilicus'], g['how']['umbilicus'], '肚臍')
    put('pubic', skin_front(P['pubic_symphysis']), g['how']['pubic_symphysis'], '恥骨聯合上緣')
    for s, sg in (('left', 1), ('right', -1)):
        put('iliac_' + s, skin_back(P['iliac_crest_' + s]) if False else skin_front(P['asis_' + s]), g['how']['asis_' + s], f'髂前上棘（{"我的左" if sg > 0 else "我的右"}側腰前骨突）')
    # lowest point of the costal margin (第 10 肋), touchable at the side of the waist
    for s_, sg in (('left', 1), ('right', -1)):
        if b.has('rib10_left'):
            V = b.verts(f'rib10_{s_}'); p = V[np.argmin(V[:, 1])]; how = 'bone'
            q = b.exit_from_inside(p, [sg, 0, 0.35])
        else:
            mM = male['raw']; y = P['umbilicus'][1] + mM['costal_ratio'] * (P['xiphisternal'][1] - P['umbilicus'][1]); how = 'transfer'
            q = b.exit_from_inside([mx + sg * 0.05, y, 0.09], [sg, 0, 0.35])
        put('costal_' + s_, q, how, f'肋弓最低點（{"我的左" if sg > 0 else "我的右"}側腰，第 10 肋）', 'side')
    costal_ratio = (LM['costal_left']['pos'][1] - P['umbilicus'][1]) if key == 'm' else 0
    costal_ratio = costal_ratio / (P['xiphisternal'][1] - P['umbilicus'][1])
    put('glabella', P['glabella'], g['how']['glabella'], '眉心（兩眉之間）')
    put('perineum', P['perineum'], g['how']['perineum'], '會陰', 'below')
    put('iliac_line', skin_back([mx, (P['iliac_crest_left'][1] + P['iliac_crest_right'][1]) / 2, 0]), g['how']['iliac_crest_left'], '兩側髂嵴最高點連線（背後腰帶高度）', 'back')
    # ------------------------------------------------------------------ vertical cun (front, piecewise WHO units)
    yN, yX, yU, yP = P['jugular_notch'][1], P['xiphisternal'][1], P['umbilicus'][1], P['pubic_symphysis'][1]
    def cun_y(y):  # cun coordinate along the front midline: 0 at umbilicus, + up
        if y >= yX: return 8 + (y - yX) / C['cv_chest']
        if y >= yU: return (y - yU) / C['cv_up']
        return (y - yU) / C['cv_low']
    T = {}
    targets = [(o, 'organ') for o in ORGANS if o in parts] + [(c, 'chakra') for c in g['chakras']]
    for id, kind in targets:
        if kind == 'organ':
            t = np.array(parts[id]['centroid'])
        else:
            c = g['chakras'][id]
            t = np.mean(np.array(c['pair']), axis=0) if 'pair' in c else np.array(c['pos'])
        dx = float(t[0] - mx)
        side = 'mid' if abs(dx) < 0.012 else ('left' if dx > 0 else 'right')
        if id == 'wushi':
            face = 'below'; anchor = 'perineum'; sk = np.array(LM['perineum']['pos']); depth = float(np.linalg.norm(t - sk))
        elif t[1] > clip:
            face = 'head'; anchor = 'glabella'; sk = skin_front(t); depth = float(sk[2] - t[2]) if sk is not None else None
        elif id in POSTERIOR:
            face = 'back'; anchor = 'iliac_line'; sk = skin_back(t); depth = float(t[2] - sk[2])
        else:
            face = 'front'; sk = skin_front(t); depth = float(sk[2] - t[2])
            cands = ['jugular_notch', 'xiphoid', 'umbilicus', 'pubic']
            anchor = min(cands, key=lambda a: abs(LM[a]['pos'][1] - sk[1]))
        a = np.array(LM[anchor]['pos']); ref = sk if sk is not None else t
        e = {'kind': kind, 'target': R(t), 'skin': R(ref), 'face': face, 'side': side, 'anchor': anchor,
             'dyCm': round(float(ref[1] - a[1]) * 100, 1), 'dxCm': round(abs(dx) * 100, 1), 'depthCm': None if depth is None else round(depth * 100, 1)}
        if face == 'front':
            e['dyCun'] = round(cun_y(ref[1]) - cun_y(a[1]), 1); e['dxCun'] = round(abs(dx) / C['ctx_tx'], 1)
        elif face == 'back':
            e['dxCun'] = round(abs(dx) / C['ctx_back'], 1)
        T[id] = e
    g['self'] = {'eye': R(eye), 'eyeHow': 'approx', 'clipY': round(clip, 4), 'landmarks': LM, 'targets': T,
                 'unit': {'cv_chest': C['cv_chest'], 'cv_up': C['cv_up'], 'cv_low': C['cv_low'], 'ctx_tx': C['ctx_tx'], 'ctx_back': C['ctx_back']}}
    json.dump(g, open(OUT + f'body_{key}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(key, 'eye', R(eye), 'clip', round(clip, 3), 'landmarks', len(LM), 'targets', len(T))
    for id, e in T.items(): print(' ', id, e['face'], e['side'], e['anchor'], e.get('dyCun'), e.get('dxCun'), e['dyCm'], e['depthCm'])
    return {'raw': {'costal_ratio': costal_ratio}}

M = run('m'); run('f', male=M)
