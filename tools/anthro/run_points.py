"""Place all 361 WHO-2008 points on both bodies -> src/data/generated/acupoints.json"""
import json, glob, numpy as np, traceback
from landmarks import Landmarks
from engine import Ctx

MERID = {'LU': ('手太陰肺經', 'Lung'), 'LI': ('手陽明大腸經', 'Large Intestine'), 'ST': ('足陽明胃經', 'Stomach'),
         'SP': ('足太陰脾經', 'Spleen'), 'HT': ('手少陰心經', 'Heart'), 'SI': ('手太陽小腸經', 'Small Intestine'),
         'BL': ('足太陽膀胱經', 'Bladder'), 'KI': ('足少陰腎經', 'Kidney'), 'PC': ('手厥陰心包經', 'Pericardium'),
         'TE': ('手少陽三焦經', 'Triple Energizer'), 'GB': ('足少陽膽經', 'Gallbladder'), 'LR': ('足厥陰肝經', 'Liver'),
         'GV': ('督脈', 'Governor Vessel'), 'CV': ('任脈', 'Conception Vessel')}

def spec():
    out = []
    for f in sorted(glob.glob('who_points_*.txt')):
        for line in open(f, encoding='utf-8'):
            line = line.strip()
            if not line or line.startswith('#'): continue
            code, zh, rule, loc = line.split('|')
            out.append(dict(code=code, zh=zh, rule=rule, loc=loc, mer=''.join(ch for ch in code if ch.isalpha())))
    return out

def env(c, s):
    sd = 'left' if s > 0 else 'right'
    S = lambda f: (lambda *a, **k: f(*a, s, **k))
    e = dict(c=c, s=s, sd=sd, np=np, P=c.P, fp=c.fp(),
             A=S(c.A), Pb=S(c.P_), Lat=S(c.Lat), H=S(c.H), arm=S(c.arm), legY=S(c.legY),
             leg=lambda st, cun, th, u='sl': c.leg(st, cun, th, s, u),
             lv=c.lv, ics=lambda n, x: c.ics(n, x, s if s else 1), clav=lambda x: c.clav_low(x, s if s else 1),
             below=c.below, sp=c.sp, sacral=lambda n: c.P[f'sacral_S{n}'][1],
             nail=S(c.nail), finger=S(c.finger), meta=lambda a, b, t, surf, off=0.0: c.meta(a, b, t, surf, s, off),
             web=S(c.web), tmeta=S(c.thumb_meta), tipc=S(c.tipc),
             footp=lambda u, col, surf, h=None: c.footp(u, col, surf, s, h), toenail=S(c.toenail),
             ear=S(c.ear), neck=lambda y, a: c.neck(y, a, s if s else 1), face=lambda dx, y: c.face(dx, y, s if s else 1),
             ribtip=lambda n: c.rib_tip(n, s), scap=c.scap(s) if s else None, back_at=c.back_at, snap=c.snap,
             toward=c.toward, glut=lambda: c.glut_fold(s), shoulder_top=S(c.shoulder_top),
             axilla_apex=S(c.axilla_apex), mixp=lambda a, b, t: c.snap(np.asarray(a) + (np.asarray(b) - np.asarray(a)) * t), inside=c.inside)
    return e

def run():
    M = Landmarks('m'); F = Landmarks('f', male=M)
    cm = Ctx(M); cf = Ctx(F, male=cm)
    pts = spec(); res = {'m': {}, 'f': {}}; errs = []
    for key, c in (('m', cm), ('f', cf)):
        for p in pts:
            sides = [0] if p['mer'] in ('GV', 'CV') else [1, -1]
            for s in sides:
                try:
                    v = eval(p['rule'], env(c, s))
                    if v is None or np.isnan(np.asarray(v, float)).any(): raise ValueError('no hit')
                    res[key].setdefault(p['code'], {})['LR'[0] if s > 0 else ('R' if s < 0 else 'M')] = np.round(np.asarray(v, float), 4).tolist()
                except Exception as ex:
                    errs.append((key, p['code'], s, repr(ex)[:120]))
    return M, F, cm, cf, pts, res, errs

if __name__ == '__main__':
    M, F, cm, cf, pts, res, errs = run()
    print('errors', len(errs))
    for e in errs: print(' ', e)
    print({k: len(v) for k, v in res.items()})
    import pickle; pickle.dump((pts, res), open('/workspace/zen-body-atlas/tools/calib-meshes/points.pkl', 'wb'))
