import trimesh, numpy as np, sys
from PIL import Image
RAW='/workspace/anatomy-chakra/3d/tmp/glb_raw/'
s=trimesh.load(RAW+'skin.glb',force='mesh')
res=0.004
xs=np.arange(-0.36,0.36,res); ys=np.arange(1.66,-0.09,-res)
X,Y=np.meshgrid(xs,ys)
n=X.size
for side,z0,dz in [('front',1.0,-1.0),('back',-1.0,1.0)]:
  orig=np.stack([X.ravel(),Y.ravel(),np.full(n,z0)],1)
  dirs=np.tile([0,0,dz],(n,1)).astype(float)
  loc,ri,ti=s.ray.intersects_location(orig,dirs,multiple_hits=False)
  depth=np.full(n,np.nan); depth[ri]=loc[:,2]
  D=depth.reshape(X.shape)
  np.save(f'/workspace/calib/{side}_z.npy',D)
  img=np.where(np.isnan(D),0,255).astype(np.uint8)
  im=Image.fromarray(img).convert('RGB')
  # gridlines every 10cm
  a=np.array(im)
  for i,y in enumerate(ys):
    if abs((y*100)%10)<0.2: a[i,::3]=[255,0,0]
  for j,x in enumerate(xs):
    if abs((x*100)%10)<0.2: a[::3,j]=[0,0,255]
  Image.fromarray(a).save(f'/workspace/calib/{side}.png')
print(X.shape)
