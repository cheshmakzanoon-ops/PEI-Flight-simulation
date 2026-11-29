import importlib.util,json,sys,tempfile
from pathlib import Path
import numpy as np
here=Path(__file__).parent
spec=importlib.util.spec_from_file_location('fit',here/'fit-author.py');f=importlib.util.module_from_spec(spec);spec.loader.exec_module(f)
sp=here/'split.json';g=json.loads(sp.read_text());center=np.asarray(g['center']);basis=np.asarray(g['basis'])
ring=(np.asarray(g['outlineNative'])-center)@basis
k=float(ring[:,1].min()+.6*np.ptp(ring[:,1]))
stock=14.618598937988281
def data(lines,flat=False):
 result=[]
 for x,y in lines:
  q=np.asarray([(x+.5)*.5,(y+.5)*.5])
  u,v=(q-center)@basis
  z=stock-.15 if flat else stock-.15+.024*u-.34*abs(v-k)
  result.append([x,y,*q.tolist(),float(z)])
 return result
def check(packet):
 with tempfile.TemporaryDirectory() as d:
  p=Path(d)/'author.json'
  p.write_text(json.dumps({'schema':'souris-roof-author-v1','selectionSHA256':f.H(sp.read_bytes()),'author':packet}))
  return f.read_author(sp,p)
plan,x=check(data(g['gridHalfMetres']['author']));out=f.solve(plan,x,stock)
assert out and out['angle']==0 and out['ridgeFraction']==.6 and out['p90']<1e-8
plan,x=check(data(g['gridHalfMetres']['author'],True));assert f.solve(plan,x,stock)is None
extra=sorted(data(g['gridHalfMetres']['author']+g['gridHalfMetres']['held0'][:1]))
try:check(extra)
except ValueError as e:assert 'outside frozen' in str(e)
else:raise AssertionError('held source trespassed into author')
print('Synthetic gable/flat/held-denial checks pass; no LiDAR used.')
