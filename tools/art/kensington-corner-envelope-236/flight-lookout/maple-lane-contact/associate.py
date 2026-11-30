"""Exact old source viewpoints and registered historical street. No raster produced."""
from pathlib import Path
from hashlib import sha256
import sys,json,numpy as np,gzip,struct
from osgeo import ogr,osr
from PIL import Image
ogr.UseExceptions()
I,A,R,N,C,W=map(Path,sys.argv[1:7])
H=lambda b:sha256(b).hexdigest()
def issue(p,h):
 b=p.read_bytes();assert H(b)==h,(p,H(b));return b
def load(p,h):return json.loads(issue(p,h))
q=load(R/'receipt.json','f7899d24ce55d16e45128022002d40e502b3d4b9603c1d1f4cc76375411909ec')
assert q['complete'] and q['side']=='port';t=q['samePhysicalFrame']
f=I/'SIGNED-OWNERS.json'
signed=load(f,'c3e472874e6b51bcc8a0359e2fe741fe336b6b8f50dc86de316636521e1ab874')['owners']
old=load(A/'receipt.json','495ca5363c45701ce672e5ceff5892652add8b8bed8021a1ada46938004b5436')['nativeCuts']['235']
rawimg=issue(R/'Lookout.png',q['previewSHA256'])
img=Image.open(R/'Lookout.png').convert('RGB');assert img.size==(1200,760)
rp=np.frombuffer(issue(I/'inputs/road-position.bin',signed['road']['lanes']['position']['sha256']),'<f4').reshape(-1,3)
rs=np.frombuffer(issue(I/'inputs/road-roadSurface.bin',signed['road']['lanes']['roadSurface']['sha256']),'i1').reshape(-1,2)
rx=rp.astype('d')+signed['road']['matrix'][12:15]
gx=np.frombuffer(issue(I/'inputs/ground-position.bin',signed['ground']['lanes']['position']['sha256']),'<f4').reshape(-1,3).astype('d')+signed['ground']['matrix'][12:15]
ge=np.frombuffer(issue(I/'inputs/ground-index.bin',signed['ground']['lanes']['index']['sha256']),'<u2').reshape(-1,3)
assert np.all(rs[512*3:526*3,1]==64)
B=C/'public/world'
meta=json.loads(issue(B/'roads.json',q['served']['world/roads.json']));raw=gzip.decompress(issue(B/'roads.bin.gz',q['served']['world/roads.bin.gz']))
assert H(raw)==meta['sha256']=='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1'
assert H(N.read_bytes())==meta['sourceZipSha256']=='c39fe4d569cc70090f14706b76a6626db03f1784e77988fe88225442e926f2bd'
nr=ogr.Open('/vsizip/'+str(N)+'/NRN_RRN_PE_GPKG/NRN_PE_22_1_GPKG_en.gpkg')
layer=nr.GetLayerByName(meta['layer'])
s=layer.GetSpatialRef();s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
d=osr.SpatialReference();d.ImportFromEPSG(4326);d.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tr=osr.CoordinateTransformation(s,d)
classes={'Expressway / Highway':4,'Arterial':3,'Collector':2,'Ramp':2,'Local / Street':1,'Local / Strata':1,'Local / Unknown':1}
intake=None
index=0;offset=10
for ft in layer:
 g=ft.GetGeometryRef().Clone();assert g.Transform(tr)==0
 pts=[]
 for x,z,*_ in g.Simplify(.000022).GetPoints():
  p=round((x+65)*100000),round((z-45)*100000)
  if not pts or pts[-1]!=p:pts.append(p)
 if len(pts)<2:continue
 flags=classes.get(ft['ROADCLASS'],0)|(8 if ft['PAVSTATUS']=='Paved' else 0)|(16 if ft['STRUCTTYPE']=='Bridge' else 0)
 buf=struct.pack('>HB',len(pts),flags)+b''.join(struct.pack('>II',*p)for p in pts)
 assert raw[offset:offset+len(buf)]==buf,index
 if index==3754:
  fields=ft.items()
  intake={k:fields[k]for k in ('NID','L_STNAME_C','R_STNAME_C','L_PLACENAM','R_PLACENAM','PAVSTATUS','PAVSURF','ROADCLASS','STRUCTTYPE','REVDATE')}
  assert ft.GetFID()==3755 and intake['L_STNAME_C']==intake['R_STNAME_C']=='Maple Ln' and flags==9
  intake.update(fid=ft.GetFID(),ordinal=index,quantized=pts,packedOffset=offset,packedBytes=len(buf),packedSHA256=H(buf),flags=flags)
 offset+=len(buf);index+=1
assert index==19465 and offset==len(raw) and intake is not None

def read_asset(r,key):
 b=next(x for x in old['assets'] if x['file']==r[key])
 dat=(A/b['output']).read_bytes()
 if b.get('archiveEncoding')=='gzip':
  assert H(dat)==b['archiveSHA256']; dat=gzip.decompress(dat)
 assert H(dat)==b['sha256'];return dat
