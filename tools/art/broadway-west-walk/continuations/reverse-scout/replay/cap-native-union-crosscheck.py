"""Screen-boundary union audit, source-only; intentionally no native occlusion claim."""
import ast, collections as cl, hashlib as h, json, sys
from pathlib import Path
import numpy as np
from scipy.ndimage import label
app,prior=map(Path,sys.argv[1:])
def pin(path,want):
 b=path.read_bytes();assert h.sha256(b).hexdigest()==want
 return b
p=json.loads(pin(app/'PRELOCK.json','b70d54b81280b346de438a693c90ce431eab2e396fba0837e2b43e09b52132b9'))
a=json.loads(pin(app/'COURSE.json','c8772b261ffc7f32cacf4a6f7261560a77b5304a4f3b2fb97663835f37cb60ee'))
g=json.loads(pin(prior/'BROADWAY-EXACT-SOURCE.json',p['physicalSource']['referenceCoOwners']))
f=next(x for x in g['chunk']if x['tag']=='subject-cap')
coords=np.frombuffer(pin(prior/'subject-cap.f64',p['physicalSource']['capModelWorldF64']),'<f8').reshape(-1,3,3)
W,H,*_=p['viewport']
src=pin(prior/'depth-broadway-actual-old.py','ce5843b4ca622e9e2f58c120a77a4af23244098fd8ff83074b281d02b535095d')
names=['mat','homogeneous','explicit32','project']
exec(compile(ast.Module(body=[x for x in ast.parse(src).body if isinstance(x,ast.FunctionDef)and x.name in names],type_ignores=[]),'signed-projection-kernels','exec'))
M=mat(f['matrix'])
sides=cl.Counter(tuple(sorted((tuple(t[i]),tuple(t[(i+1)%3]))))for t in coords for i in range(3))
assert len(coords)==18 and cl.Counter(sides.values())=={1:20,2:17}
boundary=cl.defaultdict(list)
for (a0,b0),n in sides.items():
 if n==1:boundary[a0].append(b0);boundary[b0].append(a0)
assert all(len(v)==2 for v in boundary.values())
point=min(boundary);outline=[point]
previous=None
while True:
 candidate=next(x for x in sorted(boundary[point])if x!=previous)
 if candidate==outline[0]:break
 assert candidate not in outline
 outline.append(candidate);previous,point=point,candidate
assert len(outline)==len(boundary)==20
def show(x):
 assert (x[...,3]>0).all()
 return np.stack(((.5+.5*x[...,0]/x[...,3])*W,(.5-.5*x[...,1]/x[...,3])*H),-1)
def area(p):
 return .5*abs(np.cross(p,np.roll(p,-1,axis=0)).sum())
import runpy
uf=runpy.run_path(str(Path(__file__).with_name('cap-union-kernel.py')))
assert np.array_equal(np.asarray(outline),uf['exact_outline'](coords))
def square_union(poly,mask):
 return uf['fully_closed'](poly,mask.shape,mask)
def stats(v):
 c,n=label(v,np.ones((3,3),int))
 return {'fullClosedSquares':int(v.sum()),'components':int(n),'largest':int(np.bincount(c.ravel())[1:].max()) if n else 0}
cut=p['cropGuard'];roi=np.zeros((H,W),bool)
roi[cut['allOldHudCeilingY']:cut['allOldHudFloorY'],cut['screenMargin']:W-cut['screenMargin']]=True
x,y,u,v=cut['conservativeWholeAirframeAndPropBox'];roi[y:v,x:u]=False
styles=['geometric-double','uncontracted-binary32','cpu-model-view-then-binary32']
out=[]
for cadence in a['schedule']:
 for scene in cadence['views'][:2]:
  P,V=map(mat,(scene['P'],scene['V']));each=[];strict=roi.copy()
  for mode in styles:
   tri=show(project(coords,M,P,V,mode));poly=show(project(np.asarray(outline),M,P,V,mode))
   # Projection must not have folded overlaps; check signed coverage area.
   error=abs(sum(map(area,tri))-area(poly))
   assert error<=1e-6 and uf['projected_manifold'](poly,tri)
   full=square_union(poly,roi)
   strict&=full;each.append({'mode':mode,'projectedAreaConservationErrPx2':error,**stats(full)})
  out.append({'travel':scene['actualModeledTravel'],'testWindowM':scene['cut'],'allThreeIntersection':stats(strict),'profiles':each})
print(json.dumps({'scope':'Nonoccluded projected candidate top only, except conservative screenshot edge bands; no depth, roofs/trees, visible continuity, old road reader, browser or deploy claim. Boundary joins certified mesh facets instead of eroding internal triangulation diagonals.', 'capBoundaryEdges':len(outline),'closedAreaRows':out},indent=2,allow_nan=False))
