import json, numpy as np, trimesh
from PIL import Image, ImageDraw
skin = trimesh.load('/workspace/anatomy-chakra/3d/tmp/glb_raw/skin.glb', force='mesh')
D = json.load(open('src/data/generated/anatomy3d.json'))
S = 500  # px per metre
cols = {}
import colorsys
for i, m in enumerate(D['meridians']):
    r, g, b = colorsys.hsv_to_rgb(i / len(D['meridians']), 0.9, 1.0); cols[m['id']] = (int(r*255), int(g*255), int(b*255))
def render(view, fn):
    W, H = int(0.8 * S), int(1.8 * S)
    img = Image.new('RGB', (W, H), (10, 14, 20)); dr = ImageDraw.Draw(img)
    def P(p):
        x, y, z = p
        if view == 'front': u = x
        elif view == 'back': u = -x
        else: u = z - 0.1  # side (from subject's left): screen right = anterior
        return (W / 2 + u * S, H - (y + 0.1) * S)
    # skin faces painter-ish: draw triangles sorted by depth with shading
    V = skin.vertices; Fc = skin.faces; N = skin.face_normals
    if view == 'front': dvec = np.array([0, 0, 1])
    elif view == 'back': dvec = np.array([0, 0, -1])
    else: dvec = np.array([1, 0, 0])
    depth = V[Fc].mean(1) @ dvec
    order = np.argsort(depth)
    for f in order:
        sh = N[f] @ dvec
        if sh <= 0: continue
        c = int(30 + 90 * sh)
        dr.polygon([P(V[k]) for k in Fc[f]], fill=(c // 2, c, c))
    Fz = np.load('/workspace/calib/front_z.npy'); Bz = np.load('/workspace/calib/back_z.npy')
    XS = np.arange(-0.36, 0.36, 0.004); YS = np.arange(1.66, -0.09, -0.004)
    def visible(p):
        if view == 'side': return True
        i = int(np.argmin(abs(YS - p[1]))); j = int(np.argmin(abs(XS - p[0])))
        if view == 'front': d = Fz[i, j]; return np.isnan(d) or p[2] >= d - 0.012
        d = Bz[i, j]; return np.isnan(d) or p[2] <= d + 0.012
    for m in D['meridians']:
        for s, line in m['lines'].items():
            pts = np.array(line)
            for a, b in zip(pts[:-1], pts[1:]):
                if visible(a) and visible(b):
                    dr.line([P(a), P(b)], fill=cols[m['id']], width=2)
        for s, pp in m['points'].items():
            for p in pp:
                if not visible(p): continue
                q = P(p); dr.ellipse([q[0]-2, q[1]-2, q[0]+2, q[1]+2], fill=(255, 255, 255))
    img.save(fn)
for v in ['front', 'back', 'side']: render(v, f'/workspace/calib/prev_{v}.png')
