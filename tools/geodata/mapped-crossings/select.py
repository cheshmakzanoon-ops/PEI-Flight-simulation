import sys,json,hashlib,gzip,struct,math
from pathlib import Path
from collections import defaultdict,Counter
import numpy as np
from osgeo import ogr
ogr.DontUseExceptions()
ROOT=Path(sys.argv[1]);world=ROOT/'public/world';D=Path('.')
SHA=lambda b:hashlib.sha256(b).hexdigest()
assert SHA((D/'LOCK.md').read_bytes())=='3103f6390c06ed0ba8441f0fb0c9f72816d1fb909887eb422ae245c34c3861bc'
phi=math.radians(46.5);t=1-.00669437999014*math.sin(phi)**2;mlon=6378137*math.pi/180*math.cos(phi)/math.sqrt(t);mlat=6378137*(1-.00669437999014)*math.pi/180/t**1.5
def pr(lon,lat):return np.array([(lon+63.2)*mlon,(46.5-lat)*mlat],float)
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def pg(q):
 r=ogr.Geometry(ogr.wkbLinearRing)
 for x,z in q:r.AddPoint_2D(float(x),float(z))
 r.CloseRings();g=ogr.Geometry(ogr.wkbPolygon);g.AddGeometry(r);return g
def rect(mid,dr,hw,hl):
 n=np.array([-dr[1],dr[0]])
 return [mid+p*dr+q*n for p,q in ((-hl,-hw),(hl,-hw),(hl,hw),(-hl,hw))]
def bounds(q):return np.array([np.min(q,0),np.max(q,0)])
def keys(b,margin=0.,scale=70.):
 l=np.floor((b[0]-margin)/scale).astype(int);u=np.floor((b[1]+margin)/scale).astype(int)
 return [(i,j) for i in range(l[0],u[0]+1) for j in range(l[1],u[1]+1)]
def clean(d):
 a=d.get('other',{})
 return d.get('crossing') not in ('unmarked','no','informal') and a.get('surface') not in ('unpaved','gravel','dirt','ground','compacted','wood','woodchips','paving_stones','cobblestone','sett') and a.get('traffic_calming') not in ('table','raised','bump','hump','cushion') and not any(a.get(k,'0') not in ('0','no','false') for k in ['level','layer','bridge','indoor','covered','tunnel','raised','construction','disused','crossing:island']) and not any(a.get(k,'unknown') in ('private','no','residents','customers','permit') for k in ['access','foot'])
def distance(A,B,C):return np.linalg.norm(C-A-np.clip(np.dot(C-A,B-A)/np.dot(B-A,B-A),0,1)*(B-A))
def cohort(p):
 for reg,lon,lat,r in [('Charlottetown',-63.132,46.257,5800),('Summerside',-63.783,46.402,3300),('Montague',-62.651,46.169,3400),('Souris',-62.081,46.355,2000),('Tignish',-64.033,46.951,2000)]:
  if np.linalg.norm(p-pr(lon,lat))<r:return reg
 return 'Elsewhere (not classified)'
P={int(p['id']):p for p in json.loads((D/'locations.json').read_text())};W=json.loads((D/'lines.json').read_text());R=json.loads((D/'way-refs.json').read_text())
supported={'lines','zebra','ladder'};incident=Counter(n for w in W for n in R[w['id']] if n in P)
rd=gzip.decompress((world/'roads.bin.gz').read_bytes());assert SHA(rd)=='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1';magic,v,c=struct.unpack_from('>IHI',rd);assert (magic,v,c)==(0x50454952,1,19465)
S=[];boxes=defaultdict(list);i=10
for o in range(c):
 n,f=struct.unpack_from('>HB',rd,i);i+=3;w=[2,2.8,3.6,4.8,6.4][f&7];p=[]
 for j in range(n):
  u,v=struct.unpack_from('>II',rd,i);i+=8;p.append(pr(u/1e5-65,v/1e5+45))
 for s,(a,b) in enumerate(zip(p,p[1:])):
  d=b-a;L=np.linalg.norm(d)
  if L<.05:continue
  d=d/L;seg=(o,s,f,a,b,d,w,L)
  idx=len(S);S.append(seg)
  for k in keys(bounds(np.array([a,b])),w+.65):boxes[k].append(idx)
