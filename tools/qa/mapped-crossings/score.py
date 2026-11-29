#!/usr/bin/env python3
"""Independent decoded RGBA, ordered draw, and geographic projection checks on actual gameplay frames."""
from pathlib import Path
import argparse,base64,hashlib,json,struct
import numpy as np
from PIL import Image
def sha(x):return hashlib.sha256(x).hexdigest()
def captured(data,receipt):
 b=data.read_bytes();a=np.asarray(Image.open(data).convert('RGBA'))
 assert sha(b)==receipt['png']and sha(a.tobytes())==receipt['rgba'];return a
def panel_table(repo):
 t=(repo/'src/render/mapped-crossings.generated.ts').read_text();wire=json.loads(t[t.index('={')+1:t.rindex(';')]);info=json.loads((repo/'tools/qa/mapped-crossings/geometry.json').read_text());result={}
 for key,(n,stock,hook,encoded)in wire.items():
  panels=info[key]['mappedPanels'];data=base64.b64decode(encoded);assert len(data)==169*len(panels)
  for i,r in enumerate(panels):
   start=169*i;v=struct.unpack_from('<I',data,start)[0];assert v==r['start'];verts=np.array(struct.unpack_from('<18f',data,start+4)).reshape(6,3);tx,tz=map(int,key.split(','));verts[:,0]+=(tx+.5)*5000;verts[:,2]+=(tz+.5)*5000
   result[r['way']]=verts
 return result
def ground(c,pts):
 for tri in [pts[:3],pts[3:]]:
  p=np.column_stack((tri[:,0],tri[:,2],np.ones(3)))
  weight=np.linalg.solve(p.T,[*c,1])
  if np.min(weight)>=-1e-6:return float(np.dot(weight,tri[:,1]))
 raise ValueError('Source anchor does not overlay its own six-vertex native road panel')
def verify(repo,raw,require_all=True):
 J=json.loads((raw/'receipt.json').read_text());assert not J.get('errors');src=json.loads((repo/'data/odbl/mapped-crossings/selected.json').read_text());P=panel_table(repo);assert len(P)==len(src)==22
 observed={};result=[];bs={};totals={}
 for a in J['captures']:
  pose=a['pose'];name=pose['site'];idx=observed.get(name,0);observed[name]=idx+1;tag=name+'-'+str(idx);m=a['frames'];assert set(m)=={'native','stock','pink','green','restored'};im={}
  for kind,stamp in m.items():
   path=raw/(tag+'-'+kind+'.png')
   if not path.exists()and kind=='restored':assert stamp['png']==m['native']['png'];path=raw/(tag+'-native.png')
   im[kind]=captured(path,stamp)
  ordinary_path=raw/(tag+'-ordinary.png');ordinary_path=ordinary_path if ordinary_path.exists()else raw/(tag+'-native.png')
  original=captured(ordinary_path,a['ordinary']);x=im['native'];assert np.array_equal(x,original)and np.array_equal(x,im['restored'])
  assert len({(v['queue'],v['calls'],v['tri'],tuple(v['drawn']))for v in m.values()})==1 and m['native']['drawn'];assert all(np.array_equal(x[:,:,3],v[:,:,3])for v in im.values())
  delta=np.max(abs(x[:,:,:3].astype(np.int16)-im['stock'][:,:,:3].astype(np.int16)),axis=2);seen=delta>0;mask=np.any(im['pink']!=im['green'],axis=2);assert not np.any(seen&~mask)
  bounds=np.zeros_like(seen);overlaps=np.zeros(seen.shape,dtype=np.uint8);screens=[];camera=a['actual'];V=np.array(camera['v']).reshape(4,4).T;F=np.array(camera['pr']).reshape(4,4).T;W,H=camera['w'],camera['h'];assert [W,H]==[x.shape[1],x.shape[0]];ids={q['way']:q for q in a['projected']};vis=[]
  for r in src:
   if ','.join(map(str,r['tileOwner']))not in pose['marked']:continue
   h=ground(r['art'][:2],P[r['way']]);pts=np.array([[u,h+dv,v,1]for u,v in r['corners'] for dv in [-.6,.6]])
   clip=(F@V@pts.T).T;q=clip[:,:3]/clip[:,3,None];q[:,0]=(.5+.5*q[:,0])*W;q[:,1]=(.5-.5*q[:,1])*H;assert np.allclose(q,ids[r['way']]['corners'],rtol=1e-8,atol=.0001)
   if not np.all((q[:,2]>-1)&(q[:,2]<1)):continue
   lo=np.maximum([0,0],np.floor(q[:,:2].min(axis=0)-3).astype(int));hi=np.minimum([W,H],np.ceil(q[:,:2].max(axis=0)+3).astype(int)+1);l,t=lo;rr,b=hi
   if rr<=l or b<=t:continue
   bounds[t:b,l:rr]=True;overlaps[t:b,l:rr]+=1;screens.append((r['way'],r['style'],l,t,rr,b));hits=int(seen[t:b,l:rr].sum())
   if hits:vis.append([r['way'],r['style'],hits])
  exclusive=[[way,style,int(np.sum(seen[t:b,l:rr]&(overlaps[t:b,l:rr]==1)))]for way,style,l,t,rr,b in screens];exclusive=[q for q in exclusive if q[2]]
  assert not np.any(seen&~bounds)and not np.any(mask&~bounds)
  vals=[int(seen.sum()),int((delta>2).sum()),int(mask.sum())];assert vals==[a['proof'][k]for k in ['changed','changedGT2','guard']];bs.setdefault(name,[]).append([pose['x'],pose['z']]);totals[name]=totals.get(name,0)+vals[0]
  result.append({'site':name,'time':pose['t'],'rgbChanges':vals[0],'aboveTwo':vals[1],'markerPixels':vals[2],'boxesWithChangedPixels':vis,'changedPixelsExclusiveToOneProjectedBox':exclusive,'draws':m['native']['calls'],'triangles':m['native']['tri']})
 if require_all:
  assert set(observed)=={'charlottetown-north-roofs','spinnakers-low','hunter-river-trail'}and all(v==2 for v in observed.values())
  assert all(r['rgbChanges']>0 for r in result)
  for n,style in [('charlottetown-north-roofs','zebra'),('spinnakers-low','ladder'),('hunter-river-trail','lines')]:
   assert any(c[1]==style and c[2]>0 for x in result if x['site']==n for c in x['changedPixelsExclusiveToOneProjectedBox']), 'Each named regional example needs positive pixels exclusive to its own projected box'
  assert all(np.linalg.norm(np.subtract(pos[1],pos[0]))>25 for pos in bs.values())and all(n>0 for n in totals.values()),'Must have real movement and actual visibility in every named region'
 return result
if __name__=='__main__':
 pa=argparse.ArgumentParser(description=__doc__);pa.add_argument('native',type=Path);pa.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[3]);a=pa.parse_args();print(json.dumps(verify(a.repo.resolve(),a.native.resolve()),indent=1))
