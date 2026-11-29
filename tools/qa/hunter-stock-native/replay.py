"""Replay two stock native images and sparse paired diagnostic color arms. Geometric support is the
union of actual old R187 role triangles clipped in world, homogeneous and device space. No pixel padding."""
from pathlib import Path
import hashlib,json,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
H=lambda b:hashlib.sha256(b).hexdigest()
def clip(v,f):
 a=[];p=v[-1] if len(v) else None
 for q in v:
  dp,dq=f(p),f(q)
  if (dp>=0)!=(dq>=0):a.append(p+(dp/(dp-dq))*(q-p))
  if dq>=0:a.append(q)
  p=q
 return a
def polys(f,row):
 v=np.asarray(f['eye']).reshape(4,4).T;p=np.asarray(f['projection']).reshape(4,4).T;ret=[]
 for _,*pts in row['emittedRoof']:
  vs=[p@v@np.append(pt,1.)for pt in pts]
  for axis in range(3):
   for sign in (-1.,1.):
    if vs:vs=clip(vs,lambda a:a[3]+sign*a[axis])
  if len(vs)<3:continue
  ret.append([np.array([600*(1.+q[0]/q[3]),380*(1.-q[1]/q[3])])for q in vs])
 return ret
def inside_pixel(xx,yy,faces):
 for f in faces:
  poly=f
  for axis,ss,v in [(0,1.,xx),(1,1.,yy),(0,-1.,xx+1),(1,-1.,yy+1)]:
   if poly:poly=clip(poly,lambda x:ss*(x[axis]-v))
  if len(poly)>=3:
   poly=np.asarray(poly);area=abs(np.sum(poly[:,0]*np.roll(poly[:,1],-1)-poly[:,1]*np.roll(poly[:,0],-1)))/2
   if area>1e-12:return True
 return False
def patch(raw,f,i,j,tag,background):
 a=background.copy();q=f['roleRows'][j][tag];n=np.load(raw/f'{i}-{j}-{tag}.npz');ids=n['index'];colors=n['replace'];assert ids.dtype.str=='<u4'and ids.ndim==1 and np.all(np.diff(ids.astype('i8'))>0) and colors.shape==(len(ids),4) and colors.dtype==np.uint8;a.reshape(-1,4)[ids]=colors
 assert H(a.tobytes())==q['rgbaSHA256'] and np.array_equal(a[:,:,3],background[:,:,3]);return a
def replay(raw,cfg):
 rr=json.loads((raw/'receipt.json').read_bytes());assert len(rr['frames'])==2 and rr['travelM']>=150; admissible=all(rr['frames'][i]['roleRows'][j]['roofPixels']>0 for i in range(2) for j in range(2));assert rr['pass'] is admissible and (not rr['errors'] or (not admissible and rr['errors']==[''])), 'stored threshold or renderer failure'
 assert rr['beginEvent']=={'trusted':True,'id':'start'} and rr['dispatch']['mode']=='dispatch'
 out=[];art=[];flat=[]
 for i,(t,f)in enumerate(zip([14,18],rr['frames'])):
  assert f['route']=='hunter-river-trail'and f['ids']==[217,24] and t<=f['exactPose']['time']<=t+.14 and f['exactPose']['status']=='flying'
  assert f['seal']['match'] and f['seal']['P']==cfg['attributes']['position'] and f['seal']['top']==cfg['attributes']['topFlag'] and f['flatHeightSpreadY']==[0,0]
  assert f['seal']['index']is None and cfg['alternateIndexCount']==0 and f['indexCount']==0 and f['currentCoowners']['wholeOriginalUnindexed'] and f['currentCoowners']['registeredPeersInOriginalAttributeHash']=={k:cfg['knownMappedRoofPeers'][k] for k in ('neutral','home','farm')}
  old=raw/f'{i}-old.png';restore=raw/f'{i}-restore.png';assert old.read_bytes()==restore.read_bytes() and H(old.read_bytes())==f['originalAperture']
  O=np.array(Image.open(old).convert('RGBA'));assert H(O.tobytes())==f['originalRGBASHA']==f['restoreRGBASHA']
  roles=[];ms=[];F=[]
  for j,r in enumerate(cfg['rows']):
   A,B=(patch(raw,f,i,j,tag,O)for tag in ['A','B']);m=np.any(A!=B,axis=2);assert not np.any(np.any(A!=O,2)&~m) and not np.any(np.any(B!=O,2)&~m)
   yy,xx=np.where(m);fa=polys(f,r);F+=fa;outside=sum(not inside_pixel(x,y,fa) for x,y in zip(xx,yy))
   expected=f['roleRows'][j];assert len(xx)==expected['roofPixels'] and outside==0
   inset=f['roleRows'][j];assert all(inset[t]['calls']==f['calls']and inset[t]['tris']==f['triangles']for t in ['A','B'])
   roles.append({'qOrdinal':r['id'],'pixels':len(xx),'xRange':([int(xx.min()),int(xx.max())]if len(xx)else []),'yRange':([int(yy.min()),int(yy.max())]if len(yy)else []),'projectedBounds':[float(v)for v in np.r_[np.concatenate(fa).min(0),np.concatenate(fa).max(0)]],'potentialUnoccludedTriangleAreaPx2':round(float(sum(abs((np.array(p)[:,0]*np.roll(np.array(p)[:,1],-1)-np.array(p)[:,1]*np.roll(np.array(p)[:,0],-1)).sum())/2 for p in fa)),8),'signedClosedPixelBoxesOutsideExactOldRole':outside});ms.append(m)
  assert not np.any(ms[0]&ms[1]);out.append({'time':f['exactPose']['time'],'roles':roles,'exactPngAndRgbaRestore':True,'originalCamera':f['camera'],'draws':f['calls'],'triangles':f['triangles'],'coowners':f['currentCoowners'],'acceptedStockIndexEntries':f['indexCount']})
  art.append((O,ms));flat.append(f['exactPose'])
 return {'scope':'Two ordinary existing stock flight observations. Color-only role markers, no survey, geometry, placement or flight change. The crop shows original game art, not a completed reconstruction.','bothRowsVisibleInBothFrames':admissible,'rawReceiptSHA256':H((raw/'receipt.json').read_bytes()),'signedEmittedStockSHA256':H(json.dumps(cfg,sort_keys=True,separators=(',',':')).encode()),'travelM':rr['travelM'],'frames':out},art
