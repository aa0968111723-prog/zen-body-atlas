"""Anthropometric landmarks measured on each body's meshes.

Every landmark records how it was obtained:
  'bone'     measured on a skeletal / organ mesh of this body
  'skin'     measured on this body's skin surface geometry
  'transfer' no mesh available on this body -> normalised ratio taken from the
             male (BodyParts3D) skeleton and applied to this body's own frame
"""
import numpy as np
from body import Body

LEVELS = [f'C{i}' for i in range(1, 8)] + [f'T{i}' for i in range(1, 13)] + [f'L{i}' for i in range(1, 7)]

def smooth(a, w):
    k = np.ones(w) / w
    return np.convolve(np.pad(a, w // 2, mode='edge'), k, mode='valid')[:len(a)]

class Landmarks:
    def __init__(self, key, male=None):
        self.b = b = Body(key)
        self.key = key
        self.male = male           # Landmarks of the male body (for transfer ratios)
        self.P = {}                # name -> np.array(3)
        self.how = {}              # name -> 'bone' | 'skin' | 'transfer'
        self.S = {}                # scalars (cun lengths etc.)
        self.run()

    def put(self, name, p, how):
        self.P[name] = np.asarray(p, float); self.how[name] = how

    # --------------------------------------------------------------- midline
    def profiles(self):
        b = self.b
        ys = np.arange(b.sv[:, 1].min() + 0.002, b.sv[:, 1].max() - 0.001, 0.002)
        F = np.full(len(ys), np.nan); B = np.full(len(ys), np.nan)
        for i, y in enumerate(ys):
            p = b.front(self.mx, y); q = b.back(self.mx, y)
            if p is not None: F[i] = p[2]
            if q is not None: B[i] = q[2]
        self.ys, self.F, self.B = ys, F, B

    def run(self):
        b = self.b
        sv = b.sv
        # sagittal midline x: centre of the spine (vertebral bodies) -> robust for asymmetric scans
        vx = [b.verts(f'vert_{l}')[:, 0].mean() for l in LEVELS if b.has(f'vert_{l}')]
        self.mx = float(np.median(vx))
        self.S['midline_x'] = self.mx
        self.put('vertex', sv[np.argmax(sv[:, 1])], 'skin')
        self.put('sole', [self.mx, sv[:, 1].min(), 0], 'skin')
        self.profiles()
        self.spine()
        self.head()
        self.trunk()

    # --------------------------------------------------------------- spine
    def spine(self):
        b = self.b; self.spinous = {}; self.body_c = {}
        for l in LEVELS + ['sacrum', 'coccyx']:
            n = f'vert_{l}' if l in LEVELS else l
            if not b.has(n): continue
            v = b.verts(n)
            c = v.mean(0)
            near = v[np.abs(v[:, 0] - self.mx) < 0.008]
            tip = near[np.argmin(near[:, 2])] if len(near) else v[np.argmin(v[:, 2])]
            if l in LEVELS:
                # vertebral body centre: anterior third of the vertebra (body lies anterior to canal)
                zf = v[:, 2].max(); body = v[v[:, 2] > zf - 0.35 * (zf - v[:, 2].min())]
                self.body_c[l] = body.mean(0)
                self.spinous[l] = tip
                skin = b.back(tip[0], tip[1])
                self.put(f'spinous_{l}', skin if skin is not None else tip, 'bone')
            else:
                self.put(f'{l}_top', v[np.argmax(v[:, 1])], 'bone')
                self.put(f'{l}_bottom', v[np.argmin(v[:, 1])], 'bone')
        # median sacral crest skin points (S1..S4 levels from sacrum length)
        if b.has('sacrum'):
            v = b.verts('sacrum'); top, bot = v[:, 1].max(), v[:, 1].min()
            self.S['sacrum_len'] = top - bot
            for i, f in enumerate([0.12, 0.34, 0.55, 0.73, 0.88]):
                y = top - f * (top - bot)
                band = v[np.abs(v[:, 1] - y) < 0.006]
                zb = band[:, 2].min() if len(band) else v[:, 2].min()
                q = b.back(self.mx, y)
                self.put(f'sacral_S{i+1}', q if q is not None else [self.mx, y, zb], 'bone')

    # --------------------------------------------------------------- head
    def head(self):
        b = self.b; ys, F, B = self.ys, self.F, self.B
        c7 = self.P['spinous_C7']
        h = ys > c7[1] + 0.05
        nose_i = np.nanargmax(np.where(h, F, -9))
        nose = ys[nose_i]
        self.put('nose_tip', [self.mx, nose, F[nose_i]], 'skin')
        # nasion = deepest front point within 5 cm above nose tip; glabella = most prominent point 0.6-3.5 cm above nasion
        up = (ys > nose + 0.01) & (ys < nose + 0.055)
        na = np.nanargmin(np.where(up, F, 9))
        self.put('nasion', [self.mx, ys[na], F[na]], 'skin')
        g = (ys > ys[na] + 0.006) & (ys < ys[na] + 0.035)
        gi = np.nanargmax(np.where(g, F, -9))
        self.put('glabella', [self.mx, ys[gi], F[gi]], 'skin')
        # subnasale: deepest point 0.5-3 cm below nose tip; stomion: next local minimum below; chin = most prominent below
        dn = (ys < nose - 0.008) & (ys > nose - 0.03)
        sn = np.nanargmin(np.where(dn, F, 9))
        self.put('subnasale', [self.mx, ys[sn], F[sn]], 'skin')
        # lips: most prominent between subnasale-0.5cm and -3cm (upper lip), mouth = deepest between lips
        lip = (ys < ys[sn] - 0.004) & (ys > ys[sn] - 0.045)
        prof = np.where(lip, F, np.nan)
        # chin (pogonion): most anterior point 3-7 cm below subnasale
        ch = (ys < ys[sn] - 0.03) & (ys > ys[sn] - 0.075)
        pg = np.nanargmax(np.where(ch, F, -9))
        self.put('pogonion', [self.mx, ys[pg], F[pg]], 'skin')
        # mentolabial sulcus = deepest between lower lip and chin; stomion = deepest between the two lip maxima
        seg = (ys < ys[sn] - 0.004) & (ys > ys[pg])
        zz = np.where(seg, F, np.nan)
        # upper/lower lip maxima
        idx = np.where(seg)[0]
        z = F[idx]
        # local maxima
        lm = [i for i in range(1, len(z) - 1) if z[i] >= z[i - 1] and z[i] >= z[i + 1]]
        if len(lm) >= 2:
            ul = idx[lm[-1]]; ll = idx[lm[-2]]  # ys ascending -> later index is higher
            st = idx[0] + np.argmin(F[idx[0]:]) if False else None
            k = np.arange(ll, ul + 1); st = k[np.argmin(F[k])]
        else:
            st = (sn + pg) // 2
        self.put('stomion', [self.mx, ys[st], F[st]], 'skin')
        # menton (lowest point of chin) : walk down below pogonion until the front profile recedes >2cm
        k = pg
        while k > 0 and not np.isnan(F[k - 1]) and F[pg] - F[k - 1] < 0.025: k -= 1
        self.put('menton', [self.mx, ys[k], F[k]], 'skin')
        # head centre for arcs: midway between nasion depth and back of head at nasion level
        yb = ys[na] - 0.01
        bi = np.argmin(abs(ys - yb))
        self.head_c = np.array([self.mx, yb, (F[bi] + B[bi]) / 2])
        # head width (biparietal / bitragal proxy) at the head-centre level
        loops = b.section(self.head_c, [0, 1, 0])
        best = min(loops, key=lambda L: np.linalg.norm(L.mean(0)[[0, 2]] - self.head_c[[0, 2]]))
        self.S['head_width'] = float(best[:, 0].max() - best[:, 0].min())
        self.S['head_len'] = float(best[:, 2].max() - best[:, 2].min())
        # mid-sagittal scalp arc glabella -> over vertex -> C7 level (18 cun, WHO 2008 p.12)
        self.scalp_arc()

    def scalp_arc(self):
        b = self.b; c = self.head_c
        g = self.P['glabella']; c7 = self.P['spinous_C7']
        a0 = np.arctan2(g[1] - c[1], g[2] - c[2])
        a1 = np.arctan2(c7[1] - c[1], c7[2] - c[2])   # negative-ish, behind
        if a1 > 0: a1 -= 2 * np.pi
        # sweep from a0 up over the top (increasing angle) to a1 + 2pi
        a1 += 2 * np.pi
        pts = []
        for a in np.linspace(a0, a1, 400):
            d = np.array([0, np.sin(a), np.cos(a)])
            p = b.exit_from_inside(c, d)
            if p is not None: pts.append(p)
        pts = np.array(pts)
        # the back end: replace the last point by the actual C7 skin point level crossing
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
        self.arc_pts, self.arc_s = pts, s
        self.S['scalp_arc_18cun'] = float(s[-1])
        self.S['cun_head_sag'] = float(s[-1] / 18)

    def arc_at(self, cun_from_glabella):
        s = cun_from_glabella * self.S['cun_head_sag']
        i = np.clip(np.searchsorted(self.arc_s, s), 1, len(self.arc_s) - 1)
        t = (s - self.arc_s[i - 1]) / max(1e-9, self.arc_s[i] - self.arc_s[i - 1])
        return self.arc_pts[i - 1] * (1 - t) + self.arc_pts[i] * t

    # --------------------------------------------------------------- trunk
    def trunk(self):
        b = self.b; ys, F = self.ys, self.F
        st = b.verts('sternum')
        top = st[np.argmax(st[:, 1])]
        self.put('jugular_notch', b.front(self.mx, top[1]), 'bone')
        # xiphisternal junction: going down the sternum, where its width drops below 45% of max
        yy = np.arange(st[:, 1].max(), st[:, 1].min(), -0.002)
        w = []
        for y in yy:
            band = st[np.abs(st[:, 1] - y) < 0.003]
            w.append(np.ptp(band[:, 0]) if len(band) > 2 else 0)
        w = smooth(np.array(w), 5); mid = len(yy) // 3
        wm = w[mid:2 * mid + mid // 2].max()
        j = mid + np.argmax(w[mid:] < 0.45 * wm) if (w[mid:] < 0.45 * wm).any() else len(yy) - 1
        self.S['sternum_bottom_y'] = float(st[:, 1].min())
        self.put('xiphisternal', b.front(self.mx, yy[j]), 'bone')
        self.put('xiphoid_tip', b.front(self.mx, st[:, 1].min()), 'bone')
        # pubic symphysis superior border
        hb = np.vstack([b.verts(n) for n in ('hip_left', 'hip_right', 'hip_bones') if b.has(n)])
        mid = hb[np.abs(hb[:, 0] - self.mx) < 0.015]
        if len(mid):
            ps = mid[np.argmax(mid[:, 1])]
            self.put('pubic_symphysis', b.front(self.mx, ps[1]), 'bone')
        else:
            self.put('pubic_symphysis', [self.mx, np.nan, np.nan], 'pending')
            ps = [0, hb[:, 1].min()]
        # umbilicus: deepest residual pit of the front midline profile between xiphoid and pubis
        r = (ys > ps[1] + 0.06) & (ys < self.P['xiphisternal'][1] - 0.06)
        if self.key == 'f':
            # HRA VH_F ships a dedicated 'subcutaneous adipose tissue, umbilicus area' mesh -> restrict the search to it
            # y-extent of node 'VH_F_subcutaneous_abdominal_adipose_tissue_umbilicus_area' (HRA VH_F v1.10,
            # measured 2026-11-29 after the rigid shift) - the source GLB is not kept on disk
            r = (ys > 0.85697) & (ys < 0.93056)
        Fz = np.where(r, F, np.nan)
        # pit depth = profile minus the local upper envelope (+-2.4 cm)
        Fn = np.nan_to_num(Fz, nan=-9)
        env = np.array([Fn[max(0, i - 12):i + 13].max() for i in range(len(Fn))])
        res = np.where(r, F - env, np.nan)
        u = np.nanargmin(res)
        self.put('umbilicus', [self.mx, ys[u], F[u]], 'skin')
        # perineum: highest point of the skin between the thighs on the midline (ray cast upward)
        zs = np.arange(-0.05, 0.25, 0.002); hy = []
        for z in zs:
            p = b.enter_from_outside([self.mx, 0.3, z], [0, 1, 0])
            hy.append(p[1] if p is not None and p[1] < self.P['umbilicus'][1] - 0.1 else np.nan)
        hy = np.array(hy); ok = ~np.isnan(hy)
        zr = zs[ok]; zc = (zr.min() + zr.max()) / 2
        k = np.argmin(abs(zs - zc)); self.put('perineum', [self.mx, hy[k], zs[k]], 'skin')
        if self.how['pubic_symphysis'] == 'pending':
            M = self.male
            r = (M.P['umbilicus'][1] - M.P['pubic_symphysis'][1]) / (M.P['umbilicus'][1] - M.P['perineum'][1])
            y = self.P['umbilicus'][1] - r * (self.P['umbilicus'][1] - self.P['perineum'][1])
            self.put('pubic_symphysis', b.front(self.mx, y), 'transfer')
        for side, s in (('left', 1), ('right', -1)):
            hs = hb[(hb[:, 0] - self.mx) * s > 0.04]
            ytop = hs[:, 1].max()
            self.put(f'iliac_crest_{side}', hs[np.argmax(hs[:, 1])], 'bone')
            up = hs[hs[:, 1] > ytop - 0.08]
            self.put(f'asis_{side}', up[np.argmax(up[:, 2])], 'bone')


# ======================================================================= limbs
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)

class Limb:
    """Centre-line of a limb measured from skin cross-sections perpendicular to
    the limb, with landmark stations expressed as arc length along it."""
    def __init__(self, b, start, end, side, step=0.01):
        self.b, self.side = b, side
        pts = []
        a = unit(end - start); n = int(np.linalg.norm(end - start) / step) + 1
        guess = [start + a * step * i for i in range(n)]
        for it in range(2):
            pts = []
            for i, g in enumerate(guess):
                if i == 0: t = unit(guess[1] - guess[0])
                elif i == len(guess) - 1: t = unit(guess[-1] - guess[-2])
                else: t = unit(guess[i + 1] - guess[i - 1])
                loops = b.section(g, t)
                if not loops: pts.append(g); continue
                c = [L.mean(0) for L in loops]
                k = int(np.argmin([np.linalg.norm(x - g) for x in c]))
                pts.append(c[k] if np.linalg.norm(c[k] - g) < 0.06 else g)
            pts = np.array(pts)
            # light smoothing
            sm = pts.copy()
            for i in range(1, len(pts) - 1): sm[i] = (pts[i - 1] + 2 * pts[i] + pts[i + 1]) / 4
            guess = list(sm)
        self.c = np.array(guess)
        self.s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(self.c, axis=0), axis=1))])

    @classmethod
    def polyline(cls, b, joints, side, step=0.005):
        self = cls.__new__(cls); self.b, self.side = b, side
        pts = [joints[0]]
        for a, c in zip(joints[:-1], joints[1:]):
            n = max(2, int(np.linalg.norm(c - a) / step))
            pts += [a + (c - a) * t for t in np.linspace(0, 1, n + 1)[1:]]
        self.c = np.array(pts)
        self.s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(self.c, axis=0), axis=1))])
        return self

    def proj(self, p):
        """arc-length parameter of the centre-line point closest to p (extrapolates past both ends)"""
        best = (9, 0)
        n = len(self.c) - 1
        for i in range(n):
            a, b = self.c[i], self.c[i + 1]; d = b - a
            t = (p - a) @ d / (d @ d)
            lo = -9 if i == 0 else 0; hi = 9 if i == n - 1 else 1
            t = float(np.clip((p - a) @ d / (d @ d), lo, hi))
            q = a + t * d; e = np.linalg.norm(p - q)
            if e < best[0]: best = (e, self.s[i] + t * np.linalg.norm(d))
        return best[1]

    def at(self, s):
        i = int(np.clip(np.searchsorted(self.s, s), 1, len(self.s) - 1))  # extrapolates linearly
        t = (s - self.s[i - 1]) / max(1e-9, self.s[i] - self.s[i - 1])
        return self.c[i - 1] * (1 - t) + self.c[i] * t, unit(self.c[i] - self.c[i - 1])

    def frame(self, s):
        p, a = self.at(s)
        ant = unit(np.array([0, 0, 1.0]) - a * a[2])
        lat = unit(np.cross(a, ant))
        if lat[0] * self.side < 0: lat = -lat
        return p, a, ant, lat

    def surface(self, s, theta_deg):
        p, a, ant, lat = self.frame(s)
        th = np.radians(theta_deg)
        d = np.cos(th) * ant + np.sin(th) * lat
        q = self.b.exit_from_inside(p, d)
        if q is None or np.linalg.norm(q - p) > 0.085:
            # ray left through a fused neighbour (arm against chest / thigh): use the section loop of this limb
            loops = self.b.section(p, a)
            if loops:
                L = min(loops, key=lambda L: np.linalg.norm(L.mean(0) - p))
                rel = L - p; k = int(np.argmax(rel @ d / (np.linalg.norm(rel, axis=1) + 1e-9)))
                q = L[k]
        return q

    def width(self, s):
        p, a, ant, lat = self.frame(s)
        loops = self.b.section(p, a)
        if not loops: return np.nan
        L = min(loops, key=lambda L: np.linalg.norm(L.mean(0) - p))
        return float(np.ptp((L - p) @ lat)), float(np.ptp((L - p) @ ant))


