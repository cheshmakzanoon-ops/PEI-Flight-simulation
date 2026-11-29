import json,sys,math,numpy as np
from pathlib import Path
d=Path(sys.argv[1]);conf=json.loads((d/'runtime.json').read_text());R={x['id']:x for x in conf['runways']};stud={x['name']:x for x in json.loads((d/'tiles.json').read_text())['study']};fit=json.loads((d/'FIT.json').read_text());q=json.loads((d/'blind.json').read_text());qual=json.loads((d/'quarters.json').read_text());photo=json.loads((d/'ortho.json').read_text());out={}
for name,pairs in q['ends'].items():
 f=stud[name];r=R[f['id']];sg=1 if not f['flip']else -1;oldW=8*r['width']/128;other=[x for k,x in R.items() if k!=f['id']];p=np.array([r['p']['x'],r['p']['z']]if sg>0 else[r['q']['x'],r['q']['z']]);along=np.array([r['dx'],r['dz']])*sg;across=np.array([-along[1],along[0]]);imgs=iter(photo['ends'][name]);cert=[]
 for ii,z in enumerate(pairs):
  ref=next(imgs)if z['pass']else None
  if not (ref and ref['corroborates'] and qual[name][ii]['spatialAcceptance']):continue
  boxes=fit['ends'][name]['pairs'][ii];co=[]
  for a,b,u,v in boxes:
   verts=np.array([p+s*along+w*across for s,w in[(a,u),(a,v),(b,v),(b,u)]]);controls=[]
   for h in other:
    axis=np.array([h['dx'],h['dz']]);dd=verts-np.array([h['p']['x'],h['p']['z']]);sv=dd@axis;wv=dd@np.array([-axis[1],axis[0]]);ifx=(wv.min()>h['width']/2 or wv.max()<-h['width']/2 or sv.max()<0 or sv.min()>h['length']);controls.append({'peer':h['id'],'separatingProjectionExists':bool(ifx),'stationRange':list(sv[[np.argmin(sv),np.argmax(sv)]]),'transverseRange':list(wv[[np.argmin(wv),np.argmax(wv)]])});assert ifx
   # Original generic cost & terrain composition: edges min 3px and centre ±.9/128; preserve all these marks.
   texelEdges=[(u/r['width']+.5)*128,(v/r['width']+.5)*128];assert min(texelEdges)>5 and max(texelEdges)<123 and (max(texelEdges)<63.1 or min(texelEdges)>64.9)
   co.append({'worldCorners':verts.tolist(),'atlasColumns':texelEdges,'atlasRowsEndOriented':[a/r['length']*2048,b/r['length']*2048],'otherOwners':controls})
  cert.append({'gameRunway':r['id'],'flip':f['flip'],'oldDimensionsM':[36,oldW],'oldPairAreaM2':2*36*oldW,'newPairAreaM2':sum((b-a)*(v-u)for a,b,u,v in boxes),'boxBounds':co})
 out[name]=cert
(d/'runtime-geometry.json').write_text(json.dumps(out,indent=1)+'\n');print([(k,[r['newPairAreaM2']for r in v])for k,v in out.items()])