assert i==len(rd)
tile=(world/'buildings/tiles.pack').read_bytes();assert SHA(tile)=='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'
tm=json.loads((world/'buildings/index.json').read_text());assert tm['sha256']==SHA(tile);buildings=[];bb=defaultdict(list)
# Only materialize real building polygons near a candidate source node, but retain bbox for all.
near={k for p in P.values() if p['marking'] in supported for k in keys(bounds(np.array([pr(p['lon'],p['lat'])])),26)}
for t in tm['tiles']:
 for f in json.loads(gzip.decompress(tile[t['offset']:t['offset']+t['bytes']]))['features']:
  a=np.asarray(f['footprint']);q=np.column_stack(((a[:,0]+63.2)*mlon,(46.5-a[:,1])*mlat));ks=set(keys(bounds(q),.85))&near
  if not ks:continue
  g=pg(q)
  if not g.IsValid():g=g.ConvexHull()
  m=len(buildings);buildings.append(g)
  for k in ks:bb[k].append(m)
bc=(world/'cover.bin.gz').read_bytes();assert SHA(bc)=='46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863';cover=np.frombuffer(gzip.decompress(bc),np.uint8).reshape(2720,4096,2)
dt=gzip.decompress((world/'height.bin.gz').read_bytes());assert SHA(dt)=='661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d';terr=np.frombuffer(dt,'<i2').reshape(2720,4096)
lt=pr(-64.47,47.1);rb=pr(-61.93,45.94);size=(rb-lt)/[4096,2720]
airport=[(pr(-63.127498626708984,46.279701232910156),pr(-63.12310028076172,46.29859924316406),45.72),(pr(-63.1287619,46.2939305),pr(-63.1018945,46.2975541),45.72),(pr(-63.8428,46.4314),pr(-63.8242,46.4492),60.96)]
def dry(B):
 low=np.floor((B[0]-.7-lt)/size-.5).astype(int);hi=np.floor((B[1]+.7-lt)/size-.5).astype(int)+1
 x,y=low;u,v=hi
 if x<0 or y<0 or u>=4096 or v>=2720:return False
 if np.any(cover[y:v+1,x:u+1,1]<129) or np.any(terr[y:v+1,x:u+1]==-32768):return False
 excluded=[(5831.22,29705.34,6164.44,29989.80)]
 for col,row in [(31,12),(1,9)]:excluded.append((lt[0]+col*(rb[0]-lt[0])/32,lt[1]+row*(rb[1]-lt[1])/22,lt[0]+(col+1)*(rb[0]-lt[0])/32,lt[1]+(row+1)*(rb[1]-lt[1])/22))
 return not any(B[1,0]+1>=x0 and B[0,0]-1<=x1 and B[1,1]+1>=z0 and B[0,1]-1<=z1 for x0,z0,x1,z1 in excluded)
