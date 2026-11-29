"""WHO-2008 proportional (cun) point placement on a measured body.

All functions return a skin-surface point (metres, model frame). `s` is the
side sign: +1 = subject's left, -1 = right, 0 = midline.
"""
import numpy as np
from landmarks import Landmarks, unit

class Ctx:
    def __init__(self, L, male=None):
        self.L, self.b, self.P, self.S, self.M = L, L.b, L.P, L.S, male
        self.mx = L.mx
        P = self.P
        self.flags = set()
        # ---------------- trunk proportional units (WHO 2008, ch. 'proportional bone measurement')
        self.cv_chest = (P['jugular_notch'][1] - P['xiphisternal'][1]) / 9      # notch -> xiphisternal junction 9 cun
        self.cv_up = (P['xiphisternal'][1] - P['umbilicus'][1]) / 8             # xiphisternal -> umbilicus 8 cun
        self.cv_low = (P['umbilicus'][1] - P['pubic_symphysis'][1]) / 5         # umbilicus -> pubic symphysis 5 cun
        if self.b.has('clavicle_left'):
            self.mcl = {sd: abs(P[f'clavicle_mid_{sd}'][0] - self.mx) for sd in ('left', 'right')}
        else:
            self.mcl = {sd: abs(P[f'clavicle_mid_{sd}'][0] - self.mx) for sd in ('left', 'right')}
        self.ctx_tx = (self.mcl['left'] + self.mcl['right']) / 8               # nipples / midclavicular lines 8 cun apart
        if self.b.has('scapula_left'):
            mb = []
            for sd, sg in (('left', 1), ('right', -1)):
                v = self.b.verts(f'scapula_{sd}'); lo, hi = v[:, 1].min(), v[:, 1].max()
                c = v[(v[:, 1] > lo + 0.25 * (hi - lo)) & (v[:, 1] < hi - 0.3 * (hi - lo))]
                mb.append(np.percentile(abs(c[:, 0] - self.mx), 2))
            self.ctx_back = float(np.mean(mb)) / 3                                # midline -> medial scapular border 3 cun
            self.S['back_over_front'] = self.ctx_back / self.ctx_tx
        else:
            self.ctx_back = self.ctx_tx * male.S['back_over_front']; self.flags.add('back_cun_transfer')
        self.S.update(cv_chest=self.cv_chest, cv_up=self.cv_up, cv_low=self.cv_low, ctx_tx=self.ctx_tx, ctx_back=self.ctx_back)
        # head transverse: between the two mastoid processes 9 cun (bimastoid ~ 0.72 x maximum head breadth)
        self.ch_tx = L.S['head_width'] * 0.72 / 9
        self.ch_sag = L.S['cun_head_sag']

    def side(self, s):
        return 'left' if s > 0 else 'right'

    # ------------------------------------------------------------ trunk levels
    def lv(self, name, cun=0.0):
        """Vertical level: landmark +/- cun (positive = cranial), using the WHO unit of that region."""
        P = self.P
        y0 = P[name][1]
        if name in ('umbilicus',):
            return y0 + cun * (self.cv_up if cun > 0 else self.cv_low)
        if name == 'pubic_symphysis':
            return y0 + cun * self.cv_low
        if name in ('xiphisternal', 'jugular_notch'):
            return y0 + cun * self.cv_chest if cun > 0 or name == 'jugular_notch' else y0 + cun * self.cv_up
        return y0 + cun * self.cv_chest

    def sternal_ics(self, n):
        """level of the n-th intercostal space at the sternal border from the costal notches:
        rib 1 just below the notch, rib 2 at the sternal angle (manubrium ~ 0.32 of notch->xiphisternal),
        ribs 3-7 evenly down to the xiphisternal junction (Gray's Anatomy, surface anatomy of the thorax)."""
        a = self.P['jugular_notch'][1]; xs = self.P['xiphisternal'][1]; Ls = a - xs
        c = {1: a - 0.10 * Ls, 2: a - 0.32 * Ls}
        for k in range(3, 9): c[k] = c[2] + (k - 2) / 5 * (xs - c[2])
        return (c[n] + c[n + 1]) / 2

    def ics(self, n, xcun, s):
        """y of the n-th intercostal space (between rib n and n+1) at the given lateral distance."""
        x = self.mx + s * xcun * self.ctx_tx
        xst = 1.0 * self.ctx_tx
        if self.b.has('rib1_left') or self.b.has('ribs_left'):
            sd = self.side(s); zc = self.P['jugular_notch'][2] - 0.02
            def at(xx):
                def band(k):
                    v = self.b.verts(f'rib{k}_{sd}')
                    w = v[np.abs(v[:, 0] - xx) < 0.006]
                    if len(w) < 4 or w[:, 2].max() < zc - 0.09: return None
                    w = w[w[:, 2] > w[:, 2].max() - 0.025]          # anterior arc of the rib only
                    return (w[:, 1].min(), w[:, 1].max()) if len(w) > 3 else None
                a_, c_ = band(n), band(n + 1)
                return (a_[0] + c_[1]) / 2 if a_ and c_ else None
            v = at(x)
            if v is not None: return v
            # costal cartilages are not in BodyParts3D: interpolate between the sternal border level and the
            # most medial point where both rib bones are present
            vb = None
            for d in np.arange(0.004, 0.09, 0.004):
                for sg in (1, -1):
                    xb = x + sg * s * d
                    if abs(xb - self.mx) < xst: continue
                    vb = at(xb)
                    if vb is not None: break
                if vb is not None: break
            if vb is None: raise ValueError(f'ics {n} at x {x:.3f}')
            vs = self.sternal_ics(n); dx = abs(x - self.mx)
            if abs(xb - self.mx) < dx:          # lateral to the last rib overlap: hold the nearest bone level
                self.flags.add('ics_hold'); return vb
            if dx <= xst: return vs
            t = (dx - xst) / (abs(xb - self.mx) - xst)
            self.flags.add('ics_cartilage_interp')
            return vs + (vb - vs) * t
        # female: transfer the male level normalised notch(0) -> xiphisternal(1) at the same cun offset
        M = self.M; t = (M.P['jugular_notch'][1] - M.ics(n, xcun, s)) / (M.P['jugular_notch'][1] - M.P['xiphisternal'][1])
        self.flags.add('ics_transfer')
        return self.P['jugular_notch'][1] - t * (self.P['jugular_notch'][1] - self.P['xiphisternal'][1])

    def clav_low(self, xcun, s):
        x = self.mx + s * xcun * self.ctx_tx
        if self.b.has('clavicle_left'):
            v = self.b.verts(f'clavicle_{self.side(s)}'); w = v[np.abs(v[:, 0] - x) < 0.008]
            return w[:, 1].min()
        M = self.M; t = (M.P['jugular_notch'][1] - M.clav_low(xcun, s)) / M.cv_chest
        return self.P['jugular_notch'][1] - t * self.cv_chest

    def sp(self, lvl):            # spinous process tip level
        return self.P[f'spinous_{lvl}'][1]

    def below(self, lvl):         # depression below the spinous process of lvl
        order = [f'C{i}' for i in range(1, 8)] + [f'T{i}' for i in range(1, 13)] + [f'L{i}' for i in range(1, 7)]
        nxt = [l for l in order[order.index(lvl) + 1:] if f'spinous_{l}' in self.P]
        # sacrum for the last lumbar vertebra
        last_l = max([l for l in order if l.startswith('L') and f'spinous_{l}' in self.P], key=lambda l: int(l[1:]))
        if lvl == last_l or not nxt: return (self.sp(lvl) + self.P['sacral_S1'][1]) / 2
        return (self.sp(lvl) + self.sp(nxt[0])) / 2


    # ------------------------------------------------------------ trunk surface
    def axis_z(self, y):
        L = self.L; i = int(np.argmin(abs(L.ys - y)))
        f, b = L.F[i], L.B[i]
        if np.isnan(f) or np.isnan(b): return self.P['jugular_notch'][2] - 0.08
        return (f + b) / 2

    def A(self, y, xcun, s):
        x = self.mx + s * xcun * self.ctx_tx
        p = self.b.front(x, y)
        if p is None or (abs(xcun) > 0 and abs(p[0] - x) > 0.01):
            raise ValueError('front miss')
        # guard against hitting the arm in front of the chest
        return p

    def P_(self, y, xcun, s):
        x = self.mx + s * xcun * self.ctx_back
        return self.b.back(x, y)

    def Lat(self, y, ang, s):
        """ray from the trunk axis at height y, angle from anterior (0) toward the side (90 = lateral, 180 = back)."""
        c = np.array([self.mx, y, self.axis_z(y)])
        a = np.radians(ang); d = np.array([s * np.sin(a), 0, np.cos(a)])
        return self.b.exit_from_inside(c, d)

    # ------------------------------------------------------------ head
    def H(self, arc_cun, lat_cun, s):
        """arc_cun along the mid-sagittal scalp from the glabella (anterior hairline = 3, posterior hairline = 15,
        C7 = 18); lat_cun to the side using the head transverse unit."""
        p = self.L.arc_at(arc_cun)
        if lat_cun == 0: return p
        c = self.L.head_c.copy()
        target = lat_cun * self.ch_tx
        # rotate the ray about the anteroposterior line through the head centre until |x| matches
        v = p - c; lo, hi = 0.0, np.radians(100)
        for _ in range(30):
            m = (lo + hi) / 2
            # rotation about the axis through c along the projection of v on the sagittal plane's normal frame
            ax = unit(np.cross(v, [1, 0, 0])) if np.linalg.norm(np.cross(v, [1, 0, 0])) > 1e-6 else np.array([0, 0, 1.0])
            ax = unit(np.cross([1, 0, 0], ax))  # in-plane direction perpendicular to x
            d = unit(np.cos(m) * unit(v) + np.sin(m) * np.array([s, 0, 0]))
            q = self.b.exit_from_inside(c, d)
            if q is None: hi = m; continue
            if abs(q[0] - self.mx) < target: lo = m
            else: hi = m
        return q

    def face(self, dx, y, s):
        """front-facing point: dx = lateral distance in metres, y absolute.  BodyParts3D skin has open
        palpebral fissures; a ray falling into the eye opening is replaced by the nearest lid surface."""
        zmin = self.fp()['ear_z'] + 0.04
        for dy in (0, -0.003, 0.003, -0.006, 0.006, -0.009, 0.009):
            q = self.b.front(self.mx + s * dx, y + dy)
            if q is not None and q[2] > zmin:
                return q if dy == 0 else self.snap(np.array([q[0], y, q[2] - 0.002]))
        return None

    def ray_head(self, y, ang, s, back=0.0):
        """horizontal ray from the head axis at height y, angle from anterior toward the side."""
        c = self.L.head_c.copy(); c[1] = y; c[2] -= back
        a = np.radians(ang); d = np.array([s * np.sin(a), 0, np.cos(a)])
        return self.b.exit_from_inside(c, d)

    # ------------------------------------------------------------ limbs
    def arm(self, st, cun, theta, s):
        A = self.L.arm[self.side(s)]
        s0 = A.st[st]
        unit_ = self.S[f'cun_upperarm_{self.side(s)}'] if st in ('axilla', 'shoulder', 'acromion') or (st == 'elbow' and cun > 0) else self.S[f'cun_forearm_{self.side(s)}']
        # positive cun = toward the shoulder (proximal)
        return A.surface(s0 - cun * unit_, theta)

    def leg(self, st, cun, theta, s, u='sl'):
        G = self.L.leg[self.side(s)]
        unit_ = {'sl': 'cun_shank_lat', 'sm': 'cun_shank_med', 'tl': 'cun_thigh_lat', 'tm': 'cun_thigh_med'}[u]
        unit_ = self.S[f'{unit_}_{self.side(s)}']
        return G.surface(G.st[st] - cun * unit_, theta)

    # ------------------------------------------------------------ misc
    def snap(self, p):
        return self.b.snap(np.asarray(p, float))[0]

    def toward(self, inside, outside_dir):
        return self.b.exit_from_inside(np.asarray(inside, float), outside_dir)

    def legY(self, y, theta, s):
        G = self.L.leg[self.side(s)]
        # centre-line parameter with the requested height (legs are near-vertical)
        ss = np.linspace(G.s[0] - 0.15, G.s[-1], 400)
        ys = np.array([G.at(x)[0][1] for x in ss])
        return G.surface(ss[int(np.argmin(abs(ys - y)))], theta)

    def glut_fold(self, s):
        """gluteal fold: deepest crease of the posterior skin profile on the thigh line, near the perineum level."""
        k = f'glut_{self.side(s)}'
        if k in self.P: return self.P[k]
        x = self.P[f'hip_joint_{self.side(s)}'][0] + s * 0.01
        y0 = self.P['perineum'][1]; ys = np.arange(y0 - 0.1, y0 + 0.08, 0.002); zs = []
        for y in ys:
            q = self.b.back(x, y); zs.append(q[2] if q is not None else np.nan)
        zs = np.array(zs)
        env = np.array([np.nanmin(zs[max(0, i - 10):i + 11]) for i in range(len(zs))])  # most posterior = min z
        res = zs - env                                                           # crease = forward pit
        i = int(np.nanargmax(res)); self.P[k] = np.array([x, ys[i], zs[i]]); self.L.how[k] = 'skin'
        return self.P[k]

    # hand ---------------------------------------------------------------
    FLEN = {'thumb': 0.33, 'index': 0.43, 'middle': 0.47, 'ring': 0.44, 'little': 0.36}   # tip -> MCP, x hand length

    def H_(self, s): return self.L.hand[self.side(s)]

    def mcp(self, f, s):
        H = self.H_(s); return H['tips'][f] - H['fax'][f] * self.FLEN[f] * H['len']

    def hand_cast(self, p, surf, s):
        H = self.H_(s); n = H['palm']; r = H['rad']
        d = {'palm': n, 'dorsum': -n, 'rad': r, 'uln': -r}[surf]
        q = self.b.exit_from_inside(p, d)
        if q is None or np.linalg.norm(q - p) > 0.035:
            q = self.b.enter_from_outside(p + d * 0.03, -d)
        if q is None or np.linalg.norm(q - p) > 0.035: return self.snap(p + d * 0.01)
        return q

    def nail(self, f, edge, s):
        H = self.H_(s); tip = H['tips'][f]; fa = H['fax'][f]
        q = tip - fa * (0.010 if f != 'thumb' else 0.012)
        e = H['rad'] if edge == 'rad' else -H['rad']
        d = unit(e * 0.75 - H['palm'] * 0.65)
        loops = self.b.section(q, fa)
        c = min(loops, key=lambda L: np.linalg.norm(L.mean(0) - q)).mean(0) if loops else q
        return self.b.exit_from_inside(c, d) if self.b.exit_from_inside(c, d) is not None else self.snap(q)

    def tipc(self, f, s): return self.H_(s)['tips'][f]

    def finger(self, f, t, edge, s):
        """t = fraction of the tip->MCP length measured from the tip (1 = MCP joint)."""
        H = self.H_(s); tip = H['tips'][f]; fa = H['fax'][f]
        q = tip - fa * t * self.FLEN[f] * H['len']
        e = {'rad': H['rad'], 'uln': -H['rad'], 'palm': H['palm'], 'dorsum': -H['palm']}[edge]
        d = unit(e - H['palm'] * 0.25) if edge in ('rad', 'uln') else e
        loops = self.b.section(q, fa)
        Lp = min(loops, key=lambda L: np.linalg.norm(L.mean(0) - q)) if loops else None
        c = Lp.mean(0) if Lp is not None and np.ptp(Lp, axis=0).max() < 0.03 else q   # own finger loop, not the palm
        r = self.b.exit_from_inside(c, d)
        if r is None or np.linalg.norm(r - c) > 0.016: r = self.snap(c + d * 0.008)   # fingers touching each other
        return r

    def meta(self, fa_, fb, t, surf, s, off=0.0):
        """point between metacarpals of fingers fa_/fb (or along one if fb is None), t from MCP (0) to wrist (1)."""
        H = self.H_(s); W = H['W']
        m = self.mcp(fa_, s) if fb is None else (self.mcp(fa_, s) + self.mcp(fb, s)) / 2
        col = W + H['rad'] * ((m - W) @ H['rad'])
        p = m + (col - m) * t + H['rad'] * off
        return self.hand_cast(p, surf, s)

    def web(self, fa_, fb, surf, s):
        H = self.H_(s)
        p = (self.mcp(fa_, s) + self.mcp(fb, s)) / 2 + H['ax'] * 0.13 * H['len']   # web ~ proximal-phalanx midpoint
        return self.hand_cast(p, surf, s)

    def thumb_meta(self, t, surf, s):
        """along the first metacarpal: t = 0 at MCP, 1 at the carpometacarpal joint (radial wrist)."""
        H = self.H_(s); m = self.mcp('thumb', s); w = H['Wr'] - H['rad'] * 0.008
        return self.hand_cast(m + (w - m) * t, surf, s)

    # foot ---------------------------------------------------------------
    def F_(self, s): return self.L.foot[self.side(s)]

    def fcol(self, col, s, u):
        Fh = self.F_(s)
        if isinstance(col, str):
            names = col.split('/')
            return np.mean([(Fh['tips'][n] - Fh['heel']) @ Fh['lat'] for n in names])
        # numeric: -1 medial edge ... +1 lateral edge, measured on the skin at that u
        return col

    def footp(self, u, col, surf, s, h=None):
        """u: 0 heel .. 1 toe tip; col: toe name / 'a/b' pair / 'med' / 'lat'; surf: dorsum, sole, med, lat."""
        Fh = self.F_(s); base = Fh['heel'] + Fh['ax'] * u * Fh['len']
        base = base.copy(); base[1] = Fh['sole_y'] + (h if h is not None else 0.025)
        if surf in ('med', 'lat'):
            d = -Fh['lat'] if surf == 'med' else Fh['lat']
            q = self.b.exit_from_inside(base, d)
            if q is None or np.linalg.norm(q - base) > 0.07: q = self.snap(base + d * 0.035)
            return q
        v = self.fcol(col, s, u); p = base + Fh['lat'] * (v - (base - Fh['heel']) @ Fh['lat'])
        if surf == 'dorsum':
            loc, t, _ = self.b.hits(p + np.array([0, 0.3, 0]), [0, -1, 0])
            loc = [l for l in loc if l[1] < Fh['sole_y'] + 0.095]
            return loc[0] if loc else self.snap(p)
        q = self.b.enter_from_outside(p - np.array([0, 0.2, 0]), [0, 1, 0])
        return q if q is not None else self.snap(p)

    def toenail(self, t, edge, s):
        Fh = self.F_(s); tip = Fh['tips'][t]
        q = tip - Fh['ax'] * 0.007; q[1] = max(q[1], Fh['sole_y'] + 0.01)
        e = Fh['lat'] if edge == 'lat' else -Fh['lat']
        d = unit(e * 0.7 + np.array([0, 0.7, 0]))
        c = q - d * 0.006
        r = self.b.exit_from_inside(c, d)
        return r if r is not None and np.linalg.norm(r - q) < 0.02 else self.snap(q + d * 0.004)

    # face / ear / neck ------------------------------------------------------
    def fp(self):
        """facial reference values (anthropometric proportions scaled by this head; see CALIBRATION.md)."""
        if hasattr(self, '_fp'): return self._fp
        P = self.P; sc = self.L.S['head_width'] / 0.152
        d = dict(sc=sc)
        d['pupil_y'] = P['nasion'][1] - 0.012 * sc
        d['pupil_x'] = 0.031 * sc
        d['canthus_out_x'] = 0.045 * sc
        d['ala_y'] = P['subnasale'][1] + 0.007 * sc
        d['ala_x'] = 0.017 * sc
        d['mouth_x'] = 0.024 * sc
        d['brow_y'] = d['pupil_y'] + 0.019 * sc
        d['ear_y'] = (P['nasion'][1] + P['subnasale'][1]) / 2 - 0.006 * sc   # external acoustic meatus ~ between brow and nose base
        d['ear_z'] = self.L.head_c[2] - 0.005 * sc
        d['gonion_y'] = P['menton'][1] + 0.028 * sc
        d['gonion_z'] = d['ear_z'] + 0.006 * sc
        if self.b.has('mandible'):
            v = self.b.verts('mandible'); post = v[v[:, 2] < np.percentile(v[:, 2], 12)]
            g = post[np.argmin(post[:, 1])]; d['gonion_y'], d['gonion_z'] = g[1] + 0.004, g[2] + 0.004
        # larynx
        if self.b.has('thyroid_cartilage'):
            v = self.b.verts('thyroid_cartilage'); d['larynx_y'] = v[np.argmax(v[:, 2])][1]
        else:
            d['larynx_y'] = P['menton'][1] - 0.05
        if self.b.has('hyoid'):
            d['hyoid_y'] = self.b.verts('hyoid')[:, 1].mean()
        else:
            M = self.M; d['hyoid_y'] = d['larynx_y'] + (M.fp()['hyoid_y'] - M.fp()['larynx_y'])
            self.flags.add('hyoid_transfer')
        if self.b.has('cricoid_cartilage'):
            d['cricoid_y'] = self.b.verts('cricoid_cartilage')[:, 1].mean()
        else:
            M = self.M; d['cricoid_y'] = d['larynx_y'] + (M.fp()['cricoid_y'] - M.fp()['larynx_y'])
        self._fp = d; return d

    def ear(self, phi, r, s):
        """point around the external ear: phi from anterior (0) toward superior (90); r metres from the meatus."""
        d = self.fp(); a = np.radians(phi)
        c = np.array([self.mx, d['ear_y'] + r * np.sin(a), d['ear_z'] + r * np.cos(a)])
        return self.b.exit_from_inside(c, [s, 0, 0])

    def neck(self, y, ang, s):
        c = np.array([self.mx, y, self.axis_z(y)])
        a = np.radians(ang); dd = np.array([s * np.sin(a), 0, np.cos(a)])
        return self.b.exit_from_inside(c, dd)

    # ribs -------------------------------------------------------------------
    def rib_tip(self, n, s):
        """y of the free end of rib n (11 or 12) and its angle around the trunk."""
        sd = self.side(s)
        if self.b.has(f'rib{n}_{sd}'):
            v = self.b.verts(f'rib{n}_{sd}')
            head = v[np.argmin(abs(v[:, 0] - self.mx) - 0 * v[:, 2])]
            tip = v[np.argmax(np.linalg.norm(v - head, axis=1))]
            z0 = self.axis_z(tip[1]); ang = np.degrees(np.arctan2(abs(tip[0] - self.mx), tip[2] - z0))
            # express the level relative to the T12 -> L3 spinous tips for transfer
            a, b = self.sp('T12'), self.sp('L3')
            self.S[f'rib{n}_t_{sd}'] = (a - tip[1]) / (a - b); self.S[f'rib{n}_ang_{sd}'] = ang
            return tip[1], ang
        M = self.M; t = M.S.get(f'rib{n}_t_{sd}') or (M.rib_tip(n, s) and M.S[f'rib{n}_t_{sd}'])
        a, b = self.sp('T12'), self.sp('L3'); self.flags.add('rib_transfer')
        return a - t * (a - b), M.S[f'rib{n}_ang_{sd}']

    # scapula (male bone, female: WHO vertebral-level rules) ------------------
    def scap(self, s):
        sd = self.side(s); k = f'_scap_{sd}'
        if hasattr(self, k): return getattr(self, k)
        if self.b.has(f'scapula_{sd}'):
            v = self.b.verts(f'scapula_{sd}')
            lat = (v[:, 0] - self.mx) * s
            inf = v[np.argmin(v[:, 1])]
            # spine of scapula: the most posterior ridge (min z) in the upper half
            up = v[v[:, 1] > np.percentile(v[:, 1], 55)]
            sp_root = up[np.argmin(lat[v[:, 1] > np.percentile(v[:, 1], 55)])]
            ridge = up[np.argsort(up[:, 2])[:60]]
            spine_mid = ridge.mean(0)
            sup = v[np.argmax(v[:, 1] - 0.5 * lat)]
            out = dict(inf=inf, root=sp_root, spine_mid=spine_mid, sup=sup)
        else:
            # WHO 2008 general notes: medial end of the scapular spine ~ T3 spinous level, inferior angle ~ T7
            M = self.M.scap(s); r = self.ctx_back / self.M.ctx_back
            def tr(p, lvl_from, lvl_to):
                return np.array([self.mx + (p[0] - self.M.mx) * r, self.sp(lvl_to) + (p[1] - self.M.sp(lvl_from)), 0])
            out = {k_: tr(p, 'T3', 'T3') for k_, p in M.items()}
            out['inf'] = tr(M['inf'], 'T7', 'T7')
            self.flags.add('scapula_transfer')
        setattr(self, k, out); return out

    def back_at(self, p):
        q = self.b.back(p[0], p[1]); return q if q is not None else self.snap(p)

    def top_at(self, x, z):
        return self.b.enter_from_outside([x, 2.0, z], [0, -1, 0])

    def u_of(self, p, s):
        Fh = self.F_(s); return float((p - Fh['heel']) @ Fh['ax'] / Fh['len'])

    def cglut(self, s):
        g = self.glut_fold(s); pc = self.P[f'popliteal_crease_{self.side(s)}']
        return (g[1] - pc[1]) / 14                     # gluteal fold -> popliteal crease 14 cun

    def shoulder_top(self, frac, s):
        a = self.P['spinous_C7']; b = self.P[f'acromion_{self.side(s)}']
        p = a + (b - a) * frac
        q = self.top_at(p[0], p[2] + 0.01)
        return q if q is not None else self.snap(p)

    def inside(self, p, d):
        c, n = self.b.snap(p); return c - n * d

    def axilla_apex(self, s):
        sd = self.side(s)
        if f'axilla_gap_{sd}' in self.P:                     # VH_F: real gap between arm and chest wall
            return self.snap(self.P[f'axilla_gap_{sd}'])
        A = self.L.arm[sd]; p, a, ant, lat = A.frame(A.st['axilla'])
        self.flags.add('axilla_fused')                       # BodyParts3D: arm skin fused with chest wall
        return self.snap(p - lat * 0.04)
