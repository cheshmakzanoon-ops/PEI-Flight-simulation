"""Souris documentary plate: original/alpha/owner bounds and authentic visible sash gates."""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label
O=np.array([72537.61841585,0,16106.40734567]);U=np.array([.9592016581,0,.2827227955])
N=np.array([-.2827227955,0,.9592016581])
sash=[[-3.12,.83,18.36,2.27],[-.45,.74,18.40,2.23],[.45,.74,18.40,2.23],[3.12,.83,18.36,2.27]]
def intersections(s, x, y):
 p=np.asarray(s['P']).reshape(4,4).T;v=np.asarray(s['V']).reshape(4,4).T
 inv=np.linalg.inv(p@v)
 for dx,dy in [(0,0),(0,1),(1,0),(1,1)]:
  q=np.column_stack(((x+dx)*2/1080-1,1-(y+dy)*2/700,np.ones(len(x)),np.ones(len(x))))
  far=(inv@q.T).T;far=far[:,:3]/far[:,3,None]
  eye=np.asarray(s['eye']);z=(O-eye)@N/((far-eye)@N);point=eye+(far-eye)*z[:,None]
  yield np.column_stack(((point-O)@U,point[:,1]))
def px(a,root):
 p=root/a['file'];r=p.read_bytes();assert hashlib.sha256(r).hexdigest()==a['pngSHA256']
 im=np.array(Image.open(p).convert('RGBA'),np.uint8);assert im.shape==(700,1080,4)
 assert hashlib.sha256(im[::-1].tobytes()).hexdigest()==a['sha']
 return im
def usable(d):
 y,x=np.mgrid[:700,:1080];u=np.ones((700,1080),bool)
 assert isinstance(d,list)
 for h in d:
  l,t,r,b=h['rect'];u&=~((x+1>=l)&(x<=r)&(y+1>=t)&(y<=b))
 return u
def plate_support(pose):
    source=np.array([O+U*u+[0.,y,0.] for u,y in [(-4.45,12.58),(4.45,12.58),(4.45,21.69),(-4.45,21.69)]])
    source=np.column_stack((source,np.ones(4)))
    P=np.array(pose['P']).reshape(4,4).T;V=np.array(pose['V']).reshape(4,4).T
    ans=np.zeros((700,1080),bool)
    for typ in (np.float64,np.float32):
      c=(P.astype(typ)@(V.astype(typ)@source.T.astype(typ))).T
      for i in range(3):
       for sig in (-1,1):
        ar=[]
        if len(c)<3:break
        a=c[-1];d=a[3]+sig*a[i]
        for b in c:
         e=b[3]+sig*b[i]
         if (d>=0)!=(e>=0):ar.append(a+(b-a)*d/(d-e))
         if e>=0:ar.append(b)
         a,d=b,e
        c=np.asarray(ar)
      if len(c)<3:continue
      q=c[:,:2]/c[:,3,None]*[540,-350]+[540,350]
      l,t=np.maximum(np.floor(q.min(axis=0)-.5).astype(int),0)
      r,b=np.minimum(np.ceil(q.max(axis=0)+.5).astype(int),[1080,700])
      if l>=r or t>=b:continue
      Y,X=np.mgrid[t:b,l:r];X=X+.5;Y=Y+.5
      left=[];right=[]
      for a,z in zip(q,np.roll(q,-1,axis=0)):
       dx,dy=z-a;edge=dx*(Y-a[1])-dy*(X-a[0]);span=.5*(abs(dx)+abs(dy))
       left.append(edge>=-span);right.append(edge<=span)
      bounds=(X+.5>=q[:,0].min())&(X-.5<=q[:,0].max())&(Y+.5>=q[:,1].min())&(Y-.5<=q[:,1].max())
      ans[t:b,l:r]|=bounds&(np.array(left).all(axis=0)|np.array(right).all(axis=0))
    return ans
def execute(a):
 f=a.raw;d=json.loads((f/'receipt.json').read_bytes())
 assert d['paintSubmissions']==4 and not d['errors'] and d['dispatch'] in (['ready',None],['asset-ready',None])
 windows=json.loads(a.spec.read_bytes())['windows']
 assert set(d['frames'])=={str(z[0])for z in windows}
 out={'scope':'Native appearance of a documentary copy, whole original geometry untouched. The four 2nd-tier sash groups have separate optical proof. Lower pair may be visible at only one cut.'}
 for i,j in windows:
  t=d['frames'][str(i)];o=t['old'];assert t['closed'] and o['prior']['d']<i<=o['d']<j and o['prior']['time']<o['f']['time']
  old=px(o,f);p={k:px(a,f)for k,a in t['arms'].items()}
  for k in ('neutral','paintNeutral','restore','paintRestored'):assert np.array_equal(p[k],old),k
  assert np.array_equal(p['paint'],p['paintRepeat'])
  assert np.all(old[:,:,3]==255)and all(np.array_equal(a[:,:,3],old[:,:,3]) for a in p.values())
  role_any=(p['frontA'][:,:,:3]!=p['frontB'][:,:,:3]).any(axis=2)
  role=np.all(p['frontA'][:,:,:3]==[255,0,255],axis=2)&np.all(p['frontB'][:,:,:3]==[0,255,0],axis=2)
  diff=np.max(np.abs(p['paint'][:,:,:3].astype(np.int16)-old[:,:,:3]),axis=2)
  assert not np.any((diff>0)&~role_any),'candidate escaped existing native role'
  assert not np.any((diff>0)&~plate_support(o)), 'changed colors outside actual projected source plate'
  mask=usable(t['hud']);strong=(diff>3)&mask;owners=role&strong
  y,x=np.where(owners);corners=np.stack([q for q in intersections(o,x,y)])
  sashes=[int(np.all((corners[:,:,0]>=u-w/2)&(corners[:,:,0]<=u+w/2)&(corners[:,:,1]>=y)&(corners[:,:,1]<=y+h),axis=0).sum())
   for u,w,y,h in sash]
  cc,_=label(strong,np.ones((3,3),bool));largest=int(np.bincount(cc.ravel(),minlength=1)[1:].max(initial=0))
  assert np.sum(strong)>=240 and largest>=45 and min(sashes)>=4, (i,int(strong.sum()),largest,sashes)
  out[str(i)]={'distance':o['d'],'changedAll':int((diff>0).sum()),'changedAbove3OutsideHUD':int(strong.sum()),
   'closestComponent':largest,'oldPureOutsideHUD':int((role&mask).sum()),'fourSashPureActualChanged':sashes,
   'alphaExact':True,'exactControlsAndRestore':True,'bounds':[-4.45,4.45,12.58,21.69]}
 return out
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--raw',required=True,type=Path);p.add_argument('--spec',required=True,type=Path);p.add_argument('--out',required=True,type=Path);a=p.parse_args()
 a.out.write_text(json.dumps(execute(a),indent=2)+'\n')