def _legs(self):
    b = self.b; self.leg = {}
    for side, s in (('left', 1), ('right', -1)):
        fe = b.verts(f'femur_{side}'); ti = b.verts(f'tibia_{side}'); fi = b.verts(f'fibula_{side}'); pa = b.verts(f'patella_{side}')
        lat = lambda v: (v[:, 0] - self.mx) * s
        top = fe[fe[:, 1] > fe[:, 1].max() - 0.12]
        self.put(f'greater_trochanter_{side}', top[np.argmax(lat(top))], 'bone')
        head = fe[(fe[:, 1] > fe[:, 1].max() - 0.05)]
        head = head[lat(head) < np.median(lat(head))]
        hip_c = head.mean(0); self.put(f'hip_joint_{side}', hip_c, 'bone')
        bot = fe[fe[:, 1] < fe[:, 1].min() + 0.07]
        self.put(f'med_femoral_epicondyle_{side}', bot[np.argmin(lat(bot))], 'bone')
        self.put(f'lat_femoral_epicondyle_{side}', bot[np.argmax(lat(bot))], 'bone')
        plat = ti[ti[:, 1] > ti[:, 1].max() - 0.012]
        knee_c = plat.mean(0); self.put(f'knee_joint_{side}', knee_c, 'bone')
        self.put(f'patella_apex_{side}', pa[np.argmin(pa[:, 1])], 'bone')
        self.put(f'patella_base_{side}', pa[np.argmax(pa[:, 1])], 'bone')
        tt = ti[(ti[:, 1] < ti[:, 1].max() - 0.025) & (ti[:, 1] > ti[:, 1].max() - 0.08)]
        self.put(f'tibial_tuberosity_{side}', tt[np.argmax(tt[:, 2])], 'bone')
        # lower border of the medial tibial condyle: where the medial flare narrows to 25 % above the shaft
        yy = np.arange(ti[:, 1].max() - 0.005, ti[:, 1].max() - 0.12, -0.003)
        med = np.array([-lat(ti[np.abs(ti[:, 1] - y) < 0.003]).min() if (np.abs(ti[:, 1] - y) < 0.003).sum() > 2 else np.nan for y in yy])
        shaft = np.nanmedian(med[-10:]); mx = np.nanmax(med[:10])
        j = int(np.argmax(med < shaft + 0.25 * (mx - shaft)))
        mc = ti[np.abs(ti[:, 1] - yy[j]) < 0.004]; self.put(f'med_tibial_condyle_lower_{side}', mc[np.argmin(lat(mc))], 'bone')
        tb = ti[ti[:, 1] < ti[:, 1].min() + 0.045]; mm = tb[np.argmin(lat(tb))]
        fb = fi[fi[:, 1] < fi[:, 1].min() + 0.045]; lm = fb[np.argmax(lat(fb))]
        self.put(f'medial_malleolus_{side}', mm, 'bone'); self.put(f'lateral_malleolus_{side}', lm, 'bone')
        ankle_c = (mm + lm) / 2
        # skin projections
        pc = b.exit_from_inside(knee_c, [0, 0, -1]); self.put(f'popliteal_crease_{side}', pc, 'bone')
        # centre-line through skin sections, from just below the perineum to the ankle
        # limb axis through the bone-measured joint centres (hip -> knee -> ankle)
        leg = Limb.polyline(b, [hip_c, knee_c, ankle_c], s)
        leg.st = {'hip': 0.0, 'trochanter': leg.proj(self.P[f'greater_trochanter_{side}']),
                  'knee': leg.proj(knee_c), 'ankle': leg.s[-1],
                  'med_epicondyle': leg.proj(self.P[f'med_femoral_epicondyle_{side}']),
                  'med_condyle_lower': leg.proj(self.P[f'med_tibial_condyle_lower_{side}']),
                  'medial_malleolus': leg.proj(mm), 'lateral_malleolus': leg.proj(lm),
                  'patella_apex': leg.proj(self.P[f'patella_apex_{side}']), 'patella_base': leg.proj(self.P[f'patella_base_{side}'])}
        self.leg[side] = leg
        self.S[f'med_condyle_drop_{side}'] = float(ti[:, 1].max() - yy[j])
        # WHO 2008 proportional bone (cun) lengths of the lower limb
        self.S[f'cun_thigh_lat_{side}'] = (np.linalg.norm(self.P[f'greater_trochanter_{side}'][[1]] - knee_c[[1]])) / 19
        self.S[f'cun_thigh_med_{side}'] = (self.P['pubic_symphysis'][1] - self.P[f'med_femoral_epicondyle_{side}'][1]) / 18
        self.S[f'cun_shank_med_{side}'] = (self.P[f'med_tibial_condyle_lower_{side}'][1] - mm[1]) / 13
        self.S[f'cun_shank_lat_{side}'] = (knee_c[1] - lm[1]) / 16
        # foot
        fv = b.sv[(b.sv[:, 1] < mm[1] + 0.02) & (np.abs(b.sv[:, 0] - ankle_c[0]) < 0.09)]
        fv = fv[(fv[:, 0] - self.mx) * s > 0.01]
        self.put(f'heel_{side}', fv[np.argmin(fv[:, 2])], 'skin')
        self.put(f'toe_tip_{side}', fv[np.argmax(fv[:, 2])], 'skin')
        self.put(f'ankle_center_{side}', ankle_c, 'bone')
