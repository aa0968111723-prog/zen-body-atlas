"""Meridian surface lines: geodesic (shortest skin path) between consecutive WHO points,
smoothed, kept on the outer skin wall and lifted 2.5 mm along the normal."""
import numpy as np, scipy.sparse as sp
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree

def rng(m, a, b): return [f'{m}{i}' for i in range(a, b + 1)]

# drawing order of each channel (branches = separate paths); classical surface course (WHO 2008 point order)
ROUTES = {
    'LU': [rng('LU', 1, 11)], 'LI': [rng('LI', 1, 20)],
    'ST': [rng('ST', 1, 4) + ['ST5', 'ST6', 'ST7', 'ST8'], ['ST5'] + rng('ST', 9, 45)],
    'SP': [rng('SP', 1, 21)], 'HT': [rng('HT', 1, 9)],
    'SI': [rng('SI', 1, 19)],
    'BL': [rng('BL', 1, 40), ['BL10'] + rng('BL', 41, 54) + ['BL40'] + rng('BL', 55, 67)],
    'KI': [['KI1', 'KI2', 'KI3', 'KI5', 'KI6', 'KI4', 'KI7', 'KI8', 'KI9', 'KI10'] + rng('KI', 11, 27)],
    'PC': [rng('PC', 1, 9)], 'TE': [rng('TE', 1, 23)], 'GB': [rng('GB', 1, 44)], 'LR': [rng('LR', 1, 14)],
    'GV': [rng('GV', 1, 28)], 'CV': [rng('CV', 1, 24)],
    # extraordinary vessels: crossing points after Li Shizhen's Qijing Bamai Kao as tabulated in Deadman,
    # A Manual of Acupuncture (2007), 'The extraordinary vessels'; the line between points is schematic
    'CHONG': [['ST30'] + rng('KI', 11, 21)],
    'DAI': [['LR13', 'GB26', 'GB27', 'GB28']],
    'YINQIAO': [['KI2', 'KI6', 'KI8', 'ST12', 'ST9', 'BL1']],
    'YANGQIAO': [['BL62', 'BL61', 'BL59', 'GB29', 'SI10', 'LI15', 'LI16', 'ST4', 'ST3', 'ST1', 'BL1', 'GB20']],
    'YINWEI': [['KI9', 'SP13', 'SP15', 'SP16', 'LR14', 'CV22', 'CV23']],
    'YANGWEI': [['BL63', 'GB35', 'TE13', 'SI10', 'TE15', 'GB21', 'GB13', 'GB14', 'GB15', 'GB16', 'GB17', 'GB18', 'GB19', 'GB20', 'GV16', 'GV15']],
}
MIDLINE = {'GV', 'CV'}

class Surf:
    def __init__(self, body):
        self.b = body; m = body.skin
        e = m.edges_unique; L = m.edges_unique_length
        n = len(m.vertices)
        self.G = sp.coo_matrix((np.r_[L, L], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr()
        self.V = np.asarray(m.vertices); self.kd = cKDTree(self.V)

    def path(self, a, b):
        ia = self.kd.query(a)[1]; ib = self.kd.query(b)[1]
        if ia == ib: return np.array([a, b])
        d, pred = dijkstra(self.G, indices=ia, return_predecessors=True, limit=np.linalg.norm(a - b) * 3 + 0.05)
        if np.isinf(d[ib]): return np.array([a, b])
        idx = [ib]
        while idx[-1] != ia: idx.append(pred[idx[-1]])
        P = self.V[idx[::-1]].copy(); P[0] = a; P[-1] = b
        return P

    def finish(self, P, step=0.006, lift=0.0025):
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        if s[-1] < 1e-6: return P
        t = np.linspace(0, s[-1], max(2, int(s[-1] / step) + 1))
        Q = np.c_[[np.interp(t, s, P[:, k]) for k in range(3)]].T
        for _ in range(3):
            Q[1:-1] = 0.25 * Q[:-2] + 0.5 * Q[1:-1] + 0.25 * Q[2:]
        out = []
        for q in Q:
            c, n = self.b.snap(q)
            loc, tt, _ = self.b.hits(c + n * 1e-4, n)       # outer wall of a double shell
            if len(tt) and tt[0] < 0.012: c = loc[0]
            out.append(c + n * lift)
        return np.round(np.array(out), 4)

def build(body, res_body):
    S = Surf(body); lines = {}
    for mer, paths in ROUTES.items():
        sides = ['M'] if mer in MIDLINE else ['L', 'R']
        for sd in sides:
            polys = []
            for codes in paths:
                pts = [np.array(res_body[c].get(sd, res_body[c].get('M'))) for c in codes if c in res_body]
                seg = [pts[0]]
                for a, b in zip(pts[:-1], pts[1:]):
                    seg.extend(S.path(a, b)[1:])
                polys.append(S.finish(np.array(seg)).tolist())
            lines.setdefault(mer, {})[sd] = polys
    return lines
