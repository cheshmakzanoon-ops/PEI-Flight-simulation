# Finds exact intersections of old 7+2 unmodified vertical rim segments with submitted N112 XZ triangles; no sampling live or choosing a new artistic shoreline.
from pathlib import Path
import numpy as np,json,sys,hashlib
R=Path(sys.argv[1]);s=json.load(open(R/'pins.json'));P=np.fromfile(R/'ground-P.bin','<f4').reshape(-1,3).astype(float)+s['terrain']['origin'];E=np.fromfile(R/'ground-E.bin','<u2').reshape(-1,3);F=P[E];B=np.fromfile(R/'bank-P.bin','<f4').reshape(-1,6,3).astype(float)
def v2(v):return v[:,[0,2]]
def cr(a,b):return a[0]*b[1]-a[1]*b[0]
def join(q):
 w=B[q];a=w[2];b=w[5];a2=a[[0,2]];b2=b[[0,2]];xy=b2-a2;ext=np.vstack((a2,b2));box=((v2(F.min(1))<ext.max(0)+1e-6)&(v2(F.max(1))>ext.min(0)-1e-6)).all(1);runs=[]
 for k in np.flatnonzero(box):
  old=F[k];tri=v2(old);lo=0.;hi=1.;direction=np.sign(cr(tri[1]-tri[0],tri[2]-tri[0]))
  for v,z in zip(tri,np.roll(tri,-1,axis=0)):
   t0=direction*cr(z-v,a2-v);t1=direction*cr(z-v,b2-v)
   if t0<0 and t1<0:lo,hi=1,0;break
   if t0*t1<0:
    u=t0/(t0-t1)
    if t0<0:lo=max(lo,u)
    else:hi=min(hi,u)
  if hi<=lo+1e-10:continue
  def H(u):
   h0,h1,h2=old;v=a2+u*xy;uv=np.linalg.solve(np.stack((tri[1]-tri[0],tri[2]-tri[0]),1),v-tri[0]);base=a[1]+u*(b[1]-a[1]);new=float(h0[1]+np.dot(uv,[h1[1]-h0[1],h2[1]-h0[1]]));return new-base
  dl,dh=H(lo),H(hi)
  if dl<0 and dh<0:pass
  elif dl*dh<0:
   zero=lo+(hi-lo)*dl/(dl-dh);runs.append((float(zero if dl<0 else lo),float(hi if dl<0 else zero),max(0.,dl),max(0.,dh),int(k)))
  else:runs.append((float(lo),float(hi),dl,dh,int(k)))
 runs.sort();length=np.linalg.norm(xy);return {'quad':q,'spanM':length,'positiveBandAreaM2':float(sum((hi-lo)*length*.5*(dl+dh) for lo,hi,dl,dh,k in runs)),'eligibleIntervals':runs, 'pinnedOriginal':w.tolist()}
keys=[1232,1233,1234,1235,1236,1240,1241,1221,1239,1223]
out=[join(x)for x in keys];(R/'stock-only-rim-qualification.json').write_text(json.dumps({'scope':'Dry terrain structural comparison only; true N112 and regular curtain geometry, no applied repair. No classification of real coastal shape. No triangle can be added by this record.','signedParents':s,'bands':out},separators=(',',':'))+'\n')
for j in out:print(j['quad'],round(j['positiveBandAreaM2'],3),[(round(k[0],2),round(k[1],2),round(k[2],2),round(k[3],2)) for k in j['eligibleIntervals']])