Landmarks.legs = _legs
_run0 = Landmarks.run
def _run(self):
    _run0(self); self.legs()
Landmarks.run = _run


def _axilla(self, s):
    """Apex of the axilla: highest horizontal skin section in which the arm loop
    is separated from the torso loop on that side."""
    b = self.b; top = self.P['jugular_notch'][1] + 0.02
    for y in np.arange(top, top - 0.3, -0.003):
        loops = b.section([self.mx, y, 0], [0, 1, 0])
        side = [L for L in loops if (L.mean(0)[0] - self.mx) * s > 0.06]
        trunk = [L for L in loops if abs(L.mean(0)[0] - self.mx) < 0.06]
        if trunk and side:
            T = max(trunk, key=len); A = max(side, key=lambda L: (L.mean(0)[0] - self.mx) * s)
            ti = np.argmax((T[:, 0] - self.mx) * s); ai = np.argmin((A[:, 0] - self.mx) * s)
            # nearest pair across the gap
            from scipy.spatial import cKDTree
            d, j = cKDTree(T).query(A)
            k = int(np.argmin(d))
            return (A[k] + T[j[k]]) / 2, A
    raise RuntimeError('axilla not found')

def _arms(self):
    b = self.b; self.arm = {}
    for side, s in (('left', 1), ('right', -1)):
        ax, Aloop = _axilla(self, s)
        self.put(f'axilla_{side}', ax, 'skin')
        # anterior axillary fold: most anterior point of the gap level on the arm-trunk junction
        fold = b.front(ax[0], ax[1] + 0.004, z0=1.0)
        self.put(f'ant_axillary_fold_{side}', fold if fold is not None else ax, 'skin')
        post = b.back(ax[0], ax[1] + 0.004)
        self.put(f'post_axillary_fold_{side}', post if post is not None else ax, 'skin')
        sv = b.sv
        arm_v = sv[((sv[:, 0] - self.mx) * s > 0.19) & (sv[:, 1] > 0.45)]
        sh = np.array([self.mx + s * 0.17, self.P['jugular_notch'][1], ax[2]])
        ext = arm_v[np.argmax((arm_v[:, 0] - self.mx) * s)]           # hands are the most lateral skin
        hand = arm_v[np.linalg.norm(arm_v - ext, axis=1) < 0.22]
        tip = hand[np.argmax(np.linalg.norm(hand - sh, axis=1))]
        self.put(f'finger_tip_{side}', tip, 'skin')
        start = Aloop.mean(0)
        if b.has(f'humerus_{side}'):
            hu = b.verts(f'humerus_{side}'); ra = b.verts(f'radius_{side}'); ul = b.verts(f'ulna_{side}')
            sj = hu[hu[:, 1] > hu[:, 1].max() - 0.045].mean(0)
            hb = hu[hu[:, 1] < hu[:, 1].min() + 0.025]
            ej = (hb[np.argmax((hb[:, 0] - self.mx) * s)] + hb[np.argmin((hb[:, 0] - self.mx) * s)]) / 2
            wj = (ra[ra[:, 1] < ra[:, 1].min() + 0.012].mean(0) + ul[ul[:, 1] < ul[:, 1].min() + 0.012].mean(0)) / 2
            arm = Limb.polyline(b, [sj, ej, wj, tip], s)
            self.put(f'shoulder_joint_{side}', sj, 'bone')
            self.S[f'sj_off_{side}'] = (sj - b.verts(f'scapula_{side}')[0]) * 0  # placeholder, set below
        else:
            arm = Limb(b, start, tip + unit(start - tip) * 0.005, s, step=0.008)
        # wrist (skin): narrowest section between 45 % and 85 % of the arm length
        ss = np.linspace(0.45, 0.85, 50) * arm.s[-1]
        wd = [arm.width(x)[0] if not isinstance(arm.width(x), float) else 9 for x in ss]
        s_wrist_skin = ss[int(np.argmin(wd))]
        if b.has(f'humerus_{side}'):
            hu = b.verts(f'humerus_{side}'); ra = b.verts(f'radius_{side}'); ul = b.verts(f'ulna_{side}')
            sc = b.verts(f'scapula_{side}')
            lat = lambda v: (v[:, 0] - self.mx) * s
            up = sc[sc[:, 1] > sc[:, 1].max() - 0.04]
            self.put(f'acromion_{side}', up[np.argmax(lat(up))], 'bone')
            hh = hu[hu[:, 1] > hu[:, 1].max() - 0.045]; self.put(f'shoulder_joint_{side}', hh.mean(0), 'bone')
            hb = hu[hu[:, 1] < hu[:, 1].min() + 0.025]
            self.put(f'lat_epicondyle_{side}', hb[np.argmax(lat(hb))], 'bone')
            self.put(f'med_epicondyle_{side}', hb[np.argmin(lat(hb))], 'bone')
            elbow = (self.P[f'lat_epicondyle_{side}'] + self.P[f'med_epicondyle_{side}']) / 2
            rs = ra[ra[:, 1] < ra[:, 1].min() + 0.012]; us = ul[ul[:, 1] < ul[:, 1].min() + 0.012]
            self.put(f'radial_styloid_{side}', ra[np.argmin(ra[:, 1])], 'bone')
            self.put(f'ulnar_styloid_{side}', ul[np.argmin(ul[:, 1])], 'bone')
            wrist = (rs.mean(0) + us.mean(0)) / 2
            ol = ul[ul[:, 1] > ul[:, 1].max() - 0.02]; self.put(f'olecranon_{side}', ol[np.argmin(ol[:, 2])], 'bone')
            cl = b.verts(f'clavicle_{side}')
            self.put(f'clavicle_mid_{side}', (cl[np.argmin(lat(cl))] + cl[np.argmax(lat(cl))]) / 2, 'bone')
            arm.st = {'elbow': arm.proj(elbow), 'wrist': arm.proj(wrist), 'tip': arm.s[-1], 'wrist_skin': s_wrist_skin,
                      'acromion': arm.proj(self.P[f'acromion_{side}']), 'shoulder': 0.0}
            off = self.P[f'acromion_{side}'] - self.shoulder_skin(s)
            self.S[f'acro_off_{side}'] = off * np.array([s, 1, 1])
            self.S[f'sj_off_{side}'] = (sj - self.P[f'acromion_{side}']) * np.array([s, 1, 1])
            # BodyParts3D skin fuses arm and chest down to the axilla gap (~T8 level), so the anterior
            # axillary fold end is placed 9 cun above the cubital crease, with the cun taken from the
            # bone-measured forearm (cubital crease -> wrist crease = 12 cun, WHO 2008).
            cf = (arm.st['wrist'] - arm.st['elbow']) / 12
            arm.st['axilla'] = arm.st['elbow'] - 9 * cf
            p, _ = arm.at(arm.st['axilla'])
            q = b.exit_from_inside(p, [0, 0, 1]); self.put(f'ant_axillary_fold_{side}', q, 'transfer')
            q = b.exit_from_inside(p, [0, 0, -1]); self.put(f'post_axillary_fold_{side}', q, 'transfer')
            self.put(f'axilla_{side}', p, 'transfer')
            how = 'bone'
        else:
            M = self.male; ms = M.arm[side].st
            acro_tmp = self.shoulder_skin(s) + M.S[f'acro_off_{side}'] * np.array([s, 1, 1])
            sj = acro_tmp + M.S[f'sj_off_{side}'] * np.array([s, 1, 1])
            self.put(f'shoulder_joint_{side}', sj, 'transfer')
            # prepend the shoulder joint to the skin centre-line (drop centre-line points closer than 4 cm)
            keep = arm.c[np.linalg.norm(arm.c - sj, axis=1) > 0.04]
            s_w = arm.at(s_wrist_skin)[0]
            arm = Limb.polyline(b, [sj] + list(keep), s, step=0.5)
            st = {'axilla': arm.proj(ax), 'wrist': arm.proj(s_w), 'tip': arm.s[-1], 'wrist_skin': arm.proj(s_w),
                  'acromion': arm.proj(acro_tmp), 'shoulder': 0.0}
            r = (ms['elbow'] - ms['shoulder']) / (ms['wrist'] - ms['shoulder'])
            st['elbow'] = r * st['wrist']
            # as on the male: anterior axillary fold end = 9 cun above the cubital crease (forearm cun);
            # the VH_F skin gap (st['axilla_gap']) sits lower because of soft-tissue apposition.
            st['axilla_gap'] = st['axilla']
            st['axilla'] = st['elbow'] - 9 * (st['wrist'] - st['elbow']) / 12
            p, _ = arm.at(st['axilla'])
            self.put(f'axilla_gap_{side}', self.P[f'axilla_{side}'], 'skin')
            self.put(f'axilla_{side}', p, 'transfer')
            q = b.exit_from_inside(p, [0, 0, 1]); self.put(f'ant_axillary_fold_{side}', q, 'transfer')
            q = b.exit_from_inside(p, [0, 0, -1]); self.put(f'post_axillary_fold_{side}', q, 'transfer')
            arm.st = st
            how = 'transfer'
            # acromion: shoulder-contour point where the top skin profile first descends at 45 deg,
            # corrected by the male (bone acromion - same skin point) offset
            acro = acro_tmp
            self.put(f'acromion_{side}', acro, 'transfer')
            notch = self.P['jugular_notch']
            self.put(f'clavicle_mid_{side}', [(acro[0] + self.mx) / 2, notch[1] + 0.01, notch[2]], 'transfer')
            for n in ('elbow', 'wrist'):
                self.put(f'{n}_center_{side}', arm.at(st[n])[0], how if n == 'elbow' else 'skin')
        self.arm[side] = arm
        self.S[f'cun_upperarm_{side}'] = (arm.st['elbow'] - arm.st['axilla']) / 9
        self.S[f'cun_forearm_{side}'] = (arm.st['wrist'] - arm.st['elbow']) / 12
        self.how[f'arm_{side}'] = how
