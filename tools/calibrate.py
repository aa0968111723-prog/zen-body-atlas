"""
Calibrate meridians.json (2-D % silhouette coords) and data.json chakra/organ
positions into the BodyParts3D GLB world frame (metres, Y up, +Z = anterior,
+X = subject's LEFT).  Output: src/data/generated/anatomy3d.json

Method (documented in docs/CALIBRATION.md):
 1. y: piecewise-linear map of the source landmark table -> landmarks measured
    on the skin mesh (vertex, eyes, chin, notch, acromion, axilla, nipple,
    umbilicus, pubis, perineum, knee, malleolus, toes, sole).
 2. torso/head/neck: x% -> u = offset / source half-width(y) -> model x via
    model half-width(y); then an elliptic ray is cast from the body axis
    outward (front view -> anterior half, back view -> posterior half).
 3. limbs: along-limb position from the y map; angle around the limb from the
    classic route (inner-anterior / inner-middle / inner-posterior / outer ...)
    because a 2-D front silhouette cannot express medial-vs-posterior.
 4. hands / feet: finger / toe tips measured on the mesh.
 5. curves: centripetal Catmull-Rom, resampled ~8 mm, every sample snapped
    to the closest skin point and lifted 3.5 mm along the surface normal.
"""
import json, math, numpy as np, trimesh
RAW = '/workspace/anatomy-chakra/3d/tmp/glb_raw/'
SRC = '/workspace/anatomy-chakra/'
skin = trimesh.load(RAW + 'skin.glb', force='mesh')
ray = skin.ray
pq = trimesh.proximity.ProximityQuery(skin)

def first_hit(o, d):
    d = np.asarray(d, float); d = d / np.linalg.norm(d)
    loc, ri, ti = ray.intersects_location([o], [d], multiple_hits=True)
    if len(loc) == 0: return None
    t = (loc - o) @ d
    k = np.argmin(np.where(t > 1e-5, t, 1e9))
    if t[k] > 1e8 or t[k] <= 1e-5: return None
    return loc[k]

# ---------------- model profiles from depth maps -----------------
res = 0.004
XS = np.arange(-0.36, 0.36, res); YS = np.arange(1.66, -0.09, -res)
F = np.load('/workspace/calib/front_z.npy'); B = np.load('/workspace/calib/back_z.npy')
def row(y): return int(np.argmin(abs(YS - y)))
def segs(i):
    r = F[i]; h = ~np.isnan(r); out = []; j = 0
    while j < len(r):
        if h[j]:
            k = j
            while k < len(r) and h[k]: k += 1
            out.append((XS[j], XS[k - 1])); j = k
        else: j += 1
    return out
def seg_containing(i, x):
    for a, b in segs(i):
        if a - 0.006 <= x <= b + 0.006: return a, b
    return None

def torso_hw(y):
    # arms touch the torso in silhouette between ~1.10 and ~1.345 -> manual
    man = [(1.345, 0.205), (1.33, 0.20), (1.30, 0.19), (1.25, 0.168), (1.20, 0.162), (1.15, 0.156), (1.10, 0.152)]
    if 1.10 <= y <= 1.345:
        ys = [m[0] for m in man][::-1]; ws = [m[1] for m in man][::-1]
        return float(np.interp(y, ys, ws))
    s = seg_containing(row(y), 0.0)
    if s is None: return 0.05
    return (s[1] - s[0]) / 2
def depth_at(x, y):
    i = row(y); j = int(np.argmin(abs(XS - x)))
    return F[i, j], B[i, j]
def axis_z(x, y):
    f, b = depth_at(x, y)
    if np.isnan(f) or np.isnan(b):
        return None
    return (f + b) / 2, (f - b) / 2

# ---------------- landmarks (measured on mesh) -----------------
LM = dict(vertex=1.642, eyes=1.548, nose=1.500, mouth=1.455, chin=1.413, notch=1.375,
          acromion=1.330, axilla=1.250, nipple=1.195, umbilicus=0.960, pubis=0.800,
          perineum=0.695, knee=0.420, malleolus=0.012, toes=-0.062, sole=-0.078)
MER_Y = [(0, 1.69), (2.5, LM['vertex']), (9, LM['eyes']), (11, LM['nose']), (12.5, LM['mouth']), (14, LM['chin']),
         (17, LM['notch']), (20, LM['acromion']), (23, LM['axilla']), (28, LM['nipple']), (41, LM['umbilicus']),
         (49.5, LM['pubis']), (51, LM['perineum']), (70, LM['knee']), (90.5, LM['malleolus']), (97, LM['toes']), (100, LM['sole'])]
