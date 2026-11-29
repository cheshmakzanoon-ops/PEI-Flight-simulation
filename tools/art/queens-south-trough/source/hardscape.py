"""Read-only existing q15-16 polygon/source census. Invoke with private work directory and original checkout; no network."""
import pathlib,sys,json,gzip,hashlib,struct,math
import numpy as np
from osgeo import ogr
D,H=map(pathlib.Path,sys.argv[1:3]); W=H/'public/world'; sha=lambda b:hashlib.sha256(b).hexdigest()
get=lambda n:json.loads(gzip.decompress((D/n).read_bytes())) if n.endswith('.gz') else json.loads((D/n).read_bytes())
a=get('stock-and-overview.json.gz');r=get('roots-qualification-input.json.gz');m=get('additional-coowners.json.gz');j=get('PHYSICAL-FEASIBILITY.json');stages=a['routes'][0]['station'];t=a['tiles'][0];tx,tz=t['origin'];ww=set(j['fixedParentWords']); outside=set(get('CONTACT-ENVELOPE.json')['exteriorChangedTopologyParentWords'])
def poly(xz):
 g=ogr.Geometry(ogr.wkbLinearRing)
 for x,z in xz:g.AddPoint_2D(float(x),float(z))
 g.CloseRings();q=ogr.Geometry(ogr.wkbPolygon);q.AddGeometry(g);return q
def point(x,z): g=ogr.Geometry(ogr.wkbPoint);g.AddPoint_2D(float(x),float(z));return g
def rect(l,t,r,b):return poly([(l,t),(r,t),(r,b),(l,b)])
def line(xz):
 g=ogr.Geometry(ogr.wkbLineString)
 for x,z in xz:g.AddPoint_2D(float(x),float(z))
 return g
def union(gs):
 q=ogr.Geometry(ogr.wkbMultiPolygon)
 for g in gs:q.AddGeometry(g)
 return q.UnionCascaded()
def fmt(g): a,b,c,d=g.GetEnvelope(); return [a,c,b,d]
p=np.fromfile(D/'old-P.bin','<f4').reshape(-1,3); e=np.fromfile(D/'old-E.bin','<u2').reshape(-1,3); xp=p[:113,0];zp=p[::113,2]
lp=np.fromfile(D/'local-P.bin','<f4').reshape(-1,3); le=np.fromfile(D/'local-E.bin','<u2').reshape(-1,3)
def xyz(P,E):
 v=P[E].astype('float64');v[:,:,0]+=tx;v[:,:,2]+=tz;return v
def role(P,E):
 c=P[E].astype('float64').mean(axis=1);return (np.searchsorted(xp,c[:,0],side='right')-1)+(np.searchsorted(zp,c[:,2],side='right')-1)*112
oi=role(p,e);li=role(lp,le);old=xyz(p,e); oe={tuple(i) for i in e}; replaced=np.array([bool(q in outside and tuple(i) not in oe) for q,i in zip(li,le)])
subjects=[union([poly(v[:,[0,2]]) for v in old[np.isin(oi,list(ww))]]),union([poly(v[:,[0,2]]) for v in xyz(lp,le[replaced])])]
names=['19-source-parents','21-exterior-restitched-actual-subtriangles'];assert sum(replaced)==168
rootc=[fmt(g) for g in subjects];l=min(o[0] for o in rootc);r0=max(o[2] for o in rootc);top=min(o[1] for o in rootc);bot=max(o[3] for o in rootc);apr=1100
def intersectsApr(box):return not (box[2]<l-apr or box[0]>r0+apr or box[3]<top-apr or box[1]>bot+apr)
def locspec(geom,ix):
 z=geom.GetGeometryRef(0);return [[z.GetX(i),z.GetY(i)]for i in range(z.GetPointCount()-1)]