def plate(r,art,out):
 W=940;fg=(235,240,246);mut=(165,181,195);bg=(18,25,35);col=[(249,192,73),(83,202,239)]
 def F(n):
  try:return ImageFont.truetype('DejaVuSans.ttf',n)
  except OSError:return ImageFont.load_default()
 def bbox(m,pad,w,h,W=1200,H=760):
  yy,xx=np.where(m);xx0=int(max(0,min(W-w,(xx.min()+xx.max()-w)//2)));yy0=int(max(0,min(H-h,(yy.min()+yy.max()-h)//2)));return(xx0,yy0,xx0+w,yy0+h)
 w,h=420,170;H=640;canvas=Image.new('RGB',(W,H),bg);d=ImageDraw.Draw(canvas)
 d.text((24,16),'HUNTER RIVER',fill=(84,204,219),font=F(15));d.text((24,43),'Can the two stock roofs actually be seen?',fill=fg,font=F(27));d.text((24,82),'Native-size crops of Standard play. Boxes show where old roofs project; colored pixels were actually visible.',fill=mut,font=F(15))
 for i,((a,ms),f)in enumerate(zip(art,r['frames'])):
  bounds=np.array([v['projectedBounds']for v in f['roles']]);x=max(0,min(1200-w,int(np.floor((bounds[:,0].min()+bounds[:,2].max()-w)/2))));y=max(0,min(760-h,int(np.floor((bounds[:,1].min()+bounds[:,3].max()-h)/2))));x1=x+w;y1=y+h
  assert all(np.all(np.where(m)[0]>=y) and np.all(np.where(m)[0]<y1) and np.all(np.where(m)[1]>=x) and np.all(np.where(m)[1]<x1) for m in ms)
  top=119+i*246;d.text((24,top),f"{f['time']:.2f} s  /  original stock frame",fill=fg,font=F(17));d.text((484,top),'Same pixels  /  registered roofs',fill=fg,font=F(17))
  ac=a[y:y1,x:x1,:3];tag=ac.copy()
  for cc,m in zip(col,ms):tag[m[y:y1,x:x1]]=cc
  canvas.paste(Image.fromarray(ac),(24,top+29));canvas.paste(Image.fromarray(tag),(484,top+29))
  for ri,role in enumerate(f['roles']):
   l,t,rgt,b=role['projectedBounds'];d.rectangle([484+int(l)-x-2,top+29+int(t)-y-2,484+int(np.ceil(rgt))-x+2,top+29+int(np.ceil(b))-y+2],outline=tuple(int(v*.78)for v in col[ri]),width=1)
  d.text((24,top+208),f"Native crop {w} × {h} at ({x}, {y})",fill=mut,font=F(13));base=484
  for j,role in enumerate(f['roles']):
   d.rectangle([base,top+211,base+10,top+221],fill=col[j]);d.text((base+15,top+207),f"#{role['qOrdinal']}: {role['pixels']:,} pixels",fill=fg,font=F(14));base+=177
 d.text((24,612),f"Aircraft travel {r['travelM']:.1f} m  ·  1200 × 760 MSAA  ·  Original sky, lighting, walls and terrain retained.",fill=mut,font=F(13));canvas.save(out,format='WEBP',lossless=True,method=6)
if __name__=='__main__':
 raw,orig=map(Path,sys.argv[1:3]);cfg=json.loads(orig.read_bytes());result,art=replay(raw,cfg)
 if len(sys.argv)>3:plate(result,art,Path(sys.argv[3]))
 print(json.dumps(result,indent=2))
