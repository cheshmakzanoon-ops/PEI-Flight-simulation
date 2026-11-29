import gzip,sys,json,hashlib,pathlib,ctypes
import numpy as np
from osgeo import ogr
D=pathlib.Path(sys.argv[1]);ns={};exec((D/'reference-score.py').read_text().split('records=[]')[0],ns);src=(D/'reference-score.py').read_text().split('def cores(grp):')[1].split('def project(')[0];exec('def withsign(grp,sign):'+src.replace(";sign=1 if r['center'][1]>r['old'] else -1",""),ns)
d=ns['s'];t=d['tiles'][0];rs=t['cells'];f=d['routes'][0];words=sorted(r['q'] for r in rs);T=t['origin'];h,w=760,1200;eyeindex=ns['one']
lib=ctypes.CDLL(str(D/'ray.so')).tri_ray;ip=ctypes.c_int32;db=ctypes.c_double;ptr=ctypes.c_void_p;lib.restype=ctypes.c_long;lib.argtypes=[ip,ip,ip,ip,ptr,ptr,ptr,ptr,db,db,db,db,ptr,ptr]
root=np.fromfile(D/'old-P.bin',dtype='<f4').reshape(-1,3);XX=root[:113,0];ZZ=root[::113,2]
area={};stages=[]
for name,k in [('stock',None),('overview','child'),('isolated','localChild')]:
 if k:
  rr=[dict(r,child=r[k]) for r in rs]
  area[name]={'deltaBelowM0p75':ns['withsign'](rr,-1),'aboveP0p75':ns['withsign'](rr,1)}
def meshes(name):
 P=np.fromfile(D/(name+'-P.bin'),dtype='<f4').reshape(-1,3);E=np.fromfile(D/(name+'-E.bin'),dtype='<u2').reshape(-1,3);assert E.max()<len(P)
 center=P[E].astype('float64').mean(axis=1); cx=np.searchsorted(XX,center[:,0],side='right')-1;cz=np.searchsorted(ZZ,center[:,2],side='right')-1; role=np.int32(112*cz+cx);assert np.all((cx>=0)&(cx<112)&(cz>=0)&(cz<112))
 if name=='old':assert np.array_equal(role,np.repeat(np.arange(112*112),2))
 return P,E,role
def run(s,which):
 P,E,num=meshes(which);vp=np.array(s['VP'],'<f8');outs=[]
 for ox,oy in [(.5,.5),(0.,0.),(1.,0.),(1.,1.),(0.,1.)]:
  out=np.empty((h,w),'<i4');depth=np.empty((h,w),'<f8');tri=lib(w,h,len(P),len(E),P.ctypes.data,E.ctypes.data,num.ctypes.data,vp.ctypes.data,*T,ox,oy,out.ctypes.data,depth.ctypes.data);outs.append(out)
  assert tri>0
 mask=np.array([np.isin(j,words) for j in outs]);stable=mask.all(axis=0);return {'trueConservative5pointPixelsTerrainOnly':int(stable.sum()),'oldOrNewCenterSourcePolygonPixels':int(mask[0].sum()),'fullySampledOrigParents':{str(i):int(np.logical_and.reduce([o==i for o in outs]).sum()) for i in words},'closedSampleUnionBoundsXY':list(map(int,np.array(np.where(stable))[::-1].min(axis=1)))+list(map(int,np.array(np.where(stable))[::-1].max(axis=1))) if stable.any() else None},outs
for s in f['station']:
 a,old=run(s,'old');b,local=run(s,'local'); op=ns['project'];V=np.array(s['VP']).reshape(4,4).T
 counts=[];observed=[]
 for r in rs:
  c=r['center'].copy();c[1]=r['old']; q=op(c,V);sl=float(np.linalg.norm(np.array(c)-s['eye']))
  if q is None:continue
  x,y=q
  if not (24<=x<w-24 and 24<=y<h-24 and sl<=520):continue
  if all(m[int(y),int(x)]==r['q'] for m in old):
   observed.append({'q':r['q'],'slant':sl,'screen':q})
 a['originalFullPixelAtEachNearCenter']=observed
 stages.append({'target':s['target'],'t':s['t'],'flightDistance':s['travel'],'yAGL':s['agl'],'stock':a,'local':b})
pairs=[]
for a,b in zip(stages,stages[1:]):
 c=[len(i['stock']['originalFullPixelAtEachNearCenter']) for i in (a,b)];areas=[i['stock']['trueConservative5pointPixelsTerrainOnly'] for i in (a,b)];pairs.append({'targets':[a['target'],b['target']],'oldCenterCounts':c,'geometryPixelCount':areas,'pass':min(c)>=2})
pairs.sort(key=lambda p:(-min(p['oldCenterCounts']),-min(p['geometryPixelCount']),p['targets']))
for name in ['old','local']:
 P,E,role=meshes(name);E=E[np.isin(role,words)]; ix,inv=np.unique(E,return_inverse=True);tri=inv.reshape(-1,3);fn=D/(name+'-19-parent-surface.obj')
 with fn.open('w') as out:
  out.write('# CPU source-only patch. Positions tile-relative; +Y up. Not a gameplay mesh.\n');out.write('# tile world origin XZ: '+str(T)+'\n')
  for x,y,z in P[ix]:out.write(f'v {x:.9f} {y:.9f} {z:.9f}\n')
  for a,b,c in 1+tri:out.write(f'f {a} {b} {c}\n')
receipt=dict(scope='Detached geographic and terrain-only line-of-sight forecast. Five signed rays per candidate screen square; not native four-sample rasterizer, not first-hit against aircraft, hedges, road, structures or vegetation. Non-terrain occluders still require separate admission.',oldAndPublicMemberHashes={k:t[k] for k in ['tile','origin','source','regular','candidate','localFit','meadow']},fullFootprintEnums=sorted(set(a for r in rs for a in r['classes'])),fiveMetreMoatStrongCoastMin=min(r['minGuard'] for r in rs),numberDry=sum(r['dry'] for r in rs),fixedParentWords=words,continuousAreas={'meaning':['sum','largest connected','number of connected polygons'],'values':area},flight=f['site'],cameraStages=stages,oldOnlyPairOrder=pairs,verdict='geometric model only' if area['isolated']['deltaBelowM0p75'][1]>=4000 and pairs[0]['pass'] and all(r['dry'] for r in rs) else 'HOLD',detachedGeometryMeshes={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(D.glob('*surface.obj'))})
(D/'PHYSICAL-FEASIBILITY.json').write_text(json.dumps(receipt,indent=2)+'\n');print(receipt['verdict'],area);print(pairs);print([a['stock']['trueConservative5pointPixelsTerrainOnly'] for a in stages]);print(receipt['detachedGeometryMeshes'])
