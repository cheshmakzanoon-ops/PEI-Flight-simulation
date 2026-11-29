#!/usr/bin/env python3
"""Independent overlay of old native float32 half-faces and old optional overview; no graphics."""
import hashlib,gzip,json,math,sys,pathlib,collections
import numpy as np
from osgeo import ogr
D=pathlib.Path(sys.argv[1]);s=json.loads(gzip.decompress((D/'stock-and-overview.json.gz').read_bytes()))
def polygon(ps):
 ring=ogr.Geometry(ogr.wkbLinearRing)
 for x,z in ps:ring.AddPoint_2D(float(x),float(z))
 ring.CloseRings();p=ogr.Geometry(ogr.wkbPolygon);p.AddGeometry(ring);return p
def clip(ps,f):
 if not ps:return []
 out=[];a=ps[-1];pa=f(a)
 for b in ps:
  pb=f(b)
  if (pa<0)!=(pb<0):
   # Canonical order of crossings for the same edge in differently wound faces.
   aa,bb,va,vb=(a,b,pa,pb) if tuple(a)<tuple(b) else (b,a,pb,pa)
   out.append(aa+(bb-aa)*(va/(va-vb)))
  if pb>=0:out.append(b)
  a,pa=b,pb
 return out
def cores(grp):
 pieces=ogr.Geometry(ogr.wkbMultiPolygon)
 for r in grp:
  X,Y,Z,V=r['xz'];nw,ne,sw,se=r['h0'];C=np.array(r['child']);sign=1 if r['center'][1]>r['old'] else -1
  base=lambda p: ((p[0]-X)/(Y-X),(p[2]-Z)/(V-Z))
  diag=lambda p: 1-sum(base(p))
  for z in range(4):
   for x in range(4):
    a=5*z+x
    for face in ([a,a+5,a+1],[a+5,a+6,a+1]):
     for half in (0,1):
      def delta(p):
       u,v=base(p)
       oy=nw+(ne-nw)*u+(sw-nw)*v if half==0 else se+(sw-se)*(1-u)+(ne-se)*(1-v)
       return sign*(p[1]-oy)-.75
      side=clip([C[j] for j in face],lambda p:diag(p)*(1 if half==0 else -1))
      ob=clip(side,delta)
      if len(ob)>=3:
       poly=polygon([(p[0],p[2]) for p in ob])
       if poly.GetArea()>1e-12:pieces.AddGeometry(poly)
 if not pieces.GetGeometryCount():return [0,0,0]
 out=pieces.UnionCascaded()
 if out is None:raise ValueError("polygon overlay")
 def areas(g):
  if g.GetGeometryName()=='POLYGON':return [g.GetArea()]
  return [v for i in range(g.GetGeometryCount()) for v in areas(g.GetGeometryRef(i))]
 area=areas(out)
 return [sum(area),max(area,default=0),len(area)]
def project(p,v):
 a=v@[*p,1];
 if a[3]<=0 or not -a[3]<=a[2]<=a[3]:return None
 return [(a[0]/a[3]+1)*600,(1-a[1]/a[3])*380]
def one(r,st):
 X=r['center'];E=np.array(st['eye']);d=float(np.linalg.norm(np.array(X)-E));v=np.array(st['VP']).reshape(4,4).T;n=project(X,v);old=project([X[0],r['old'],X[2]],v)
 if d>520 or n is None or old is None or not all(24<=p[0]<=1176 and 24<=p[1]<=736 for p in [n,old]):return None
 return dict(q=r['q'],slant=d,dy=n[1]-old[1],px=old,pxNew=n)
def component(t):
 bag={r['q']:r for r in t['cells']};all=[]
 while bag:
  q=min(bag);first=bag.pop(q);sgn=np.sign(first['center'][1]-first['old']);qset=[first];i=0
  while i<len(qset):
   p=qset[i]['q'];i+=1
   for b in ([p+1] if p%112<111 else [])+([p-1] if p%112>0 else [])+[p-112,p+112]:
    if b in bag and np.sign(bag[b]['center'][1]-bag[b]['old'])==sgn:qset.append(bag.pop(b))
  all.append(qset)
 return all
records=[];stats=collections.Counter()
for t in s['tiles']:
 for g in component(t):
  stats['groups']+=1;stats['totalRetainedParentCenters']+=len(g)
  if len(g)<4:continue
  stats['groupsWithFourParentCenters']+=1
  qual=False;byRoute={}
  for route in s['routes']:
   each=[]
   for st in route['station']:
    cov=[k for r in g if (k:=one(r,st)) is not None];each.append(dict(t=st['t'],count=len(cov),medianDy=float(np.median([abs(k['dy']) for k in cov])) if cov else 0,subjects=cov))
   pairs=[]
   for a,b in zip(each,each[1:]):
    if min(a['count'],b['count'])>=2 and min(a['medianDy'],b['medianDy'])>=1.5:
     pairs.append(dict(apertures=[a['t'],b['t']],counts=[a['count'],b['count']],dy=[a['medianDy'],b['medianDy']],maxSlant=max(k['slant'] for e in (a,b) for k in e['subjects'])))
   if any(i['count'] for i in each):byRoute[route['site']['id']]=dict(geometric=each,pairs=pairs)
   if pairs:qual=True
  if not byRoute:continue
  areas=cores(g);words=sorted(r['q'] for r in g);numeric=qual and areas[1]>=4000
  stats['nearAnyRoute']+=1;stats['connectedNear4000']+=int(areas[1]>=4000);stats['twoForecastQualification']+=int(qual);stats['passes']+=int(numeric)
  records.append(dict(tile=t['tile'],words=words,nominalCenterLonLat=list(np.mean([[r['geo']['lon'],r['geo']['lat']] for r in g],axis=0)),coarseRanges=dict(signedOffset=sorted([r['center'][1]-r['old'] for r in g]),minCoast=min(r['minGuard'] for r in g),classes=sorted(set(i for r in g for i in r['classes']))),overviewStrongArea=areas[:2],strongPieces=areas[2],tileInMeadow=t['meadow'],byRoute=byRoute,passModel=numeric))
ranking=[]
for rec in records:
 if not rec['passModel']:continue
 for rid,rr in rec['byRoute'].items():
  for p in rr['pairs']:
   ranking.append(dict(route=rid,tile=rec['tile'],words=rec['words'],area=rec['overviewStrongArea'][1],**p))
ranking.sort(key=lambda v:(-min(v['counts']),-v['area'],v['maxSlant'],v['tile'],v['words'][0],v['route'],v['apertures']))
receipt=dict(scope='Current local data-only nomination, not visible rendered pixels or actual source accuracy. Polygon areas in gameplay m², no land/terrain/contact changes.',inputSHA=hashlib.sha256((D/'stock-and-overview.json.gz').read_bytes()).hexdigest(),prelock=hashlib.sha256((D/'SCREEN.md').read_bytes()).hexdigest(),counts=stats,ranked=ranking,near=records)
(D/'GEOMETRIC-NOMINATION.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(stats));print('qualified',(ranking[:1] if ranking else None));print('near',[(r['tile'],r['words'],r['overviewStrongArea'],[(key,max(c['count'] for c in val['geometric']),len(val['pairs'])) for key,val in r['byRoute'].items()]) for r in records])
