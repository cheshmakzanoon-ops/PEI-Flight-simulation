from pathlib import Path
import sys,json,gzip,hashlib
import numpy as np
from pyproj import Transformer
from osgeo import ogr
f,k,h=map(Path,sys.argv[1:4]);lock=json.loads((f/'LOCK.json').read_text());sign,tid,off,n,chunk=lock['oldStore'];dire=h/'public/world/buildings'; atlas=json.loads((dire/'index.json').read_text());wire=(dire/'tiles.pack').read_bytes()
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(wire)==atlas['sha256']==sign; t=next(a for a in atlas['tiles'] if a['id']==tid);assert [t['offset'],t['bytes'],t['sha256']]==[off,n,chunk]
part=wire[off:off+n];assert sha(part)==chunk
tr=Transformer.from_crs(4326,2961,always_xy=True)
def inside(coords):
 r=ogr.Geometry(ogr.wkbLinearRing)
 for p in coords:r.AddPoint_2D(*p)
 r.CloseRings();g=ogr.Geometry(ogr.wkbPolygon);g.AddGeometry(r);return g
if (f/'case.json').is_file():
 from case_files import Collection
 case=Collection.read(f/'case.json',lock)
 if case.tile!=t: raise ValueError('Signed atlas entry changed')
 r0,r1=case.native_bounds
else:
 r0,r1=[421024.139,5199955.42],[422023.886,5200955.17]
roster=[]; rejects={}
for i,r in enumerate(json.loads(gzip.decompress(part))['features']):
 reason=''
 if i in lock['excludedBeforeData'] or r.get('holes'):reason='previous/holes'
 a=r['footprint'];p=np.array(tr.transform(*np.asarray(a).T)).T;g=inside(p);v=np.roll(p,-1,axis=0)-p;L=np.linalg.norm(v,axis=1);hgt=np.clip(r['height'],1.3,130);low=np.clip(r.get('minHeight',hgt),.55*hgt,hgt)
 if not reason and len(p)==4 and hgt-low>.65:reason='stock-gable'
 if not reason and (len(p)<3 or not g.IsValid() or not 90<=g.Area()<=8000):reason='shape-area'
 if not reason and not ((p>=np.asarray(r0)+3)&(p<=np.asarray(r1)-3)).all():reason='outside-source'
 if reason:rejects[reason]=rejects.get(reason,0)+1;continue
 sample=np.vstack([a+(b-a)*(np.arange(max(1,int(np.ceil(l*4))))[:,None]+.5)/max(1,int(np.ceil(l*4))) for a,b,l in zip(p,np.roll(p,-1,axis=0),L)])
 o=p.mean(0);u=np.linalg.eigh(np.cov(sample.T))[1][:,-1]
 if u[0]<0 or (u[0]==0 and u[1]<0):u=-u
 at,bt=float(((p-o)@u).min()),float(((p-o)@u).max())
 if bt-at<13:rejects['short']=rejects.get('short',0)+1;continue
 roster.append(dict(row=i,source=r,nativePlan=p.tolist(),origin=o.tolist(),axis=u.tolist(),lo=at,hi=bt,area=g.Area()))
(f/'roster.json').write_text(json.dumps(dict(rows=roster,rejections=rejects,sourceTile=t),indent=1)+'\n')
print('complete preregistered owners',len(roster),[a['row'] for a in roster],rejects)
