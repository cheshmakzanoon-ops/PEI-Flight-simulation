"""Compact two actual stock-role frames; no unchanged whole backdrop."""
from pathlib import Path
import hashlib,json,sys
from PIL import Image,ImageDraw
import numpy as np

def sha(b):return hashlib.sha256(b).hexdigest()
def fields(raw,f,sid,rid,buf):
 k=recover(raw/f'{sid}-{rid}-{f}.npz',buf,'replace')
 return k
def recover(path,base,what):
 q=base.copy()
 with np.load(path,allow_pickle=False) as d:
  i=d['index'];x=d[what]
  assert i.dtype.str=='<u4' and i.ndim==1 and np.all(np.diff(i.astype('i8'))>0)
  assert x.dtype==np.uint8 and x.shape==(i.size,4) and np.all(i<760*1200)
  q.reshape(-1,4)[i]=x
 return q
def check(report,data):
 assert report['pass'] and report['travelM']>=150 and len(report['frames'])==2
 rows=[]
 for j,f in enumerate(report['frames']):
  assert f['seal']['match'] and f['flatHeightSpreadY']==[0,0] and f['exactRestore']
  masks=[]
  for k,r in enumerate(f['roleRows']):
   A,B=(data[f'{j}_{k}_{name}'] for name in ['A','B'])
   assert np.array_equal(A[:,:,3],B[:,:,3])
   m=np.any(A[:,:,:3]!=B[:,:,:3],axis=2);masks.append(m)
   assert int(m.sum())==r['roofPixels']
   rows.append((f['exactPose']['time'],r['row'],int(m.sum())))
  assert not np.any(masks[0]&masks[1])
 return rows
def pack(raw,doc):
 report=json.loads((raw/'receipt.json').read_text())
 assets={}; out=[]; boards=[]
 doc.mkdir(exist_ok=True)
 for i,x in enumerate(report['frames']):
  f=raw/f'{i}-old.png';assert sha(f.read_bytes())==x['originalAperture']
  src=np.array(Image.open(f).convert('RGBA'));assert src.shape==(760,1200,4)
  supports=[]
  for j,q in enumerate(x['roleRows']):
   marks=[]
   for mark in ['A','B']:
    a=fields(raw,mark,i,j,src);assert sha(a.tobytes())==q[mark]['rgbaSHA256']
    assert np.array_equal(src[:,:,3],a[:,:,3]);assets[f'{i}_{j}_{mark}']=a;marks.append(a)
   m=np.any(marks[0]!=marks[1],axis=2);supports.append(m)
  yy,xx=np.where(np.any(supports,axis=0))
  x0,x1=max(0,int(xx.min())-25),min(1200,int(xx.max())+25)
  y0,y1=max(0,int(yy.min())-25),min(760,int(yy.max())+25)
  bbox=[x0,y0,x1,y1];assets[f'{i}_original']=src[y0:y1,x0:x1].copy()
  old=src[y0:y1,x0:x1,:3];labelled=old.copy()
  for color,m in zip([(251,207,72),(92,200,241)],supports):labelled[m[y0:y1,x0:x1]]=color
  boards.append((Image.fromarray(old),Image.fromarray(labelled),i))
  out.append(bbox)
 solids=check(report,assets)
 z={'rectangles':np.array(out,dtype='<i4')}
 for i in range(2):
  z[f'{i}_old']=assets[f'{i}_original']; full=np.array(Image.open(raw/f'{i}-old.png').convert('RGBA'))
  for j in range(2):
   for marker in ['A','B']:
    key=f'{i}_{j}_{marker}'
    arr=assets[key]; ix=np.flatnonzero((arr!=full).any(axis=2)).astype('<u4')
    z[key+'_index']=ix;z[key+'_xor']=np.bitwise_xor(arr.reshape(-1,4)[ix],full.reshape(-1,4)[ix])
 f=doc/'oleary-complete-pair.npz';np.savez_compressed(f,**z)
 d=doc/'oleary-complete-pair.json'
 d.write_text(json.dumps({'receipt':report,'capsuleSHA256':sha(f.read_bytes())},indent=2)+'\n')
 w=max(a.width for a,_,i in boards); hh=sum(a.height+24 for a,_,i in boards)
 p=Image.new('RGB',(2*w+44,hh+49),(24,30,31));paint=ImageDraw.Draw(p)
 paint.text((12,8),'O’LEARY: ACTUAL STOCK CHASE',fill='white')
 paint.text((w+31,8),'SAME FRAMES: ROOF ROLE MARKERS',fill='white')
 y=30
 for a,b,i in boards:
  p.paste(a,(12,y));p.paste(b,(w+31,y));y+=a.height+2
  paint.text((12,y),str(round(report['frames'][i]['exactPose']['time'],3))+' s, original terrain and building shapes',fill='white');y+=22
 paint.text((12,y+1),'Yellow: row 124. Blue: row 180. Native-size fields, no reshaping.',fill='white')
 p.save(doc/'oleary-complete-comparison.webp',lossless=True)
 print(solids)
def audit(doc):
 x=json.loads((doc/'oleary-complete-pair.json').read_text())
 file=doc/'oleary-complete-pair.npz';assert sha(file.read_bytes())==x['capsuleSHA256']
 matrices={}
 with np.load(file,allow_pickle=False) as data:
  for i,(x0,y0,x1,y1) in enumerate(data['rectangles']):
   b=np.zeros((760,1200,4),dtype='u1');b[:,:,3]=255
   b[y0:y1,x0:x1]=data[f'{i}_old']
   for j in range(2):
    for letter in ['A','B']:
     k=f'{i}_{j}_{letter}'
     ix,a=data[k+'_index'],data[k+'_xor'];assert ix.dtype.str=='<u4' and np.all(np.diff(ix.astype('i8'))>0)
     assert a.shape==(ix.size,4) and not np.any(a[:,3]) and np.all(ix<760*1200)
     c=b.copy();c.reshape(-1,4)[ix]^=a;matrices[k]=c
 for t,row,count in check(x['receipt'],matrices):print(f'{t:.5f} s, old row {row}: {count} physical role pixels')
 print('Two archived real poses reproduced. No unchanged full backdrop, GPU, or source-point reads.')
if sys.argv[1]=='pack':pack(Path(sys.argv[2]),Path(sys.argv[3]))
elif sys.argv[1]=='check':audit(Path(sys.argv[2]))
else:raise SystemExit(64)
