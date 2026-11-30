"""Read-only exact same-scope native receipt and stock wall support audit."""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image

NAMES=['old','neutral','service','serviceRepeat','restore']
VIEWS=['joinery','low','return']
H=lambda b:hashlib.sha256(b).hexdigest()
W,Y=960,600
def projection_cover(payload,receipt,dtype):
   p=np.array(payload['geo']['position']['words'],np.uint32).view(np.float32).astype(dtype).reshape(-1,3)
   p=np.c_[p,np.ones(len(p),dtype=dtype)]
   M=lambda key:np.array(receipt[key],dtype=dtype).reshape(4,4,order='F')
   clip=((p@M('model').T)@M('viewMatrix').T)@M('projection').T
   assert np.min(clip[:,3])>0
   nd=clip[:,:3]/clip[:,3,None]
   assert np.max(np.abs(nd))<1, 'all frozen model triangles must stay in the frustum'
   xy=np.c_[(nd[:,0]+1)*W*.5,(1-nd[:,1])*Y*.5].astype(float)
   r=np.array(payload['geo']['topFlag']['words'],np.uint32).view(np.float32)[::3]
   axes={0:np.zeros((Y,W),bool),1:np.zeros((Y,W),bool)}
   for role,tri in zip(r,xy.reshape(-1,3,2),strict=True):
      a,b=tri.min(0);c,d=tri.max(0)
      x0=max(0,int(np.floor(a))-1);x1=min(W,int(np.ceil(c))+1)
      y0=max(0,int(np.floor(b))-1);y1=min(Y,int(np.ceil(d))+1)
      yy,xx=np.mgrid[y0:y1,x0:x1]+.5
      keep=(xx+.5>=a)&(xx-.5<=c)&(yy+.5>=b)&(yy-.5<=d)
      for p,q in zip(tri,np.roll(tri,-1,axis=0),strict=True):
         u,v=(q-p)[[1,0]]*[-1,1]
         ds=tri@np.array([u,v]);m=(abs(u)+abs(v))*.5
         f=xx*u+yy*v
         keep&=(f+m>=ds.min())&(f-m<=ds.max())
      axes[int(role)][y0:y1,x0:x1]|=keep
   return axes

def assess(args):
   raw=(args.native/'receipt.json').read_bytes()
   r=json.loads(raw);assert not r['errors'] and list(r['views'])==VIEWS
   a=(args.source/'src/stock.json').read_bytes();stock=json.loads(a)
   out={'source':H(a),'rawReceipt':H(raw),'scope':'actual detached 960×600 readback, no product scope, no measured finish/visibility','views':{}}
   for view,x in r['views'].items():
      arms=x['actualArms'];assert list(arms)==NAMES
      received={}
      ref=arms['old']['report']
      assert ref['samples']==4 and ref['calls']==2 and ref['triangles']==16
      assert ref['model']==stock['model'] and ref['geometry']==stock['geo']['position']['hash']
      assert ref['source']==stock['shader']['fragmentHash']
      for n in NAMES:
         f=arms[n];p=f['report']
         assert f['renderer']=={'w':W,'h':Y,'dpr':1}
         assert {k:v for k,v in p.items() if k!='arm'}=={k:v for k,v in ref.items() if k!='arm'}
         assert p['arm']=={'restore':'old','serviceRepeat':'service'}.get(n,n)
         data=(args.native/(view+'-'+n+'.png')).read_bytes();assert H(data)==f['png']['sha256']
         i=np.asarray(Image.open(args.native/(view+'-'+n+'.png')).convert('RGBA'))
         assert i.shape==(Y,W,4);received[n]=i
      old=received['old'];live=received['service']
      assert np.array_equal(old,received['neutral']) and np.array_equal(old,received['restore'])
      assert np.array_equal(live,received['serviceRepeat']) and np.array_equal(old[...,3],live[...,3])
      delta=np.abs(old[...,:3].astype(np.int16)-live[...,:3]).max(-1);assert (delta>1).sum()==x['changedRGBOverOne']
      roles={n:projection_cover(stock,ref,t) for n,t in [('f64',np.float64),('f32',np.float32)]}
      checks={k:{'oldWalls':int(a[0].sum()),'rgbOutsideOldWallClosedSquare':int(((delta>0)&~a[0]).sum()),
                  'rgbOutsideRoofOnlyClosedSquare':int(((delta>0)&~a[0]&a[1]).sum())} for k,a in roles.items()}
      out['views'][view]={'changedRGB':int((delta>0).sum()),'strongOver2':int((delta>2).sum()),
         'maxRGB':int(delta.max()),'checks':checks,'identicalAlphaAndFallback':True}
   return out

p=argparse.ArgumentParser(description=__doc__)
for f in ('source','native','output'):p.add_argument(f,type=Path)
a=p.parse_args();d=assess(a)
with a.output.open('x') as w:json.dump(d,w,indent=2,allow_nan=False);w.write('\n')
print(json.dumps(d))