def mer_y(p):
    a = np.array(MER_Y); return float(np.interp(p, a[:, 0], a[:, 1]))
# arm-length map for points on the arm (source y% -> model y)
ARM_Y = [(20, 1.33), (23, 1.25), (36, 1.06), (50, 0.792), (54, 0.735), (57, 0.66)]
def arm_y(p):
    a = np.array(ARM_Y); return float(np.interp(p, a[:, 0], a[:, 1]))

# source silhouette half-width (in %) for head / neck / torso
SRC_HW = [(2.5, 0.5), (4, 6.5), (6, 9.5), (8, 10.8), (9.5, 11), (11, 10.5), (12.5, 9.2), (14, 7.5), (15.5, 7.5),
          (17, 9), (18.5, 13), (20, 18), (21.5, 16), (23, 14.5), (28, 13.5), (32, 13.2), (38, 12.2), (42, 11.5),
          (46, 12.5), (50, 13.2), (52, 13.2)]
def src_hw(p):
    a = np.array(SRC_HW); return float(np.interp(p, a[:, 0], a[:, 1]))

def torso_point(xp, yp, view):
    y = mer_y(yp)
    u = (xp - 50) / src_hw(yp)
    u = max(-0.985, min(0.985, u))
    a = torso_hw(y)
    az = axis_z(0.0, y)
    if az is None: az = (0.07, 0.08)
    zc, b = az
    sgn = 1 if view == 'front' else -1
    d = np.array([a * u, 0, sgn * b * math.sqrt(max(0.0, 1 - u * u))])
    o = np.array([0.0, y, zc])
    h = first_hit(o, d)
    if h is None: h = o + d
    return h

# ---------------- limbs -----------------
def arm_axis(y):
    """left arm centre (x, zc, rx, rz) at height y"""
    if y >= 1.10:
        # interpolate from y=1.10 measured centre to shoulder joint centre
        x110, z110 = arm_axis(1.098)[:2]
        t = (y - 1.098) / (1.31 - 1.098)
        x = x110 + (0.178 - x110) * min(1, t)
        f, b = depth_at(x + 0.03, y)
        zc = (f + b) / 2 if not (np.isnan(f) or np.isnan(b)) else z110
        return x, zc, 0.045, 0.045
    i = row(y)
    best = None
    for a, b in segs(i):
        c = (a + b) / 2
        if c > 0.165 and (best is None or abs(c - 0.22) < abs((best[0] + best[1]) / 2 - 0.22)):
            best = (a, b)
    if best is None: best = (0.18, 0.26)
    c = (best[0] + best[1]) / 2
    f, bk = depth_at(c, y)
    return c, (f + bk) / 2, (best[1] - best[0]) / 2, (f - bk) / 2
def leg_axis(y):
    i = row(y)
    best = None
    for a, b in segs(i):
        if b > 0.02 and a > -0.01:
            best = (a, b); break
    if best is None: best = (0.03, 0.13)
    c = (best[0] + best[1]) / 2
    f, bk = depth_at(c, y)
    return c, (f + bk) / 2, (best[1] - best[0]) / 2, (f - bk) / 2
def limb_point(axis, y, theta_deg):
    c, zc, rx, rz = axis(y)
    th = math.radians(theta_deg)
    d = np.array([rx * math.sin(th), 0, rz * math.cos(th)])
    o = np.array([c, y, zc])
    h = first_hit(o, d)
    return h if h is not None else o + d

# angle around the limb, 0 = anterior, +90 = lateral (left limb), 180 = posterior
ARM_THETA = dict(LU=38, PC=0, HT=-42, LI=105, TE=165, SI=-140, YANGQIAO=95, YANGWEI=120)
def leg_theta(mid, yp):
    if mid == 'LR': return -35 if yp >= 82 else -82
    if mid == 'SP': return -70 if yp >= 82 else -52
    return dict(ST=22, GB=88, BL=180, KI=-118, YINQIAO=-98, YANGQIAO=100, YINWEI=-105, YANGWEI=95, CHONG=-60)[mid]
# landmark-specific overrides on the leg
LEG_OVR = {'崑崙': 140, '委中': 180, '承山': 180, '外踝前': 55, '內踝前': -60, '解溪': 0, '犢鼻／膝臏': 25,
           '太溪': -125, '照海': -92, '申脈': 92, '金門': 100, '內踝前（中封一帶）': -38, '環跳': 120}

