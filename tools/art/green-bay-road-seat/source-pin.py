"""Replay the official historical PEI NRN page; no browser or asset manipulation."""
from osgeo import ogr,osr
from hashlib import sha256
from pathlib import Path
import struct,gzip,sys,json
source,checkout,out=map(Path,sys.argv[1:])
raw=gzip.decompress((checkout/'public/world/roads.bin.gz').read_bytes()); m=json.loads((checkout/'public/world/roads.json').read_bytes())
H=lambda b:sha256(b).hexdigest()
assert H(raw)==m['sha256']
ds=ogr.Open(str(source));layer=ds.GetLayerByName(m['layer'])
src=layer.GetSpatialRef();src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
dst=osr.SpatialReference();dst.ImportFromEPSG(4326);dst.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tr=osr.CoordinateTransformation(src,dst)
C={'Expressway / Highway':4,'Arterial':3,'Collector':2,'Ramp':2,'Local / Street':1,'Local / Strata':1,'Local / Unknown':1}
i=0; at=10; rec=None
for f in layer:
 g=f.GetGeometryRef().Clone(); assert g.Transform(tr)==0
 q=[]
 for x,y,*_ in g.Simplify(.000022).GetPoints():
  v=(round((x+65)*100000),round((y-45)*100000))
  if not q or q[-1]!=v:q.append(v)
 if len(q)<2:continue
 flags=C.get(f['ROADCLASS'],0)|(8 if f['PAVSTATUS']=='Paved' else 0)|(16 if f['STRUCTTYPE']=='Bridge' else 0)
 want=struct.pack('>HB',len(q),flags)+b''.join(struct.pack('>II',*xy) for xy in q)
 assert raw[at:at+len(want)]==want,i
 if i==10046:
  fields={f.GetDefnRef().GetFieldDefn(k).GetName():f.GetField(k) for k in range(f.GetFieldCount())}
  rec={'ordinal':i,'fid':f.GetFID(),'sourceProperties':{k:fields[k] for k in fields if k in ['NID','ROADCLASS','PAVSTATUS','PAVSURF','STRUCTTYPE','RTNUMBER1','L_STNAME','R_STNAME','L_PLACENAM','R_PLACENAM','R_NAME_C','L_NAME_C']},'packedOffset':at,'packedBytes':len(want),'packedSHA256':H(want),'flags':flags,'quantizedLonLat':q}
 at+=len(want);i+=1
assert rec and flags is not None and i==m['segments'] and at==len(raw)
receipt={'verifiedWholeRawSHA256':H(raw),'sourceZipSHA256':m['sourceZipSha256'],'rawRowsReplayed':i,'sourceLayer':m['layer'],'sourceGeometrySHA256':H(source.read_bytes()),'owner':rec,'scope':'Original historical NRN road keys and source class only; not optical, as-built condition, width, ramps, surface or grade authority.'}
out.write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