def stat(rows):
 out={}
 for n,g in zip(names,subjects):
  ds=sorted([(float(g.Distance(gg)),str(i),i,gg,meta)for i,gg,meta in rows],key=lambda v:(v[0],v[1]));zero=[{'id':i,'intersectionAreaM2':float(g.Intersection(gg).GetArea()),'meta':meta}for d,_,i,gg,meta in ds if d==0]
  out[n]={'nearestM':ds[0][0] if ds else None,'nearestId':ds[0][2] if ds else None,'nearestMeta':ds[0][4] if ds else None,'overlapCount':len(zero),'intersections':zero[:22]}
 return out
source=r['scale'];X=lambda x:(x+63.2)*source[0];Z=lambda z:(46.5-z)*source[1]
def ribbon(a,b,w):
 x,z=a;u,v=b;dx=u-x;dz=v-z;length=math.hypot(dx,dz);rx,rz=w*dz/length,-w*dx/length
 return poly([(x+rx,z+rz),(x-rx,z-rz),(u-rx,v-rz),(u+rx,v+rz)])
# No over-claim about asphalt/sheened paint: to bound real stock road, use actual width and full road segments prior to any land/bridge omission. The output is a superset.
wire=(W/'roads.bin.gz').read_bytes();raw=gzip.decompress(wire);assert sha(raw)==a['pins']['road'] and raw[:6]==b'PEIR\x00\x01';idx=10;rc=struct.unpack_from('>I',raw,6)[0];roads=[]
for road in range(rc):
 count,fl=struct.unpack_from('>HB',raw,idx);idx+=3
 v=np.frombuffer(raw,'>u4',count*2,idx).reshape(-1,2).astype(float)*.00001;v[:,0]=X(v[:,0]-65);v[:,1]=Z(v[:,1]+45);idx+=count*8
 bw=[2,2.8,3.6,4.8,6.4][fl&7]
 if not intersectsApr([v[:,0].min()-bw,v[:,1].min()-bw,v[:,0].max()+bw,v[:,1].max()+bw]):continue
 for k,(aa,bb) in enumerate(zip(v,v[1:])):
  if math.dist(aa,bb)<.05:continue
  q=ribbon(aa,bb,bw)
  if intersectsApr(fmt(q)):roads.append(([road,k],q,{'sourceFlags':fl,'halfWidthM':bw,'bridge':bool(fl&16),'paved':bool(fl&8)}))
assert rc==19465 and idx==len(raw)
buildindex=json.loads((W/'buildings/index.json').read_bytes());pack=(W/'buildings/tiles.pack').read_bytes();assert sha(pack)==buildindex['sha256']==a['pins']['buildings'];assert buildindex['holes']==0
builds=[];members={};wallObstacles=[]
for ti in buildindex['tiles']:
 b=ti['bounds'];bs=[X(b[0]),Z(b[3]),X(b[2]),Z(b[1])]
 if not intersectsApr(bs):continue
 v=pack[ti['offset']:ti['offset']+ti['bytes']];assert sha(v)==ti['sha256']; members[ti['id']]=sha(v);f=json.loads(gzip.decompress(v))['features'];assert len(f)==ti['count']
 for k,c in enumerate(f):
  q=poly([(X(x),Z(z))for x,z in c['footprint']]);box=fmt(q)
  if intersectsApr(box):
   if not q.IsValid(): q=q.MakeValid()
   builds.append(([ti['id'],k],q,{'sourceMaxAboveLocalM':c['height'],'sourceMinAboveLocalM':c['minHeight']}));wallObstacles.append([*box,c['height']])
def rootrows(key):
 return [(ia,point(x[0],x[2]),{'sourceRootXZ':[x[0],x[2]],**({'height':x[3],'style':x[4]}if key=='hedges'else {})}) for ia,x in enumerate(r[key])]
def rootEnvelope(v,hedge):
 x,y,z=v[:3];h=float(v[3])if hedge else 30.; ratio=(1.68 if v[4]==1 else 1.19)if hedge else 1.18
 # Conservative all-tilt carrier: projected right/up orthogonal, bound square extents; component <= norm of half-diagonal.
 width=ratio*h;rad=.5*math.hypot(width,max(width,1.04*h))+.005;groundy=y-(.22 if hedge else 0); bw=width*.71+.005;bd=width*.595+.005
 return [x-rad,groundy-.15*h-.01,z-rad,x+rad,groundy+(.65+.5*max(1.04,ratio))*h+.01,z+rad],rect(x+min(0,.43*h-bw),z+min(0,.21*h-bd),x+max(0,.43*h+bw),z+max(0,.21*h+bd))
