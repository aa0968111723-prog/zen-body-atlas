import numpy as np
res=0.004
xs=np.arange(-0.36,0.36,res); ys=np.arange(1.66,-0.09,-res)
F=np.load('/workspace/calib/front_z.npy'); B=np.load('/workspace/calib/back_z.npy')
cx=np.argmin(abs(xs-0.0))
print('midline front z by y')
for i in range(0,len(ys),5):
  row=F[i]; hit=~np.isnan(row)
  segs=[]; j=0
  while j<len(row):
    if hit[j]:
      k=j
      while k<len(row) and hit[k]: k+=1
      segs.append((round(xs[j],3),round(xs[k-1],3))); j=k
    else: j+=1
  print(f'{ys[i]:.3f} midF={F[i,cx]:.3f} midB={B[i,cx]:.3f} x0.1F={F[i,np.argmin(abs(xs-0.1))]:.3f}', segs)