# hand: finger tips (left) measured on mesh; palm columns
TIPS = dict(thumb=(0.330, 0.716, 0.177), index=(0.309, 0.657, 0.195), middle=(0.280, 0.647, 0.203),
            ring=(0.251, 0.661, 0.207), little=(0.221, 0.672, 0.189))
HAND_FINGER = dict(LU='thumb', LI='index', PC='middle', TE='ring', HT='little', SI='little')
PALM_X = dict(thumb=0.305, index=0.292, middle=0.274, ring=0.256, little=0.236)
HAND_SIDE = dict(LU='palm', PC='palm', HT='palm', LI='dorsum', TE='dorsum', SI='dorsum')

def hand_point(mid, yp):
    fing = HAND_FINGER[mid]
    if yp >= 56:
        t = np.array(TIPS[fing]); n = pq.on_surface([t])[0][0]; return n
    y = arm_y(yp)
    x = PALM_X[fing]
    if fing == 'thumb' and yp >= 52.5: x = 0.315
    if mid in ('HT', 'SI') and yp >= 52: x -= 0.008
    if HAND_SIDE[mid] == 'palm':
        h = first_hit(np.array([x, y, 0.6]), [0, 0, -1])
    else:
        h = first_hit(np.array([x, y, -0.4]), [0, 0, 1])
    if h is None: h = pq.on_surface([[x, y, 0.15]])[0][0]
    return h

# toes (left foot)
TOE_X = {55: 0.113, 55.5: 0.113, 56: 0.113, 57: 0.135, 59: 0.155, 60: 0.168}
def toe_tip(xp):
    keys = sorted(TOE_X); k = min(keys, key=lambda q: abs(q - xp)); tx = TOE_X[k]
    v = skin.vertices; b = v[(abs(v[:, 0] - tx) < 0.006) & (v[:, 1] < -0.03)]
    p = b[np.argmax(b[:, 2])]
    return p
def foot_point(mid, pt):
    lm = pt.get('landmark', ''); yp = pt['y']; xp = pt['x']
    if pt['view'] == 'sole':
        # KI1 sole, about 1/3 from toe tip
        h = first_hit(np.array([0.095, -0.2, 0.165]), [0, 1, 0]); return h
    if yp >= 96.5:
        return toe_tip(xp)
    # dorsum / medial foot  (between malleolus and toes)
    t = (yp - 90.5) / (97 - 90.5)
    z = 0.10 + t * 0.12; x = 0.085 + t * 0.03
    if mid in ('SP', 'KI'):  # medial border
        h = first_hit(np.array([x + 0.03, -0.045 if mid == 'KI' else -0.05, z]), [-1, 0, 0]); return h
    h = first_hit(np.array([x + (0.0 if mid == 'LR' else 0.02), 0.3, z]), [0, -1, 0]); return h

HAND_CHANNELS = {'LU', 'LI', 'HT', 'SI', 'PC', 'TE'}
def classify(mid, pt):
    """return (region, params) so that consecutive points of the same region can be
    interpolated in parameter space (keeps the curve on the intended surface)."""
    xp, yp, view = pt['x'], pt['y'], pt['view']
    lm = pt.get('landmark', '')
    if view == 'sole' or yp >= 91.8:
        return 'foot', (mid, pt)
    if mid in HAND_CHANNELS and abs(xp - 50) >= 17.5 and yp >= 23.5:
        if yp >= 50.5:
            return 'hand', (mid, yp)
        return 'arm', (arm_y(yp), ARM_THETA[mid])
    if yp > 51.6:
        th = LEG_OVR.get(lm, None)
        if th is None:
            for k, v in LEG_OVR.items():
                if k in lm: th = v
        if th is None: th = leg_theta(mid, yp)
        return 'leg', (mer_y(yp), th)
    return 'torso_' + view, (xp, yp, view)
def evaluate(region, prm):
    if region == 'foot': return foot_point(*prm)
    if region == 'hand': return hand_point(*prm)
    if region == 'arm': return limb_point(arm_axis, prm[0], prm[1])
    if region == 'leg': return limb_point(leg_axis, prm[0], prm[1])
    return torso_point(*prm)
def lerp_prm(region, a, b, t):
    if region in ('arm', 'leg'):
        return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2])
