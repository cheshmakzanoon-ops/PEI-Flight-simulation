"""Consume saved external native queue proof only. No web, rendering or approval."""
from hashlib import sha256
from pathlib import Path
import argparse, json, math, gzip, struct
MODEL=(-33511.66796875,0.,6568.609375)
R_POS={'position':'781b840e4e36db964e4cf2f54f00fb786b2e6521853222445d9e5a56a9a65423',
       'normal':'979a9eeaa2e729b6f4459df5cbf80503d9aa4825a8836dcf3d960aa8ca584009',
       'color':'ec4ea0a32c92f24b63956eb3391e043b5d6be8e71e6963e81f2ef2fa673f5f42',
       'roadSurface':'a38a02d9d4e31ec6f891d596e0e3ea0c9a0d3860b79b5f9a23de315457009f72'}
G_POS={'position':'bad335ec0dbf24b60b78439d60bf3ee278ffbc46946012942436699009e0c98b',
       'uv':'ad45a06b38450170b20b3d76b1b5e60ed3c162a579f0b3361fe6013e3b66185a',
       'index':'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa'}
A_POS={'position':'6ae5bb8ffefd89e2e70ad4cec8685a98ce4f9eb06947a8fa2e6bda4b591120d6',
       'uv':'f4f74565459a5a4e94a53e85af41b7cac0bf22ca2e17c3c62cca05d76cd49db8',
       'mapleRoadbedChart':'c8e60e2ab69114c78626ed1fa8bd53063187fcc1a67b8139f6b82dc69b55b7df'}
G_SH={35633:'82b0e70cfb51e1520b71a2ed51c58567aec062d3571606ee8a5d11ddfa9e1c48',35632:'30d61f34a5807c0eacbfcb74333317438ca3a6d45f0ac4b1a2df260cc9947046'}
R_SH={35633:'f106d6e3add81bf4b731bc845c1cb00357374444407070fd568afedde454c3f7',35632:'94910ec89dd08d9e111c300e33639df4f595b171693afd362c8954621952432e'}
A_SH={35633:'ff9b829dc32beed35b0185da0ab8cfd61189e17f96a1576634c19258ab0762b2',35632:'d6de021f7c22752046dd98ac51628761844a8ea980c46feb731ec2055ffbfc1d'}
PH=['original','zero','raised','finished','repeat','restore']
def req(b,k):
 if not b:raise ValueError(k)
def digest(x):return sha256(x).hexdigest()
def hsh(r):return {k:o['sha256']for k,o in r['binding'].items()}
def sh(r):return {a['type']:a['sha256']for a in r['shader']}
def f32(x):return struct.unpack('<f',struct.pack('<f',x))[0]
def normalize(frame):
 req(frame['format']==[8,8,8,8,24,4] and frame['actualPixels']==[1200,760,1200,760,1] and frame['readFbo']==0,
     'nonliteral default native raster')
 q=frame['queue']
 req(all(o['vao']>0 and o['program']>0 and o['shader'] and all(a['sha256'] for a in o['shader']) for o in q),
     'uncertified peer primitive')
 return q
def one(queue,role):
 q=[(i,r)for i,r in enumerate(queue)if r.get('role')==role]
 req(len(q)==1,'measured role not unique '+role);return q[0]
def matrix(r,ground,v):
 u=r['uniforms'];g=ground['uniforms'];req(u['projectionMatrix']==g['projectionMatrix'],'P differs at actual owner')
 if v:req(u['viewMatrix']==g['viewMatrix'],'V differs at actual owner')
def fit_stock(queue,pose):
 i,g=one(queue,'floor');j,r=one(queue,'road')
 req(i<j and g['tuple']==[1,4,75264,5123,0] and r['tuple']==[0,4,0,9258],'same old road and receiver exact')
 req(hsh(g)==G_POS and hsh(r)==R_POS and sh(g)==G_SH and sh(r)==R_SH,'old native source/VAO content changed')
 req(g['ebo'] is not None and r['ebo'] is None and g['binding']['index']['key']==g['ebo'],'actual live old EBO')
 req(g['uniforms']['modelMatrix'][12:15]==list(MODEL) and r['uniforms']['modelMatrix'][12:15]==[-32500,0,7500],
     'actual distinct stock world anchors')
 req(g['state']['viewport']==r['state']['viewport']==[0,0,1200,760],'actual old GL viewport')
 req(g['state']['color']==r['state']['color']==[True]*4 and g['state']['depth'][:2]==r['state']['depth'][:2]==[True,True],
     'stock ineffective raster')
 req(g['uniforms']['projectionMatrix']==[f32(v)for v in pose['projection']] and g['uniforms']['viewMatrix']==[f32(v)for v in pose['inverse']],
     'actual floor matrix not the sealed real port lens')
 matrix(r,g,'viewMatrix' in r['uniforms'])
 req(len([o for o in queue if o['tuple']==[0,4,0,28686]])==1,'stock full old Q roof tuple not uniquely accountable')
 return i,j
