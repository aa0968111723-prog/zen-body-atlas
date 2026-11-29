import pickle, time
from body import Body
from lines import build
pts, res = pickle.load(open('/workspace/zen-body-atlas/tools/calib-meshes/points.pkl', 'rb'))
out = {}
for k in 'mf':
    t = time.time(); out[k] = build(Body(k), res[k]); print(k, round(time.time() - t, 1), 's', sum(len(p) for m in out[k].values() for s in m.values() for p in s), 'vertices')
pickle.dump(out, open('/workspace/zen-body-atlas/tools/calib-meshes/lines.pkl', 'wb'))