def dense_path(mid, polyline):
    cls = [classify(mid, pt) for pt in polyline]
    ctrl = [np.asarray(evaluate(r, p), float) for r, p in cls]
    path = [ctrl[0]]
    for i in range(len(cls) - 1):
        (ra, pa), (rb, pb) = cls[i], cls[i + 1]
        if ra == rb and ra in ('arm', 'leg', 'torso_front', 'torso_back'):
            n = max(1, int(np.linalg.norm(ctrl[i + 1] - ctrl[i]) / 0.015))
            for k in range(1, n):
                path.append(np.asarray(evaluate(ra, lerp_prm(ra, pa, pb, k / n)), float))
        path.append(ctrl[i + 1])
    return ctrl, path, [c[0] for c in cls]

# ---------------- curves -----------------
def catmull(P, step=0.008):
    P = [np.asarray(p, float) for p in P]
    if len(P) < 2: return P
    P2 = [P[0] + (P[0] - P[1]) * 0.01] + P + [P[-1] + (P[-1] - P[-2]) * 0.01]
    out = []
    for i in range(1, len(P2) - 2):
        p0, p1, p2, p3 = P2[i - 1], P2[i], P2[i + 1], P2[i + 2]
        def tj(ti, a, b): return ti + max(np.linalg.norm(b - a), 1e-6) ** 0.5
        t0 = 0; t1 = tj(t0, p0, p1); t2 = tj(t1, p1, p2); t3 = tj(t2, p2, p3)
        n = max(2, int(np.linalg.norm(p2 - p1) / step))
        for t in np.linspace(t1, t2, n, endpoint=False):
            A1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
            A2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            A3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2
            B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3
            out.append((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
    out.append(P[-1])
    return out
LIFT = 0.0035
FC = skin.triangles_center
def sub(mask):
    idx = np.where(mask)[0]
    m = skin.submesh([idx], append=True)
    return trimesh.proximity.ProximityQuery(m), m
SUBS = {
    'legL': sub((FC[:, 1] < 0.70) & (FC[:, 0] > 0.0) & (FC[:, 0] < 0.2)),
    'legR': sub((FC[:, 1] < 0.70) & (FC[:, 0] < 0.0) & (FC[:, 0] > -0.2)),
    'armL': sub((FC[:, 1] < 1.12) & (FC[:, 1] > 0.6) & (FC[:, 0] > 0.17)),
    'armR': sub((FC[:, 1] < 1.12) & (FC[:, 1] > 0.6) & (FC[:, 0] < -0.17)),
}
def which(p):
    x, y, z = p
    if y < 0.682 and abs(x) < 0.2: return 'legL' if x > 0 else 'legR'
    if 0.62 < y < 1.10 and abs(x) > 0.178: return 'armL' if x > 0 else 'armR'
    return None
def snap(points):
    pts = np.array(points, float)
    out = np.zeros_like(pts)
    keys = [which(p) for p in pts]
    for key in set(keys):
        sel = np.array([k == key for k in keys])
        if key is None: q, m = pq, skin
        else: q, m = SUBS[key]
        cp, dist, tri = q.on_surface(pts[sel])
        out[sel] = outward(cp, m.face_normals[tri])
    return out
def _hits(o, d, far):
    loc, ri, _ = skin.ray.intersects_location(o, d, multiple_hits=True)
    t = np.einsum('ij,ij->i', loc - o[ri], d[ri])
    return ri, t, far
def outward(cp, n):
    """The skin is a double-walled shell (~2 mm). Orient the normal outward (the side whose ray
    meets fewer walls) and step past the outer wall, then lift LIFT."""
    eps = 1e-4
    o1 = cp + n * eps; o2 = cp - n * eps
    r1, t1, _ = _hits(o1, n, 0); r2, t2, _ = _hits(o2, -n, 0)
    c1 = np.bincount(r1[t1 < 0.35], minlength=len(cp)); c2 = np.bincount(r2[t2 < 0.35], minlength=len(cp))
    d = np.where((c2 < c1)[:, None], -n, n)
    o = cp + d * eps
    ri, t, _ = _hits(o, d, 0)
    step = np.zeros(len(cp))
    for i, tt in zip(ri, t):
        if 0 < tt < 0.006: step[i] = max(step[i], tt)
    return cp + d * (step + LIFT)[:, None]
def smooth(pts, it=2):
    p = np.array(pts)
    for _ in range(it):
        q = p.copy(); q[1:-1] = (p[:-2] + p[1:-1] * 2 + p[2:]) / 4; p = q
    return p

mer = json.load(open(SRC + 'meridians/meridians.json'))
out_mer = []
for group in ('twelve_regular', 'eight_extraordinary'):
    for m in mer[group]:
        mid = m['id']
        ctrl, path, regions = dense_path(mid, m['polyline'])
        side = m.get('polyline_side', 'left')
        sides = ['L'] if side in ('midline', 'belt_loop') else ['L', 'R']
        lines = {}; pts_out = {}
        for s in sides:
            C = [np.array(c) for c in ctrl]; Pth = [np.array(c) for c in path]
            if s == 'R':
                C = [c * np.array([-1, 1, 1]) for c in C]; Pth = [c * np.array([-1, 1, 1]) for c in Pth]
            C = snap(C)
            curve = snap(smooth(snap(catmull(snap(Pth), 0.006)), 3))
            lines[s] = np.round(curve, 4).tolist()
            pts_out[s] = np.round(C, 4).tolist()
        pts_meta = [dict(name=pt.get('landmark', ''), code=pt.get('code')) for pt in m['polyline']]
        out_mer.append(dict(id=mid, group=group, lines=lines, points=pts_out, pointMeta=pts_meta, regions=regions))

# ---------------- organs & chakras -----------------
organs = {}
for name in ['brain', 'heart', 'left_lung', 'right_lung', 'liver', 'spleen', 'left_kidney', 'right_kidney', 'stomach',
             'gallbladder', 'pancreas', 'small_intestine', 'large_intestine', 'bladder', 'esophagus', 'trachea',
             'appendix', 'prostate', 'thymus', 'left_adrenal', 'right_adrenal']:
    g = trimesh.load(RAW + name + '.glb', force='mesh')
    c = g.centroid if g.is_watertight else g.bounds.mean(0)
    organs[name] = dict(center=np.round(g.bounds.mean(0), 4).tolist(), centroid=np.round(g.vertices.mean(0), 4).tolist(),
                        min=np.round(g.bounds[0], 4).tolist(), max=np.round(g.bounds[1], 4).tolist())
br = organs['brain']
# deep-brain landmarks (schematic, no meshes in BodyParts3D pack) -- relative to eye level / nasion depth
deep = dict(third_ventricle=[0.0, 1.566, 0.094], pineal=[0.0, 1.563, 0.072], hypothalamus=[0.0, 1.545, 0.112],
            pituitary=[0.0, 1.528, 0.121])
# navel: front skin at midline
nav_f, nav_b = depth_at(0.0, LM['umbilicus'])
# perineum: lowest torso point on midline (cast up from below)
per = first_hit(np.array([0.0, 0.3, 0.07]), [0, 1, 0])
# lumbar region on back (midline), between navel & perineum (data.json y 43–47 %)
lum_f, lum_b = depth_at(0.0, 0.84)
heart_c = organs['heart']['centroid']
chakra3d = dict(
    mingse=dict(pos=[0.0, LM['umbilicus'], round(float(nav_f) - 0.042, 4)], navel=[0.0, LM['umbilicus'], round(float(nav_f), 4)],
                depthCandidates=[dict(label='一寸三分', depth_m=0.042, note='約 4 cm（1 寸≈3.3 cm 市寸）'),
                                 dict(label='三指寬', depth_m=0.055, note='約 5–6 cm')]),
    wushi=dict(pos=np.round(per + np.array([0, 0.012, 0]), 4).tolist()),
    wuming=dict(pos=[0.0, 0.84, round(float(lum_b) + 0.035, 4)], region=dict(yMin=0.79, yMax=0.89)),
    mingxin=dict(pos=heart_c),
    zhihui=dict(pos=deep['pineal']),
    chanxin=dict(pos=deep['third_ventricle']),
    fayan=dict(pos=deep['hypothalamus'], alt=dict(label='腦下垂體（爭議）', pos=deep['pituitary'])),
    ruyi=dict(pair=[organs['left_kidney']['center'], organs['right_kidney']['center']]),
)
sanjiao = [dict(id='upper', label='上焦', yMin=organs['liver']['max'][1], yMax=LM['chin']),
           dict(id='middle', label='中焦', yMin=LM['umbilicus'], yMax=organs['liver']['max'][1]),
           dict(id='lower', label='下焦', yMin=LM['perineum'], yMax=LM['umbilicus'])]
out = dict(frame=dict(units='m', up='+Y', anterior='+Z', subjectLeft='+X', bounds=np.round(skin.bounds, 4).tolist()),
           landmarks=LM, organs=organs, deep=deep, chakras=chakra3d, sanjiao=sanjiao, meridians=out_mer)
json.dump(out, open('src/data/generated/anatomy3d.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('ok', sum(len(l) for m in out_mer for l in m['lines'].values()), 'pts')
for m in out_mer: print(m['id'], m['regions'])