def compare(frames,arm_names,arm_data,pose):
 req(len(frames)==len(arm_names) and arm_names[0] in ('original','stock'),'native frames may not align to named/raw arms')
 queues={k:normalize(x)for k,x in zip(arm_names,frames)}
 q=queues[arm_names[0]];floor_i,road_i=fit_stock(q,pose)
 for n,r in queues.items():
  req(len(r)==arm_data[n]['nativeCalls'] and [x['tuple']for x in r]==arm_data[n]['trace'],
      'unobserved native draw lanes or wrong phase order in '+n)
  if n in ('original','stock','restore','restored'):
   req(r==q,'literal stock/restore co-owners or queue drift')
 positions={}
 for n in set(arm_names)&{'zero','raised','finished','repeat'}:
  r=queues[n]
  i,extra=one(r,'overlay')
  req(r[:i]+r[i+1:]==q and len(r)==len(q)+1,'new pass changed other keyed native rows')
  req(i>floor_i and extra['tuple']==[0,4,0,1524] and extra['ebo'] is None,'nonlocal extra overlay draw')
  req(arm_data[n]['triangles']==arm_data[arm_names[0]]['triangles']+508,'wrong physical extra face budget')
  req(extra['uniforms']['modelMatrix']==q[floor_i]['uniforms']['modelMatrix'],'different native overlay world anchor')
  matrix(extra,q[floor_i],True)
  keys=hsh(extra);expected={k:v for k,v in A_POS.items()if k in ('position','uv')or n in ('finished','repeat')}
  req(keys==expected and sh(extra)==(A_SH if n in ('finished','repeat')else G_SH),'diffuse/native chart shader mismatch, wrong bytes, or unexpected active inputs')
  state=extra['state'];req(state['viewport']==[0,0,1200,760] and state['polygon'] is None and state['scissor'] is None,
                             'polygon margin engineered in GL instead of positive source geometry')
  if n=='zero':
   req(state['color']==[False]*4 and not state['depth'][1],'zero arm must literally write no color or depth')
  else:
   req(state['color']==[True]*4 and state['depth'][:2]==[True,True],'positive wrong physical raster')
   if n in ('finished','repeat'):req(extra['uniforms'].get('mapleGroundGain')==1,'unknown actual compiled finish gain')
  positions[n]=i
 req(len(set(positions.values()))<=1,'overlay changed own sorted slot')
 if 'finished' in queues and 'repeat' in queues:req(queues['finished']==queues['repeat'],'active repeated actual native state differs')
 return dict(contract='Actual postdraw default keyed states/slots equality, not quiet source assertions',
             oldQueue=len(q),originalFloor=floor_i,originalRoad=road_i,overlayIndices=positions,
             oldCountByShape={str(i):sum(r['tuple'][0]==i for r in q)for i in range(4)})
def cli():
 p=argparse.ArgumentParser();p.add_argument('receipt',type=Path);p.add_argument('evidence',type=Path)
 p.add_argument('--evidence-key',default='');p.add_argument('--case-key',default='active')
 p.add_argument('--arms',required=True);p.add_argument('--proof',type=Path,required=True);a=p.parse_args()
 j=json.loads(a.receipt.read_bytes());e=json.loads(a.evidence.read_bytes())
 for n in a.evidence_key.split('.'):
  if n:e=e[n]
 q=j[a.case_key];names=a.arms.split(',')
 req(not e['error'],'external native capture failed: '+str(e['error']))
 r=compare(e['frames'],names,q,j['pause']);r.update(receipt=digest(a.receipt.read_bytes()),evidence=digest(a.evidence.read_bytes()))
 vals={}
 for n in names:
  rec=q[n];data=gzip.decompress((a.receipt.parent/rec['raw']).read_bytes())
  req(len(data)==3648000 and data[3::4]==b'\xff'*912000 and digest(data)==rec['sha256'],'corrupt native raw')
  vals[n]=rec['sha256']
 for subset in [('original','zero','restore'),('finished','repeat')]:
  common=[vals[n]for n in subset if n in vals]
  req(len(set(common))<=1,'actual raw hold '+str(subset))
 r['raw']=vals
 a.proof.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
if __name__=='__main__':cli()