def pick(w):
 mark=w['marking']
 if mark not in supported:return 'non-specific/unmarked style'
 refs=R[w['id']];assert len(refs)==len(w['line'])
 found=[(i,P[n]) for i,n in enumerate(refs) if n in P]
 if len(found)!=1:return 'multiple or absent actual crossing IDs'
 j,p=found[0]
 if incident[int(p['id'])]!=1 or j in (0,len(refs)-1):return 'shared node/endpoint'
 if p['marking']!=mark:return 'node/way marking disagreement'
 if not(clean(w) and clean(p)):return 'non-ground/explicit exclusion'
 pts=np.array([pr(*a) for a in w['line']]);node=pr(p['lon'],p['lat']);assert np.linalg.norm(node-pts[j])<.002
 l=np.linalg.norm(pts[1:]-pts[:-1],axis=1);v=pts[-1]-pts[0];L=np.linalg.norm(v);d=v/L;norm=np.array([-d[1],d[0]])
 if not (4.5<=l.sum()<=35 and L/l.sum()>=.96 and min(l[:j].sum(),l[j:].sum())>=1.8 and np.max(abs((pts-pts[0])@norm))<=.45 and np.all((pts[1:]-pts[:-1])@d>0)):return 'short, curved or too asymmetric'
 try:artw=2.4 if w['width'] is None else float(w['width'])
 except ValueError:return 'width'
 if not 1.2<=artw<=4.0:return 'width'
 nearby=set(i for k in keys(bounds(pts),5) for i in boxes.get(k,[]));possible=[]
 for i in nearby:
  o,s,f,a,b,dr,half,Rlen=S[i]
  if not f&8 or f&16 or o in (619,2803,15171,15316,15263) or abs(np.dot(dr,d))>.45 or distance(a,b,node)>1.8:continue
  det=cross(d,dr);q=a-pts[0];t=cross(q,dr)/det;rs=cross(q,d)/det
  if not 0<rs<Rlen or not 0<t<L:continue
  mid=pts[0]+d*t;off=np.linalg.norm(node-mid)
  if off>1.8:continue
  full=half/abs(det)
  if min(t,L-t)<full*.90:continue
  H=(.86*half-abs(np.dot(d,dr))*artw*.5)/abs(det);corners=rect(mid,d,artw*.5,H);st=np.array([(pt-a)@dr for pt in corners])
  if min(st)<.60 or Rlen-max(st)<.60:continue
  try:narrow=pg(corners)
  except RuntimeError:continue
  possible.append((i,H,mid,off,rs,st,corners,narrow))
 if len(possible)!=1:return 'no unique road/direction/coverage/interior'
 i,H,mid,off,rs,st,corners,markpoly=possible[0];o,s,f,a,b,dr,half,Rlen=S[i]
 nearflags=sorted({k for key in keys(bounds(corners),.5) for k in boxes.get(key,[])})
 for k in nearflags:
  if k==i:continue
  _,_,_,aa,bbb,dd,hh,LL=S[k];crossed=pg(rect((aa+bbb)/2,dd,hh,LL/2))
  if markpoly.Distance(crossed)<=.5:return 'competing road footprint/junction'
 box=bounds(corners)
 if not dry(box):return 'uncertain land/local coastal renderer'
 if any(markpoly.Distance(buildings[q])<=.7 for q in set(u for key in keys(box,.7) for u in bb.get(key,[]))):return 'near stock building'
 if any(distance(aa,bbb,mid)<ww/2+42 for aa,bbb,ww in airport):return 'airport'
 return dict(node=int(p['id']),way=int(w['id']),style=mark,sourceWidth=w['width'],sourceEnvelopeWGS84=w['line'],region=cohort(mid),nrn=[o,s,f],nativeSegmentLength=Rlen,station=rs,span=[min(st),max(st)],art=[*mid,*d,H,artw/2],nodeOffset=off,roadHeadingAgreement=float(dr@d),corners=[a.tolist() for a in corners],tileOwner=(np.floor(((S[i][3]+S[i][4])/2)/5000).astype(int)).tolist(),sourceCoords=[p['lon'],p['lat']])
out=[];drops=[]
for w in W:
 a=pick(w)
 if isinstance(a,str):drops.append([int(w['id']),a])
 else:out.append(a)
# Separate crossing apparatus requires a conservative 0.30m physical gap.
bad=set()
for i,x in enumerate(out):
 for j,y in enumerate(out[:i]):
  if np.linalg.norm(np.array(x['art'][:2])-y['art'][:2])<24 and pg(x['corners']).Distance(pg(y['corners']))<=.30:bad.update((x['way'],y['way']))
drops.extend([w,'overlapping crossing envelopes'] for w in sorted(bad));out=[r for r in out if r['way']not in bad]
assert len(out)+len(drops)==len(W)
rows=sorted(out,key=lambda q:q['way']);(D/'qualified.json').write_text(json.dumps(rows,separators=(',',':')));(D/'drops.json').write_text(json.dumps(sorted(drops),separators=(',',':')))
print('accepted',len(rows),'styles',dict(Counter(r['style']for r in rows)),'regions',dict(Counter(r['region']for r in rows)),'drop',dict(Counter(q[1]for q in drops)));print('distinct native chords',len(set(tuple(r['nrn'][:2])for r in rows)),'tile owners',dict(Counter(str(r['tileOwner'])for r in rows)));print('node registration P50/P90/MAX',np.quantile([r['nodeOffset']for r in rows],[.5,.9,1]).tolist() if rows else 'n/a'); print('sha',SHA((D/'qualified.json').read_bytes()))