def _shoulder_skin(self, s, zc=None):
    b = self.b
    zc = self.P['jugular_notch'][2] - 0.09 if zc is None else zc
    xs = np.arange(0.06, 0.32, 0.003); ys = []
    for x in xs:
        p = b.enter_from_outside([self.mx + s * x, 2.0, zc], [0, -1, 0]); ys.append(p[1] if p is not None else np.nan)
    ys = np.array(ys); d = np.gradient(ys, xs)
    i = int(np.argmax((d < -1.0) & (xs > 0.1)))
    return np.array([self.mx + s * xs[i], ys[i], zc])
Landmarks.shoulder_skin = _shoulder_skin
Landmarks.arms = _arms
_run1 = Landmarks.run
def _run2(self):
    _run1(self); self.arms()
Landmarks.run = _run2


def _tips(V, origin, k, r=0.02, min_frac=0.45):
    """k local maxima of distance-from-origin (no vertex within r is farther)."""
    from scipy.spatial import cKDTree
    d = np.linalg.norm(V - origin, axis=1); t = cKDTree(V)
    order = np.argsort(-d); out = []
    for i in order:
        if d[i] < min_frac * d[order[0]]: break
        nb = t.query_ball_point(V[i], r)
        if d[nb].max() <= d[i] + 1e-9 and all(np.linalg.norm(V[i] - o) > r for o in out):
            out.append(V[i])
        if len(out) == k: break
    return out

