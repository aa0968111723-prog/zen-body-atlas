import pickle, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from landmarks import Landmarks
pts, res = pickle.load(open('/workspace/zen-body-atlas/tools/calib-meshes/points.pkl', 'rb'))
M = Landmarks('m'); F = Landmarks('f', male=M)
import sys
for L in (M, F):
    fig, axs = plt.subplots(1, 2, figsize=(16, 9))
    for a, sd in zip(axs, ('left',)*2):
        H = L.hand[sd]; W = H['W']; ax = H['ax']; rad = H['rad']; nrm = H['palm']
        V = L.b.sv[np.linalg.norm(L.b.sv - (W + ax * H['len'] * 0.5), axis=1) < H['len'] * 0.7]
        uv = lambda P: np.c_[(P - W) @ rad, (P - W) @ ax]
        side = (V - W) @ nrm
        sel = side > 0 if a is axs[0] else side < 0
        q = uv(V[sel]); a.scatter(q[:, 0], -q[:, 1], s=0.3, c='0.7')
        for n, p in H['tips'].items():
            u = uv(p[None])[0]; a.plot(u[0], -u[1], 'k^'); a.text(u[0], -u[1], n, fontsize=7)
        for p in pts:
            r = res[L.key][p['code']].get('L')
            if r is None: continue
            r = np.array(r)
            if np.linalg.norm(r - (W + ax * H['len'] * 0.5)) > H['len'] * 0.7: continue
            if ((r - W) @ nrm > 0) != (a is axs[0]) and abs((r - W) @ nrm) > 0.006: continue
            u = uv(r[None])[0]; a.plot(u[0], -u[1], 'ro', ms=3); a.text(u[0], -u[1], p['code'], fontsize=7, color='r')
        a.set_aspect('equal'); a.set_title(f"{L.key} {'palm' if a is axs[0] else 'dorsum'} (x = radial)")
    plt.tight_layout(); plt.savefig(f'/workspace/calib/diag/hand_{L.key}_{sys.argv[1]}.png', dpi=90)
