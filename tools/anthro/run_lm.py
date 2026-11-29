import numpy as np
from landmarks import Landmarks
M = Landmarks('m'); F = Landmarks('f', male=M)
for L in (M, F):
    print(L.key, {n: (np.round(p, 3).tolist(), L.how[n]) for n, p in L.P.items() if not n.startswith(('spinous', 'sacral'))})
for L in (M, F):
    print(L.key, {k: round(float(v), 4) for k, v in L.S.items() if k.startswith('cun')})
    for sd in ('left', 'right'):
        print(sd, {k: round(float(v), 3) for k, v in L.leg[sd].st.items()}, 'len', round(L.leg[sd].s[-1], 3))
for L in (M, F):
    print(L.key, {k: round(float(v), 4) for k, v in L.S.items() if 'arm' in k})
    for sd in ('left', 'right'):
        print(sd, {k: round(float(v), 3) for k, v in L.arm[sd].st.items()}, 'len', round(L.arm[sd].s[-1], 3), np.round(L.P[f'axilla_{sd}'],3), np.round(L.P[f'acromion_{sd}'],3), np.round(L.P[f'finger_tip_{sd}'],3))
