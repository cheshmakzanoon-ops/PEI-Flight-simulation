from pathlib import Path
from pyproj import Transformer
import hashlib,json,sys
import numpy as np
d=Path(sys.argv[1]);conf=json.loads((d/'runtime.json').read_text());tiles=json.loads((d/'tiles.json').read_text());t=Transformer.from_crs(2961,4326,always_xy=True);sec=conf['geo'];O=sec['ORIGIN'];rr={r['id']:r for r in conf['runways']}
for fold in('author','held'):(d/fold).mkdir(exist_ok=True)
D=[('s','<f4'),('w','<f4'),('z','<f4'),('intensity','<u2'),('id','<u2'),('angle','<i2'),('cls','u1'),('n','u1'),('gps','<f8')]
log={}
for end in tiles['study']:
 if len(sys.argv)>2 and end['name'] not in sys.argv[2:]: continue
 assert all((d/(k+'.json')).is_file() for k in end['tiles']),'pending authenticated tile'
 n=end['name'];q=rr[end['id']];sw=1 if not end['flip']else -1;src=q['p']if sw>0 else q['q'];pieces=[];err=0
 for key in end['tiles']:
  f=d/(key+'-'+n+'.npz')
  if not f.exists():continue
  raw=np.load(f)['p'];meta=json.loads((d/(key+'.json')).read_text())['native'];scale=np.array(meta['scale']);off=np.array(meta['offset']);lon,lat=t.transform(raw['X']*scale[0]+off[0],raw['Y']*scale[1]+off[1]);dx=(lon-O['lon'])*sec['METRES_PER_LON']-src['x'];dz=(O['lat']-lat)*sec['METRES_PER_LAT']-src['z'];s=(dx*q['dx']+dz*q['dz'])*sw;w=(-dx*q['dz']+dz*q['dx'])*sw
  err=max(err,float(max(abs(s-raw['s']).max(),abs(w-raw['w']).max())));out=np.empty(len(raw),D)
  for k in ('n','angle','id','cls','intensity','gps'):out[k]=raw[k]
  out['s']=s;out['w']=w;out['z']=raw['Z']*scale[2]+off[2];pieces.append(out)
 p=np.concatenate(pieces);p=np.unique(p);sabs=p['s']if sw==1 else q['length']-p['s'];wabs=p['w']*sw
 key=np.floor(sabs).astype('int32')*1024+np.floor(wabs).astype('int32')+512;keys,ix=np.unique(key,return_inverse=True);fold=np.array([int.from_bytes(hashlib.sha256(('PEI-2020-runway-paint-v1:'+q['id']+':'+str(k)).encode()).digest()[:4],'big')%5<3 for k in keys])[ix]
 # Across-fold GPS sharing invalidates both instances; never permit the same real pulse to train and test.
 leak=np.intersect1d(p['gps'][fold],p['gps'][~fold]);ok=~np.isin(p['gps'],leak)
 for lab,mask in [('author',ok&fold),('held',ok&~fold)]:np.savez_compressed(d/lab/(n+'.npz'),p=p[mask])
 log[n]={'totalUnique':len(p),'author':int(sum(ok&fold)),'held':int(sum(ok&~fold)),'ambiguousPulses':len(leak),'rejectedReturns':int(sum(~ok)),'maxMetricQueryLinearizationErrorM':err,'cellsAuthor':len(np.unique(key[ok&fold])),'cellsHeld':len(np.unique(key[ok&~fold]))};print(n,log[n],flush=True)
(d/('split-log'+('-'+'-'.join(sys.argv[2:])if len(sys.argv)>2 else '')+'.json')).write_text(json.dumps(log,indent=1)+'\n')
