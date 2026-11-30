"""Exact Q750 rail / V9 native stock receiver geometry. No rendering."""
from pathlib import Path
from collections import defaultdict
from hashlib import sha256
from osgeo import ogr
import gzip, json, numpy as np, sys

C,I,V,A=map(Path,sys.argv[1:5])
H=lambda b:sha256(b).hexdigest()
def issue(p,x):
    b=p.read_bytes();assert H(b)==x,p;return b
def js(p,x):return json.loads(issue(p,x))
v=js(V,'2584e032a95ec7a93a9b95ad5ca31889c666689f9b3eb66f99371a75da974742')
stock=js(C/'custody/SIGNED-OWNERS.json','c3e472874e6b51bcc8a0359e2fe741fe336b6b8f50dc86de316636521e1ab874')
c=js(C/'adaptive/DETACHED-CONTEXT.json','d78f83a38babcf6c6f934fff695075b2221947faffd8ef5bbb3cb3b1a961c5c3')
seat=js(C/'adaptive/ADAPTIVE-BLEND-ROAD.json','df4791f5f6e81156fabc20b836e0c4c7e480fd65ab90765c58ecb8cb6e062210')
aeb=js(A/'receipt.json','495ca5363c45701ce672e5ceff5892652add8b8bed8021a1ada46938004b5436')['nativeCuts']['235']
assert seat['innerFullSeatZ']==[-15,15]
own=stock['owners']
for lane in v['host']['phases'][0]['lanes']:
    s=own[lane['lane']]
    assert {p['name']:p['sha256'] for p in lane['buffers']}=={k:d['sha256']for k,d in s['lanes'].items()}
    assert lane['actualSource']==s['shader']
def buf(o,k,d,n):
    return np.frombuffer(issue(I/(o+'-'+k+'.bin'),own[o]['lanes'][k]['sha256']),d).reshape(-1,n)
R=np.array(c['rotation']);org=np.array(c['worldOriginInPrivateReplayOnly'])
P=(buf('ground','position','<f4',3).astype('d')+own['ground']['matrix'][12:15]-org)@R
E=buf('ground','index','<u2',3)
UV=buf('ground','uv','<f4',2).astype('d')
core=np.array(seat['vertices']).reshape(-1,3,6)
f32=lambda a:np.float32(a).tobytes()
edges=defaultdict(list)
for t in core:
    for a,b in zip(t[:,:3],np.roll(t[:,:3],-1,axis=0)):
        edges[tuple(sorted((f32(a),f32(b))))].append((a,b))
Z=[-15,-12,-8,-4,0,4,8,12,15]
# Fixed pre-look nonsemantic trace, max width is inside earlier .94m draft
# chart. Never extend the visibly floating original terminal pavements.
W=[ [.28,.583,.802,.814,.912,.851,.873,.618,.31],
    [.27,.561,.831,.769,.874,.805,.739,.572,.29] ]
poly=lambda x:ogr.CreateGeometryFromJson(json.dumps({'type':'Polygon','coordinates':[[list(y) for y in x]+[list(x[0])]]}))
facets=[12196,12197]
ground={i:poly(P[E[i]][:,[0,2]]) for i in facets}
assert all(f.IsValid() for f in ground.values())
fp=[p for s in facets for p in P[E[s]]]
sealed=[];strips=[];roads=[]
for side,width in zip((-1,1),W):
    ee=[(a,b) for q in edges.values() if len(q)==1 for a,b in q if a[2]!=b[2] and
        min(a[2],b[2])>=-15-1e-11 and max(a[2],b[2])<=15+1e-11 and ((a[0]+b[0])/2<-18.38)==(side<0)]
    rail=sorted({f32(x):x for a,b in ee for x in (a,b)}.values(),key=lambda x:x[2])
    assert len(rail)==len(ee)+1 and [rail[0][2],rail[-1][2]]==[-15.,15.]
    trace=np.array(rail)
    # No new core pavement vertices: the complete inner boundary is the
    # already existing rail and each nearby point fits that exact segment.
    at=lambda z:np.interp(z,trace[:,2],trace[:,0])
    fit=lambda fraction:[[at(z)+side*w*fraction,z]for z,w in zip(Z,width)]
    seam=trace[:,[0,2]].tolist();ribbon=poly(seam+fit(1)[::-1])
    a=poly(seam+fit(.46)[::-1]);b=poly(fit(.46)+fit(1)[::-1])
    assert ribbon.IsValid() and a.IsValid() and b.IsValid() and abs(ribbon.Area()-a.Area()-b.Area())<1e-10
    roads.append(ribbon)
    strips.extend([(side,'inner',a),(side,'outer',b)])
    sealed.append(dict(sign=side,rail=trace.tolist(),actualRoadEdgeCount=len(ee),directedRoadEdges=[[a.tolist(),b.tolist()]for a,b in ee],guideZ=Z,width=width))