def _hands(self):
    b = self.b; self.hand = {}
    for side, s in (('left', 1), ('right', -1)):
        A = self.arm[side]
        W, a, ant, lat = A.frame(A.st['wrist'])
        T = self.P[f'finger_tip_{side}']; ax = unit(T - W); ln = float(np.linalg.norm(T - W))
        V = b.sv[np.linalg.norm(b.sv - (W + ax * ln * 0.5), axis=1) < ln * 0.62]
        V = V[(V - W) @ ax > 0]
        rel = V - W; perp = rel - np.outer(rel @ ax, ax)
        V = V[np.linalg.norm(perp, axis=1) < 0.07]
        rel = V - W; along = rel @ ax; perp = rel - np.outer(along, ax); pd = np.linalg.norm(perp, axis=1)
        # four finger tips: local maxima of reach along the hand axis in the distal part
        fing = V[along > 0.6 * ln]
        # finger columns from skin sections across the fingers (each finger = its own small loop)
        e1 = unit(np.cross(ax, [0, 0, 1.0])); e2 = np.cross(ax, e1)
        cols = []
        for f in (0.9, 0.84, 0.78, 0.72, 0.66, 0.6):
            for Lp in b.section(W + ax * f * ln, ax):
                c = Lp.mean(0); r = c - W; pc = np.array([r @ e1, r @ e2])
                if np.linalg.norm(pc) > 0.07 or np.ptp(Lp, axis=0).max() > 0.03: continue
                for col in cols:
                    if np.linalg.norm(col['c'] - pc) < 0.0105: col['n'] += 1; col['c'] = (col['c'] * (col['n'] - 1) + pc) / col['n']; break
                else: cols.append({'c': pc, 'n': 1, 'f': f})
        cols = sorted(cols, key=lambda c: (-c['f'], -c['n']))
        # merge double-wall duplicates & keep the four most distal-reaching columns
        keep = []
        for col in sorted(cols, key=lambda c: -c['n']):
            if all(np.linalg.norm(col['c'] - k['c']) > 0.0105 for k in keep): keep.append(col)
        keep = sorted(keep, key=lambda c: -c['f'])[:4]
        rest = []
        for col in keep:
            r = V - W; pv = np.c_[r @ e1, r @ e2]
            m = np.linalg.norm(pv - col['c'], axis=1) < 0.009
            q = V[m][np.argmax(along[m])]; rest.append(q)
        # thumb tip: farthest from the hand axis in the proximal-middle part, away from the finger tips
        cand = (along > 0.25 * ln) & (along < 0.8 * ln)
        for q in rest: cand &= np.linalg.norm(V - q, axis=1) > 0.02
        thumb = V[cand][np.argmax(pd[cand] + 0.3 * along[cand] / ln * 0.0)]
        rad = unit((thumb - W) - ((thumb - W) @ ax) * ax)
        nrm = unit(np.cross(ax, rad))
        if nrm[2] < 0: nrm = -nrm       # palms face anterior in the anatomical position
        rest = sorted(rest, key=lambda p: (p - W) @ rad, reverse=True)   # radial -> ulnar
        names = ['thumb', 'index', 'middle', 'ring', 'little']
        H = {'W': W, 'ax': ax, 'rad': rad, 'palm': nrm, 'len': ln, 'tips': dict(zip(names, [thumb] + rest))}
        H['fax'] = {n: ax for n in names[1:]}
        H['fax']['thumb'] = unit(thumb - (W + rad * 0.018 + ax * 0.2 * ln))
        for n, p in H['tips'].items(): self.put(f'tip_{n}_{side}', p, 'skin')
        H['Wr'] = b.exit_from_inside(W, rad); H['Wu'] = b.exit_from_inside(W, -rad)
        self.hand[side] = H
