"""Geometry helpers on the web-resolution meshes (exactly what the site renders).

Frame: metres, +Y up, +Z anterior, +X = subject's LEFT (both bodies).
"""
import pickle, numpy as np, trimesh

def cluster_segments(segs, tol=1e-6):
    """Group plane-cut segments into connected loops (unordered point sets)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from scipy.spatial import cKDTree
    if len(segs) == 0: return []
    P = segs.reshape(-1, 3); n = len(P)
    t = cKDTree(P); pairs = t.query_pairs(1e-5, output_type='ndarray')
    i = np.concatenate([np.arange(0, n, 2), pairs[:, 0] if len(pairs) else []]).astype(int)
    j = np.concatenate([np.arange(1, n, 2), pairs[:, 1] if len(pairs) else []]).astype(int)
    g = coo_matrix((np.ones(len(i)), (i, j)), shape=(n, n))
    k, lab = connected_components(g, directed=False)
    out = [P[lab == c] for c in range(k)]
    return [o for o in out if len(o) > 6]

class Body:
    def __init__(self, key):
        self.key = key
        self.L = pickle.load(open(f'/workspace/zen-body-atlas/tools/calib-meshes/{key}_meshes.pkl', 'rb'))
        self.skin = self.mesh('skin')
        self.ray = self.skin.ray
        self.pq = trimesh.proximity.ProximityQuery(self.skin)
        self.sv = np.asarray(self.skin.vertices)

    def has(self, name):
        return any(name in ms for ms in self.L.values())

    def mesh(self, name):
        for ms in self.L.values():
            if name in ms:
                v, f = ms[name]
                return trimesh.Trimesh(np.asarray(v, float), f, process=False)
        raise KeyError(name)

    def verts(self, name):
        for ms in self.L.values():
            if name in ms: return np.asarray(ms[name][0], float)
        raise KeyError(name)

    # ---------------- ray casting ----------------
    def hits(self, o, d):
        d = np.asarray(d, float); d = d / np.linalg.norm(d); o = np.asarray(o, float)
        loc, _, ti = self.ray.intersects_location([o], [d], multiple_hits=True)
        if len(loc) == 0: return np.zeros((0, 3)), np.zeros(0), np.zeros(0, int)
        t = (loc - o) @ d
        k = np.argsort(t); loc, t, ti = loc[k], t[k], ti[k]
        m = t > 1e-6
        return loc[m], t[m], ti[m]

    def exit_from_inside(self, o, d, gap=0.015):
        """Ray from a point inside a body part outward: the outermost hit of the
        first cluster of hits (handles the double-walled skin shell)."""
        loc, t, _ = self.hits(o, d)
        if len(t) == 0: return None
        j = 0
        while j + 1 < len(t) and t[j + 1] - t[j] < gap: j += 1
        return loc[j]

    def enter_from_outside(self, o, d):
        loc, t, _ = self.hits(o, d)
        return loc[0] if len(t) else None

    def front(self, x, y, z0=1.0):
        return self.enter_from_outside([x, y, z0], [0, 0, -1])

    def back(self, x, y, z0=-1.0):
        return self.enter_from_outside([x, y, z0], [0, 0, 1])

    def snap(self, p):
        c, _, tri = self.pq.on_surface([p])
        return c[0], self.skin.face_normals[tri[0]]

    def section(self, origin, normal):
        """Closed loops of the skin cut by a plane -> list of (N,3) arrays."""
        segs = trimesh.intersections.mesh_plane(self.skin, plane_normal=normal, plane_origin=origin)
        return cluster_segments(segs)
