import sys, pickle, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from landmarks import Landmarks
M = Landmarks('m'); F = Landmarks('f', male=M)
tag = sys.argv[1] if len(sys.argv) > 1 else '0'
for L in (M, F):
    fig, ax = plt.subplots(1, 2, figsize=(16, 14))
    v = L.b.sv
    for a, (i, j) in zip(ax, [(0, 1), (2, 1)]):
        a.scatter(v[::3, i], v[::3, j], s=0.05, c='0.7')
        for sd in ('left', 'right'):
            for limb in (L.arm[sd], L.leg[sd]):
                a.plot(limb.c[:, i], limb.c[:, j], 'g-', lw=0.8)
                for n, sv in limb.st.items():
                    p, _ = limb.at(sv); a.plot(p[i], p[j], 'g^', ms=3)
        for n, p in L.P.items():
            if np.isnan(p).any(): continue
            c = {'bone': 'r', 'skin': 'b', 'transfer': 'm'}.get(L.how[n], 'k')
            a.plot(p[i], p[j], 'o', c=c, ms=2.5)
            if not n.startswith(('spinous', 'sacral')) or i == 2: a.text(p[i] + 0.003, p[j], n, fontsize=4.5)
        a.set_aspect('equal')
    plt.tight_layout(); plt.savefig(f'/workspace/calib/diag/{L.key}_front_{tag}.png', dpi=100)
