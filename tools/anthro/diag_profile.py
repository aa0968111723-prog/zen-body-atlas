import sys, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from landmarks import Landmarks
k = sys.argv[1]
try:
    L = Landmarks(k)
except Exception as e:
    print('ERR', e); raise
fig, ax = plt.subplots(1, 2, figsize=(10, 14))
for a, (y0, y1) in zip(ax, [(0.7, 1.35), (1.35, 1.66)]):
    m = (L.ys > y0) & (L.ys < y1)
    a.plot(L.F[m], L.ys[m], 'k-', lw=0.8); a.plot(L.B[m], L.ys[m], 'b-', lw=0.8)
    for n, p in L.P.items():
        if y0 < p[1] < y1 and abs(p[0] - L.mx) < 0.02:
            a.plot(p[2], p[1], 'ro', ms=3); a.text(p[2] + 0.004, p[1], n, fontsize=6)
    a.set_aspect('equal'); a.grid(alpha=.3)
plt.savefig(f'/workspace/calib/diag/{k}_profile_{sys.argv[2] if len(sys.argv)>2 else 0}.png', dpi=110)