sh=[];crowns=[]
for key,hedge in [('roots',False),('hedges',True)]:
 for i,v in enumerate(r[key]):
  b,s=rootEnvelope(v,hedge);crowns.append(([key,i],rect(b[0],b[2],b[3],b[5]),{}));sh.append(([key,i],s,{}))
osm={k:{'source':v['source'],'tileCount':len(v['boxes']),'tileExtentLowerBound':stat([(s['id'],rect(*s['box']),{})for s in v['boxes']])}for k,v in m['features'].items()}
runway=stat([(v['id'],ribbon((v['p']['x'],v['p']['z']),(v['q']['x'],v['q']['z']),v['k']/2),{}) for v in m['runways']])
shards={}
for k,ds in m['shards'].items():
 layer={}
 for name,s in zip(names,subjects):
  active={};maxCode=0;near=(1e30,None);cnt=0;affectedParents=set()
  for c in ds['selected']:
   for x,z,positive,red in c.get('positive',[]):
    reg=rect(x-4,z-4,x+4,z+4);d=s.Distance(reg);near=min(near,(d,(x,z,positive))) if d<=near[0] else near
    if d==0:cnt+=1;maxCode=max(maxCode,positive);active[c['key']]=active.get(c['key'],0)+1
  layer[name]={'positiveBilinearClosedCellCount':cnt,'maxSourceG':maxCode,'byShard':active,'nearestKnownTexelSupportInAPadded120mBox':[near[0],near[1]] if near[1] else None}
 shards[k]={'directory':ds['directory'],'selectedSourceIds':{c['key']:c.get('decodedHash')for c in ds['selected']},'study':layer}
def seg3(p,a,b):
 d=b-a;t=max(0,min(1,np.dot(p-a,d)/np.dot(d,d)));return np.linalg.norm(p-(a+t*d))
def dtri(p,tri):
 a,b,c=tri;pu=b-a;pv=c-a;j=np.column_stack((pu,pv));u,v=np.linalg.lstsq(j,p-a,rcond=None)[0]
 return np.linalg.norm(p-a-j@np.array([u,v])) if min(u,v)>=0 and u+v<=1 else min(seg3(p,a,b),seg3(p,b,c),seg3(p,c,a))
tests={};ro=np.array(r['roots']);ho=np.array(r['hedges']); trees=np.array([rootEnvelope(v,False)[0] for v in ro]+[rootEnvelope(v,True)[0] for v in ho])
def intervals(p,c,boxes):
 v=c-p;N=boxes.shape[0];low=np.zeros(N);high=np.ones(N)
 for ax in range(3):
  if abs(v[ax])<1e-20:
   ok=(p[ax]>=boxes[:,ax])&(p[ax]<=boxes[:,ax+3]);low[~ok]=2;continue
  u=(boxes[:,ax]-p[ax])/v[ax];w=(boxes[:,ax+3]-p[ax])/v[ax];low=np.maximum(low,np.minimum(u,w));high=np.minimum(high,np.maximum(u,w))
 return np.nonzero(low<=high)[0]
# Wall control uses XZ only, infinite vertical extrusions, so a negative disqualifies a clear ray, but a positive never claims an actual opaque pixel.
buildBoxes=np.array([[i[0],-1e4,i[1],i[2],1e4,i[3]] for i in wallObstacles]);lookup={r['q']:r for r in t['cells']};oldsel=old[np.isin(oi,list(ww))]
for ss,stage in zip(stages,j['cameraStages']):
 eye=np.array(ss['eye']);rows=[]
 for v in stage['stock']['originalFullPixelAtEachNearCenter']:
  row=lookup[v['q']]; c=np.array(row['center']);c[1]=row['old']; hits=intervals(eye,c,trees);bh=intervals(eye,c,buildBoxes);rows.append({'q':v['q'],'possibleWholeCrownBoxIntersections':len(hits),'possibleRegular':int((hits<len(ro)).sum()),'possibleHedge':int((hits>=len(ro)).sum()),'buildingInfinitePrismBoxIntersections':len(bh)})
 tests[str(ss['target'])]={'t':ss['t'],'eye':ss['eye'],'nearestExactOld3DFaceM':min(dtri(eye,f)for f in oldsel),'centerRays':rows,'bothStaticSupersetsClear':sum(v['possibleWholeCrownBoxIntersections']==v['buildingInfinitePrismBoxIntersections']==0 for v in rows)}
