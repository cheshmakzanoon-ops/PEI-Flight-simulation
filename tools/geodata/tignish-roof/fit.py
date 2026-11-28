from pathlib import Path
import numpy as np,json,hashlib,sys
from roof_model import fit
f=Path(sys.argv[1]);lock=json.loads((f/'LOCK.json').read_text());g=lock['authorGate'];rs=json.loads((f/'roster.json').read_text())['rows'];res={}
for m in rs:
 rid=m['row'];d=np.load(f/'author'/(str(rid)+'.npz'))['cells'];islands=np.bincount(d[:,-1].astype(int),minlength=3)
 r=dict(authorCells=len(d),perZone=islands.tolist(),selected=False)
 if len(d)>=32 and min(islands)>=4:
  model=fit(d[:,:3],np.asarray(m['origin']));t=model['train'];med,p90=t['roof'][:2]
  okay=med<=g['absMedianM'] and p90<=g['absP90M'] and t['flat'][1]-p90>=g['gainOverFlatP90M'] and t['single'][1]-p90>=g['gainOverSingleP90M'] and min(t['counts'])>=g['bothRidgeSidesFitMin']
  r.update(selected=bool(okay),**model)
 res[rid]=r
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
out={'lock':sha(f/'LOCK.json'),'roster':sha(f/'roster.json'),'model':sha(f/'roof_model.py'),'code':sha(f/'fit.py'),'res':res}
p=f/'author-seal.json';assert not p.exists();p.write_text(json.dumps(out,indent=1)+'\n'); print('author sha',sha(p),'candidates',[k for k,v in res.items() if v['selected']]); print('all author baseline/ridge',[ (k,v['authorCells'],round(v['train']['flat'][1],2),round(v['train']['roof'][1],2)) for k,v in res.items() if 'roof' in v])
