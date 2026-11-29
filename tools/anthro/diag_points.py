import sys, pickle, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from body import Body
pts, res = pickle.load(open('/workspace/zen-body-atlas/tools/calib-meshes/points.pkl', 'rb'))
COL = dict(LU='#1f77b4', LI='#ff7f0e', ST='#2ca02c', SP='#d62728', HT='#9467bd', SI='#8c564b', BL='#e377c2', KI='#7f7f7f',
           PC='#bcbd22', TE='#17becf', GB='#000080', LR='#008000', GV='#ff00ff', CV='#800000')
tag = sys.argv[1]; region = sys.argv[2] if len(sys.argv) > 2 else 'all'
box = dict(all=None, head=(1.33, 1.66), trunk=(0.6, 1.4), hand=None, leg=(-0.1, 0.9))[region]
for key in 'mf':
    b = Body(key); v = b.sv
    fig, axs = plt.subplots(1, 3, figsize=(24, 14))
    for a, (i, j, sel, name) in zip(axs, [(0, 1, lambda p: p[2] > -1, 'front'), (0, 1, None, 'back'), (2, 1, None, 'side(left)')]):
        if box: m = (v[:, 1] > box[0]) & (v[:, 1] < box[1])
        else: m = np.ones(len(v), bool)
        vv = v[m]
        if name == 'front': vv = vv[vv[:, 2] > np.median(vv[:, 2])]
        a.scatter(vv[::2, i] if name != 'back' else -vv[::2, i], vv[::2, j], s=0.03, c='0.75')
        for p in pts:
            for sd, q in res[key].get(p['code'], {}).items():
                q = np.array(q)
                if box and not (box[0] < q[1] < box[1]): continue
                if name == 'side(left)' and sd == 'R': continue
                x = q[i] if name != 'back' else -q[i]
                a.plot(x, q[j], 'o', ms=2.6, c=COL[p['mer']])
                if name != 'front' or True:
                    a.text(x + 0.002, q[j], p['code'], fontsize=3.6, color=COL[p['mer']])
        a.set_aspect('equal'); a.set_title(f'{key} {name}')
    plt.tight_layout(); plt.savefig(f'/workspace/calib/diag/pts_{key}_{region}_{tag}.png', dpi=110)