f=json.loads((W/'detail/index.json').read_bytes());dsource=f['tiles']['15-16']
wm=H/'src/render/world.ts';mt=H/'src/render/meadow-tiles.generated.ts';assert "'15-16'" in mt.read_text();out={'scope':'Original registries and actual old footprint geometry in metre XZ; not a harvested-site/native render, biological canopy occupancy, fine survey, simulated contact release, or a hard guarantee about farmland usage. Includes external old adaptive retriangulation, not part of the signed 19-parent source.','source':a['pins'],'selectedAreaBounds':{n:{'metres2':g.GetArea(),'gameXZ':fmt(g)} for n,g in zip(names,subjects)},'road':{'wholeDecodedRecords':rc,'envelopeSegmentsWithin1100mAABB':len(roads),'extent':stat(roads)},'buildings':{'wholeIndexCount':buildindex['count'],'verifiedPackedMembers':members,'candidatesInspected':len(builds),'extent':stat(builds)},'parkingSidewalksTrails':osm,'originalRunwayEnvelope':runway,'vegetation':{'regularSourceSubsetCount':len(ro),'hedgeSourceSubsetCount':len(ho),'hashedHedgeMembers':r['hashes'],'regularRoot':stat(rootrows('roots')),'hedgeRoot':stat(rootrows('hedges')),'possibleUnculledCrownBoxes':stat(crowns),'possibleUnculledShadowBoxes':stat(sh)},'atlasAdditionalPasses':shards,'ordinaryExistingMeadow':{'programMember':t['meadow'],'distanceCutoff':180,'programHash':sha((H/'src/render/meadow-optics.ts').read_bytes()),'roleAreaNote':'decorator depends simultaneously on feature distance, actual optical footprint, Cover/normal and grass; true native current sampler not observed.'},'originalAerialWestSeam':{'peer':'14-16','oldTileSource':dsource,'nearestOldWestTileEdgeM':[g.GetEnvelope()[0]-(tx+float(xp[0]))for g in subjects],'note':'Published 20-texel north-south window; this is conservative true whole-boundary distance, not a promise unchanged whole-tile indices.'},'forecastOnly':tests,'limit':'Static cell/box or point distance is not coverage/current use. Forest and hedgerow boxes deliberately overbound possible original survivors, crown alpha and actual streaming/mesh/LOD not observed, unrelated structures and aircraft not part of the ray bound. Buildings are original footprint coordinates, no roof overhang or current structure claim. No source opened beyond local published registries.'}
(D/'OLD-COOWNERS.json').write_text(json.dumps(out,indent=2)+'\n');print('hash',sha((D/'OLD-COOWNERS.json').read_bytes()))
for k,v in [('road',out['road']['extent']),('build',out['buildings']['extent']),('runway',runway),('trees',out['vegetation']['regularRoot']),('hedges',out['vegetation']['hedgeRoot']),('crowns',out['vegetation']['possibleUnculledCrownBoxes']),('shadows',out['vegetation']['possibleUnculledShadowBoxes'])]+[(k,v['tileExtentLowerBound'])for k,v in osm.items()]: print(k,[(n,v[n]['nearestM'],v[n]['nearestId'],v[n]['overlapCount'])for n in names])
print('materials',[(k,v['study'])for k,v in shards.items()]);print('views',[(k,v['nearestExactOld3DFaceM'],v['bothStaticSupersetsClear'])for k,v in tests.items()])
