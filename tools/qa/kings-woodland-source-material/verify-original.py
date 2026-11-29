"""Independently scoped *source* regeneration and original mesh/typed arithmetic, not a candidate image."""
from pathlib import Path
import math,json,struct,subprocess,sys,hashlib,tempfile,os,importlib.util
import numpy as np
from PIL import Image,features
D=Path(__file__).resolve().parent;root=Path(sys.argv[1]).resolve()
J=lambda p:json.loads(Path(p).read_bytes());H=lambda b:hashlib.sha256(b).hexdigest()
q=J(D/'ORIGINAL-STOCK-INPUTS.json');assert H((D/'SOURCE-PRELOCK.sha256').read_bytes())=='628ab501ea4540b2a5c8c602117bd0db9dac889fce0df702a5c41133b4c2bede'
for row in (D/'SOURCE-PRELOCK.sha256').read_text().splitlines():
 h,p=row.split(None,1);assert H((D/p).read_bytes())==h
for p,h in q['originalSource'].items():assert H((root/p).read_bytes())==h
stock=root/'public/art/canopy.webp';old=np.asarray(Image.open(stock).convert('RGBA'));pg=root/'tools/art/build_canopy.py';assert old.shape==(512,1024,4)
with tempfile.TemporaryDirectory(dir=D)as out:
 subprocess.run([sys.executable,str(pg)],check=True,cwd=out,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'});gg=Path(out)/'public/art/canopy.webp';new=np.asarray(Image.open(gg).convert('RGBA'));blob=H(gg.read_bytes())
spec=importlib.util.spec_from_file_location('local_published_woodland',pg);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
fs=[]
for i,(seed,needle) in enumerate(q['originalDeterministicFamilies']):
 w,f=mod.tree(seed,needle);wp=np.array([(*a,*b,radius)for a,b,radius in w],dtype='<f8');fp=np.array([(*p,r) for p,r,color in f],dtype='<f8');cl=np.array([color for p,r,color in f],np.uint8)
 w32=wp.astype('<f4');f32=fp.astype('<f4');rows=[]
 for j in(0,1):
  box=(slice(j*256,(j+1)*256),slice(i*256,(i+1)*256));x=old[box];y=new[box];dif=np.abs(x.astype('i2')-y.astype('i2'));rows.append(dict(bake='side'if j==0 else'top',elevationDeg=7 if j==0 else 82,sourcePixels=x.shape[:2],oldRGBA=H(x.tobytes()),reconstructedRGBA=H(y.tobytes()),differentRGBA=int((dif>0).any(2).sum()),differentAlpha=int((dif[:,:,3]>0).sum()),maxCodes=dif.reshape(-1,4).max(0).tolist()))
 fs.append(dict(family=i,seed=seed,needles=needle,woodSegments=len(w),leafCentres=len(f),woodFlatF32=H(w32.tobytes()),leafXYZRadiusF32=H(f32.tobytes()),leafSRGB8=H(cl.tobytes()),maxWoodLocalF32Error=float(abs(wp-w32).max()),maxLeafLocalF32Error=float(abs(fp-f32).max()),woodEndsBounds=[wp[:,:6].reshape(-1,3).min(0).tolist(),wp[:,:6].reshape(-1,3).max(0).tolist()],leafCenterBounds=[fp[:,:3].min(0).tolist(),fp[:,:3].max(0).tolist()],minmaxWidth=[wp[:,6].min(),wp[:,6].max()],minmaxLeafRadius=[fp[:,3].min(),fp[:,3].max()],canonical=rows))
records=[]
for pair in q['roots']:
 nWood=0;nLeaves=0;ar=[]
 for a in pair:
  x,y,z,h,w,fam,t=struct.unpack('<7f',struct.pack('<7I',*a['words']));ff=fs[int(fam)];nWood+=ff['woodSegments'];nLeaves+=ff['leafCentres']
  key=((math.floor(x*5)*0x45d9f3b)^(math.floor(z*5)*0x119de1f3))&0xffffffff;turn=key*(2*math.pi/(2**32));spin=np.array([math.cos(turn),math.sin(turn)],dtype='<f4');ar.append(dict(id=a['id'],family=int(fam),oldTurnUInt32=key,spinWords=list(struct.unpack('<2I',spin.tobytes())),H=h,W=w))
 records.append(dict(members=ar,privateLeafPointPrimitives=nLeaves,originalWoodSegments=nWood,hexCappedTrianglesIfBuilt=20*nWood,maximumFamilies=len(set(a['family']for a in ar)),rootImageTiles=len(ar)))
out={'purpose':'One content-addressed canonical OLD atlas replay only. Source local binding and primitive budget; no camera-dependent new color, native branch, or optical result.', 'sourcePrelock':H((D/'SOURCE-PRELOCK.sha256').read_bytes()),'canonicalGenerator':q['originalSource']['tools/art/build_canopy.py'],'wireOriginal':H(stock.read_bytes()),'wireReconstructed':blob,'decodedOriginalRGBA':H(old.tobytes()),'decodedReconstructedRGBA':H(new.tobytes()),'pillow':Image.__version__,'libWebP':features.version('webp'),'exactAllRGBA':bool(np.array_equal(new,old)),'families':fs,'registeredApertures':records,'notes':['Top-origin PNG source first 256 rows are the 7 degree side map; normal TextureLoader/flipY=true maps stock upper GL v half to those rows. No actual runtime change; pixel/upload contract remains externally verified original.', '20 triangles is the proposed constant-width closed hex cylinder bound per authored centerline (12 sides + 4 cap triangles per end), not a measured botanical surface or any existing new draw. Leaf record is one GL point, not two triangles and not a 3D leaf survey.']}
(D/'CANONICAL-SOURCE-RESULT.json').write_text(json.dumps(out,indent=2,allow_nan=False)+'\n')
print('old/new wire',out['wireOriginal'],blob,'allRGBA',out['exactAllRGBA']);print([(z['family'],z['woodSegments'],z['leafCentres'],[(p['differentRGBA'],p['differentAlpha'],p['maxCodes'])for p in z['canonical']])for z in fs]);print([(z['originalWoodSegments'],z['privateLeafPointPrimitives'],z['hexCappedTrianglesIfBuilt'])for z in records])