occluders=[]
for o in old['cpuCoowners']:
 name=o['owner']
 if not name.startswith(('road:','aeb:','ground:10-12')):continue
 dat=read_asset(o,'p')
 P=np.frombuffer(dat,'<f4').reshape(-1,3).astype('d')+o['M'][12:15]
 E=np.frombuffer(read_asset(o,'e'),'<u2' if o['E']['type']=='Uint16Array' else '<u4').reshape(-1,3) if o['e'] else None
 if name=='road:-7,1':assert np.array_equal(P,rx)
 if name=='ground:10-12':assert np.array_equal(P,gx) and np.array_equal(E,ge)
 occluders.append((name,P[E] if E is not None else P.reshape(-1,3,3)))
c=np.array(t['eye']);P=np.array(t['projection']).reshape(4,4).T;V=np.array(t['inverse']).reshape(4,4).T
Ivp=np.linalg.inv(P@V)
def ray(x,y):
 Q=Ivp@[x/600-1,1-y/380,1,1];r=Q[:3]/Q[3]-c;r/=np.linalg.norm(r)
 found=[]
 for name,S in occluders:
  X=S[:,1]-S[:,0];Y=S[:,2]-S[:,0]
  H=np.cross(r,Y);D=np.sum(X*H,axis=1);possible=np.abs(D)>1.e-8;d=np.where(possible,D,1.)
  F=c-S[:,0];U=np.sum(F*H,axis=1)/d;Q=np.cross(F,X);v=Q@r/d;R=np.sum(Y*Q,axis=1)/d
  for i in np.flatnonzero(possible&(R>0)&(U>=0)&(v>=0)&(U+v<=1)):
   found.append((float(R[i]),name,int(i),(R[i]*r+c).tolist()))
 return sorted(found)
chosen=[(180,240),(200,279),(211,313),(230,370),(246,430),(273,502),(306,592),(344,700),(391,755)]
other=[(190,222),(235,442),(90,124),(252,109)]
samples=[]
for p in [*chosen,*other]:
 # Pixel-center convention; coordinates fixed from the real old image, not
 # fitted against candidate images or inferred from colour alone.
 found=ray(p[0]+.5,p[1]+.5)[:4]
 h=found[0]
 if p in chosen:
  assert h[1]=='road:-7,1' and 514<=h[2]<526
  assert any(f[1]=='ground:10-12' for f in found[1:])
 elif p in [(190,222),(235,442)]:assert h[1]=='ground:10-12'
 else:assert h[1]=='road:-7,1' and h[2] in [594,598,595,599]
 samples.append(dict(px=p,rgb=img.getpixel(p),geometry=found))
# Whole XZ correspondence to NRN raw original vector encoding, not a
# tolerance repair: both physical rails ultimately preserve native P words.
world=load(W/'ROWS.json','3f7caeb166ef84fbc8ab6006c852b00af7db6250f4a9d571e3f5190cdb29b083')
assert world['sourceRoadSha']==meta['sha256']
src=next(x for x in world['roads']if x['ordinal']==3754)
assert src['flags']==9 and len(src['points'])==3
corr=[]
for i in [0,1]:
 a,b=np.array(src['points'][i:i+2]);ab=b-a;n=int(np.ceil(np.linalg.norm(ab)/28))
 side=ab[[1,0]]*[1,-1]/np.linalg.norm(ab)*2.8;start=(256+5*i)*6
 for j in range(n):
  C=a+ab*(j/n);D=a+ab*((j+1)/n);x=np.array([C+side,C-side,D+side,D+side,C-side,D-side])
  raw0=np.float32(x-np.array([-32500,7500]))
  real=rp[start+j*6:start+j*6+6][:,[0,2]]
  assert np.array_equal(raw0,real),(i,j,float(abs(raw0-real).max()))
  corr.append(dict(chord=i,number=j,firstVertex=start+j*6,triangles=[int((start+j*6)/3),int((start+j*6)/3)+1],nominalWidthM=5.6))
out=dict(scope='Archived port ray evidence and exact original stock physical source; no current property or active graphics claim',
 port=H((R/'receipt.json').read_bytes()),image=H(rawimg),d=t['d'],time=t['time'],project=t['projection'],view=t['inverse'],eye=t['eye'],
 signedReceiver={k:v['lanes']for k,v in signed.items()},roadGeometry='road:-7,1',n112='ground:10-12',officialNRN={
 'sourceZip':meta['sourceZipSha256'],'geometryRaw':meta['sha256'],'replayedRows':index,'sourceLayer':meta['layer'],'maple':intake,
 'license':meta['licence']},cot=src['points'],realSegments=corr,oldTriangleRoles=sorted(set(x['geometry'][0][2]for x in samples[:len(chosen)])),
 samples=samples,native=False)
print(json.dumps(out,indent=2))
