import re,sys,json,hashlib,collections
from osgeo import ogr,gdal
from pathlib import Path
D=Path('.');src=D/'source.osm.pbf';assert hashlib.sha256(src.read_bytes()).hexdigest()=='a194019961a640669474f9679a23a8fb9a7522d3ff08f0852e61c4d20d6d4bd7'
ds=ogr.Open(str(src));points=ds.GetLayerByName('points');points.SetAttributeFilter("highway='crossing'");m=collections.Counter();c=collections.Counter();out=[]
def tags(row):return {k:v for k,v in re.findall(r'"([^"]+)"=>"([^"]*)"',row.GetField('other_tags')or '')}
for r in points:
 t=tags(r);m[t.get('crossing:markings','(none)')]+=1;c[t.get('crossing','(none)')]+=1;g=r.GetGeometryRef()
 out.append({'id':r.GetField('osm_id'),'lon':g.GetX(),'lat':g.GetY(),'marking':t.get('crossing:markings'),'crossing':t.get('crossing'),'ref':t.get('crossing_ref'),'surface':t.get('surface'),'kerb':t.get('kerb'),'signal':t.get('crossing:signals'),'other':{k:t[k] for k in ('layer','level','indoor','covered','bridge','tunnel','crossing:island','raised','access','foot','surface','traffic_calming','construction','disused','colour','color','markings:colour','crossing:markings:colour','crossing:markings:color','surface:colour','surface:color','artwork_type','artwork_subject','crossing:markings:width','crossing:markings:material','cycleway:crossing:markings','footway:crossing:markings') if k in t}})
print('points',len(out),'styles',dict(m.most_common()),'other',dict(c.most_common()))
(D/'locations.json').write_text(json.dumps(out,separators=(',',':')))
ds=None;ds=ogr.Open(str(src));lines=ds.GetLayerByName('lines');lines.SetAttributeFilter("highway='footway'");ways=[];styles=collections.Counter()
for r in lines:
 t=tags(r)
 if t.get('footway')!='crossing':continue
 g=r.GetGeometryRef();pts=[[x,y]for x,y,*_ in g.GetPoints()];row={'id':r.GetField('osm_id'),'line':pts,'marking':t.get('crossing:markings'),'crossing':t.get('crossing'),'ref':t.get('crossing_ref'),'width':t.get('width'),'surface':t.get('surface'),'other':{k:t[k] for k in ('layer','level','indoor','covered','bridge','tunnel','crossing:island','raised','access','foot','surface','traffic_calming','construction','disused','colour','color','markings:colour','crossing:markings:colour','crossing:markings:color','surface:colour','surface:color','artwork_type','artwork_subject','crossing:markings:width','crossing:markings:material','cycleway:crossing:markings','footway:crossing:markings') if k in t}};ways.append(row);styles[row['marking']]+=1
print('ways',len(ways),'styles',dict(styles.most_common()));(D/'lines.json').write_text(json.dumps(ways,separators=(',',':')))
