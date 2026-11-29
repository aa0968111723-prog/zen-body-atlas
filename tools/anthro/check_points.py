import pickle, numpy as np
from body import Body
pts, res = pickle.load(open('/workspace/zen-body-atlas/tools/calib-meshes/points.pkl', 'rb'))
for key in 'mf':
    b = Body(key); mx = np.median([b.verts(f'vert_T{i}')[:, 0].mean() for i in range(1, 13)])
    print('=====', key)
    asym = []
    for p in pts:
        r = res[key][p['code']]
        for sd, q in r.items():
            c, _ = b.snap(np.array(q)); d = np.linalg.norm(c - q)
            if d > 0.004: print('OFF-SKIN', p['code'], sd, round(d, 4))
        if 'L' in r and 'R' in r:
            L, R = np.array(r['L']), np.array(r['R'])
            e = np.array([L[0] - mx + (R[0] - mx), L[1] - R[1], L[2] - R[2]])
            asym.append((np.linalg.norm(e), p['code'], np.round(e, 3)))
    asym.sort(reverse=True)
    print('worst L/R asymmetry:', [(round(a, 3), c, e.tolist()) for a, c, e in asym[:12]])
    # sequential jumps along each meridian (left side)
    for mer in ['LU', 'LI', 'ST', 'SP', 'HT', 'SI', 'BL', 'KI', 'PC', 'TE', 'GB', 'LR', 'GV', 'CV']:
        seq = [p['code'] for p in pts if p['mer'] == mer]
        Q = [np.array(res[key][c].get('L', res[key][c].get('M'))) for c in seq]
        d = [np.linalg.norm(Q[i + 1] - Q[i]) for i in range(len(Q) - 1)]
        big = [(seq[i], seq[i + 1], round(x, 3)) for i, x in enumerate(d) if x > 0.12]
        tiny = [(seq[i], seq[i + 1], round(x, 4)) for i, x in enumerate(d) if x < 0.004]
        if big or tiny: print(mer, 'big', big, 'tiny', tiny)