Landmarks.hands = _hands

def _feet(self):
    b = self.b; self.foot = {}
    for side, s in (('left', 1), ('right', -1)):
        heel = self.P[f'heel_{side}']; toe = self.P[f'toe_tip_{side}']; ank = self.P[f'ankle_center_{side}']
        mm = self.P[f'medial_malleolus_{side}']
        V = b.sv[(b.sv[:, 1] < mm[1] + 0.01) & (np.abs(b.sv[:, 0] - ank[0]) < 0.08) & ((b.sv[:, 0] - self.mx) * s > 0.005)]
        ax = unit(np.array([toe[0] - heel[0], 0, toe[2] - heel[2]])); ln = float(np.linalg.norm((toe - heel)[[0, 2]]))
        lat = unit(np.cross([0, 1, 0], ax)) * 1.0
        if lat[0] * s < 0: lat = -lat
        front = V[(V - heel) @ ax > 0.6 * ln]
        tips = _tips(front, heel, 5, r=0.007, min_frac=0.8)
        tips = sorted(tips, key=lambda p: (p - heel) @ lat)   # medial -> lateral
        names = ['hallux', 'second', 'third', 'fourth', 'fifth']
        Fh = {'heel': heel, 'ax': ax, 'lat': lat, 'len': ln, 'sole_y': float(V[:, 1].min()), 'tips': dict(zip(names, tips))}
        for n, p in Fh['tips'].items(): self.put(f'toe_{n}_{side}', p, 'skin')
        self.foot[side] = Fh
Landmarks.feet = _feet
_run3 = Landmarks.run
def _run4(self):
    _run3(self); self.hands(); self.feet()
Landmarks.run = _run4