B=roads[0].Union(roads[1]);assert B.IsValid()
# Require exactly original N112 two receiver facets; another owner or a
# slip into a seam exterior is a hard false.
low,high,y0,y1=B.GetEnvelope()
for j,s in enumerate(E):
    box=P[s][:,[0,2]]
    if box[:,0].min()>=high or box[:,0].max()<=low or box[:,1].min()>=y1 or box[:,1].max()<=y0:continue
    area=B.Intersection(poly(box)).Area()
    if area>1e-8:assert j in facets,j
assert abs(sum(B.Intersection(f).Area() for f in ground.values())-B.Area())<1e-9
for s in sealed:
    for x,y,z in s['rail']:
        for j,f in ground.items():
            if not f.Buffer(1e-8).Contains(ogr.CreateGeometryFromWkt(f'POINT({x} {z})')):continue
            q=P[E[j]];b=np.linalg.solve(np.column_stack((q[:,0],q[:,2],np.ones(3))),q[:,1])
            assert abs((y-[x,z,1]@b)-.037)<2.0e-7
# Independent current native owner q is exact; additional old roads and AEB
# plan peer safety checks use the full earlier CAST drawn source, not
# speculative current visibility or an app renderer.
co={}
for row in aeb['cpuCoowners']:
    n=row['owner']
    if n.split(':')[0] not in ('aeb','road'):continue
    t=next(y for y in aeb['assets'] if y['file']==row['p'])
    dat=(A/t['output']).read_bytes()
    if t.get('archiveEncoding')=='gzip':
        assert H(dat)==t['archiveSHA256'];dat=gzip.decompress(dat)
    assert H(dat)==t['sha256']
    q=(np.frombuffer(dat,'<f4').reshape(-1,3).astype('d')+row['M'][12:15]-org)@R
    f=q.reshape(-1,3,3)
    if row['e']:
        e=next(y for y in aeb['assets'] if y['file']==row['e']);ep=(A/e['output']).read_bytes()
        if e.get('archiveEncoding')=='gzip':
            assert H(ep)==e['archiveSHA256'];ep=gzip.decompress(ep)
        assert H(ep)==e['sha256'];f=q[np.frombuffer(ep,'<u2' if row['E']['type']=='Uint16Array'else'<u4').reshape(-1,3)]
    mn=f[:,:, [0,2]].min(1);mx=f[:,:,[0,2]].max(1)
    selected=np.flatnonzero((mx[:,0]>low-2)&(mn[:,0]<high+2)&(mx[:,1]>y0-2)&(mn[:,1]<y1+2))
    close=2.0
    for j in selected:
        if n=='road:-7,1' and 638<=j<=645:continue
        x=poly(f[j][:,[0,2]])
        if x.IsEmpty() or x.Area()<1e-9:continue
        assert B.Intersection(x).Area()<1e-8,(n,int(j))
        close=min(close,B.Distance(x))
    assert close>.15,(n,close)
    co[n]={'triangles':len(f),'clearanceAtLeastM':close,'P':t['sha256']}
# Polygon and residual decomposition with exact inherited per-face
# interpolation; the next step validates typed watertight edge custody.
def rings(d):
    if d.IsEmpty():return []
    if d.GetGeometryName()=='POLYGON':
        assert d.IsValid()
        return [[list(d.GetGeometryRef(i).GetPoint(k)[:2])for k in range(d.GetGeometryRef(i).GetPointCount()-1)]
                for i in range(d.GetGeometryCount())],
    if d.GetGeometryName() in ('MULTIPOLYGON','GEOMETRYCOLLECTION'):
        return sum((list(rings(d.GetGeometryRef(j)))for j in range(d.GetGeometryCount())),[])
    assert d.GetDimension()<2
    return []
pieces=[];area={}
for j,f in ground.items():
    q=P[E[j]];u=UV[E[j]]
    area[j]=dict(old=f.Area(),residual=f.Difference(B).Area(),collar=B.Intersection(f).Area())
    assert abs(area[j]['old']-area[j]['residual']-area[j]['collar'])<1e-9
    for s,k,g in [(0,'receiver',f.Difference(B)),*((s,k,v.Intersection(f)) for s,k,v in strips)]:
        for r in rings(g):
            pieces.append(dict(facet=j,sign=s,role=k,rings=r))
    ground[j]={'xyz':q.tolist(),'uv':u.tolist(),'oldIndex':E[j].tolist()}
# Every record freezes direct physical source. Signed texture/material must
# still be matched later without reusing this file as a native permission.
print(json.dumps(dict(schema='kensington-core-shoulder-fit-v1',route=stock['route'],v9=H(V.read_bytes()),
 ad=H((C/'adaptive/ADAPTIVE-BLEND-ROAD.json').read_bytes()),oldCasterCohortReceipt=stock['oldReceipt'],
 geometryTransform={'basis':R.tolist(),'historicalOrigin':org.tolist()},
 sides=sealed,ground=ground,pieces=pieces,closedPlanAreaM2=B.Area(),areas=area,
 opaqueRoadAEBHistory=co,materialSource={k:v['shader'] for k,v in own.items()}),indent=2))
