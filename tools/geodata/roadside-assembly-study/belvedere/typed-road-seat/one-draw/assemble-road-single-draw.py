"""Detached one-draw buffer plan for the exact original Scenery road. No renderer."""
from hashlib import sha256
from pathlib import Path
import json,sys
import numpy as np
root=Path(sys.argv[1]);out=Path(sys.argv[2])
H=lambda x:sha256(x).hexdigest()
base=root/'virtual-source';fit=root/'seat-geometry'
meta_b=(base/'OCCUPANCY-INPUTS.json').read_bytes()
meta_c=(fit/'DETACHED-ROAD-796.json').read_bytes()
assert H(meta_c)=='2afdb512c2a5d3d05afa90bba3d8a08cea8c4ce6c215eb3d6fb9528a0958ec44'
old,cand=map(json.loads,(meta_b,meta_c))
assert old['oldRoadTile']=='1,5' and old['oldRoadMatrix']==cand['oldModel']
assert cand['oldRemoved']==[12750,12798] and cand['newRows']==150
old_pins={
'position':'63a4d97c0b4fe9de43d833b85849c7674cbf19aa8ec27e3e1fc817171cf0f93a',
'normal':'741a6565e96b1195c76295002e101c23f893998cfb8b867997221f9ebe067801',
'color':'afe16cf51a0d082b62bc9fb858a96e243e1b2eea18e86493a86d7b2e83cc3fa5',
'roadSurface':'6a0c5df4fd78702ef02f7400dd7172bbe85a7bd9a4d9e3e5a08861155d5159d8'}
width={'position':12,'normal':12,'color':12,'roadSurface':2}
lanes={}
for a,w in width.items():
 b=old['roadAttributes'][a];c=cand['pins'][a]
 assert b['path']==f'road-{a}.bin' and c['file']==f'{a}.bin'
 p=(base/b['path']).read_bytes();q=(fit/c['file']).read_bytes()
 assert len(p)==b['bytes']==37260*w and len(q)==c['bytes']==150*w
 assert H(p)==b['sha256']==old_pins[a] and H(q)==c['sha256']
 assert b['normalized']==(a=='roadSurface')
 lanes[a]=(p,q)
l,r=cand['oldRemoved'];e=np.r_[np.arange(l),np.arange(37260,37410),np.arange(r,37260)].astype('<u2')
assert 0==len(e)%3 and len(e)==37362 and e.max()==37409 and len(np.unique(e))==len(e)
assert np.array_equal(e[e<37260],np.r_[np.arange(l),np.arange(r,37260)])
assert np.array_equal(e[l:l+150],np.arange(37260,37410)) and np.all(e[:l]<l) and np.all(e[l+150:]>=r)
out.mkdir(exist_ok=False)
def save(k,x):
 f=k+'.bin'
 with (out/f).open('xb')as h:h.write(x)
 return {'file':f,'bytes':len(x),'sha256':H(x)}
report={'scope':'Detached one-draw buffer candidate strictly for original no-crossings Scenery ABI. There was no WebGL draw, shader install, frame timing, or visually verified change.',
 'material':'Exact original active material must remain linked and be proved separately. Do not use this packet with mapped crossing slot.',
 'oldRootP':old_pins['position'],'candidate':H(meta_c),'oldDroppedHalfOpen':[l,r],
 'layout':{'oldPrefixCount':37260,'appendedCandidateRows':150,'finalVertexBankRows':37410,'elementsCount':37362,'type':'Uint16Array'},
 'queue':'Original road q keeps one call, retained peer source sequence unchanged; place candidate triangles into the old index position. Any later native proof requires exact stock/neutral/preview/repeat/restore.',
 'nativeElements':save('combined-E',e.tobytes()),
 'combination':{k:{'published':save('combined-'+k,a+b),'oldPrefixSHA':H(a),'newSuffixSHA':H(b),'bytesPerRow':width[k],
                   'normalized':k=='roadSurface'}for k,(a,b)in lanes.items()}}
(out/'DETACHED-ONE-DRAW-PLAN.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n')
