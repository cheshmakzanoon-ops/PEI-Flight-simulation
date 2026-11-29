from pathlib import Path
import sys,json,gzip,hashlib
import numpy as np
from pyproj import Transformer
from scipy.ndimage import map_coordinates
from ranges import Stream,CopcReader,Bounds
d,r=map(Path,sys.argv[1:3]);H=r/'data/east-point-roof-study';p=json.loads((H/'two-roof-hypotheses.json').read_text());meta=json.loads((H/'roof-scout.json').read_text());DTM=np.frombuffer(gzip.decompress((H/'dtm.f32le.gz').read_bytes()),dtype='<f4').reshape(227,250);mx=76762.59317717304;mz=111161.08375388647
assert hashlib.sha256((H/'two-roof-hypotheses.json').read_bytes()).hexdigest()=='8027e2a28bdaf0c4c4ff5a043f4e43971e956f8f7e68bba5f1cbbef1c6d15a86'
assert hashlib.sha256(DTM.astype('<f4').tobytes()).hexdigest()==meta['sourcePins']['dtm']['localExactF32SHA256']
P=lambda a:Transformer.from_crs(4326,a,always_xy=True);s2=Transformer.from_crs(2961,3979,always_xy=True);l2=Transformer.from_crs(2961,4326,always_xy=True)
def buffered_inside(points,poly,dist):
 x,y=points[:,0],points[:,1];inside=np.zeros(len(x),bool);d2=np.ones(len(x))*np.inf
 for a,b in zip(poly,np.roll(poly,-1,axis=0)):
  ux,uy=b-a;rx,ry=x-a[0],y-a[1];inside^=((a[1]>y)!=(b[1]>y))&(x<(a[0]+ux*(y-a[1])/(uy if uy else 1e-200)))
  proj=np.clip((rx*ux+ry*uy)/(ux*ux+uy*uy),0,1);d2=np.minimum(d2,(rx-proj*ux)**2+(ry-proj*uy)**2)
 return inside&(d2>=dist**2)
base='https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/'
pins={};data={};opened={}
for b in p:
 row=b['sourceOrdinal'];r0=np.array(b['sourceOuterRingWGS84']);T=np.stack(P(2961).transform(*r0.T),axis=1);x0,y0=T.min(0);x1,y1=T.max(0)
 coords=P(2954).transform(*r0.T);xs=np.asarray(coords[0])//1000*1000;ys=np.asarray(coords[1])//1000*1000;names=sorted(set('pei_2020_%d_%d'%(x,y)for x,y in zip(xs,ys)))
 allp=[]
 for name in names:
  assert name=='pei_2020_478000_711000'
  if name not in opened:opened[name]=Stream(base+name+'.copc.laz')
  st=opened[name];assert st.tag=='"bba8c60a560ce78fe868e31f5a90115c-6"' and st.n==45430023
  st.seek(0)
  with CopcReader(st,close_fd=False)as rr:
   wkt=next(x.string for x in rr.header.vlrs if x.record_id==2112);assert '2961'in wkt
   v=rr.query(Bounds(np.array([x0-3,y0-3]),np.array([x1+3,y1+3])))
   q=np.c_[np.asarray(v.x),np.asarray(v.y),np.asarray(v.z),np.asarray(v.classification),np.asarray(v.return_number),np.asarray(v.number_of_returns),np.asarray(v.withheld)]
   allp.append(q)
  pins[name]={'url':st.u,'etag':st.tag,'bytes':st.n,'localRanges':st.logs}
 q=np.concatenate(allp);inside=buffered_inside(q[:,:2],T,1.5);metric=np.stack(s2.transform(*q[:,:2].T));ground=map_coordinates(DTM,[(366291-metric[1])-.5,(metric[0]-2450629)-.5],order=1,mode='constant',cval=-32768.)
 valid=inside&(q[:,4]==1)&(q[:,6]==0)&(q[:,2]-ground>1.)&(q[:,2]-ground<100)&np.isin(q[:,3],[0,1,3,4,5,6]);a=q[valid];l,la=l2.transform(*a[:,:2].T);g=b['projectionLocal'];al,at=g['anchorLonLat'];xref,yref=g['ridgeOriginLocalXZ'];ac=np.array(g['unitAcrossXZ']);s=(l-al)*mx*ac[0]+(at-la)*mz*ac[1]-np.dot([xref,yref],ac);roof=g['peakMOrtho']-g['slopePerLocalMetre']*abs(s)
 # Old absolute horizontal cap supplied from signed real production triangle below, prior to raw query; true reference not a training-median comparator.
 flat=json.loads((Path(__file__).resolve().parent/'flat.json').read_text())[str(row)]
 cells={};cr=metric[:,valid].T
 for i,(e,n)in enumerate(cr):cells.setdefault((int(e//1),int(n//1)),[]).append(i)
 u=np.array([[np.median(s[ii]),np.median(a[ii,2]-roof[ii]),np.median(a[ii,2]-flat)]for ii in cells.values()]);assert len(u)>0
 stats=lambda ar:np.round(np.quantile(abs(ar),[0,.5,.9,.95,1]),4).tolist();res={'interiorRaw':int(inside.sum()),'selectedFirst':len(a),'allInteriorClassCounts':{str(int(k)):int((q[inside,3]==k).sum()) for k in np.unique(q[inside,3])},'firstAllClassCounts':{str(int(k)):int((a[:,3]==k).sum())for k in np.unique(a[:,3])},'cells':len(u),'sides':[int((u[:,0]<0).sum()),int((u[:,0]>=0).sum())],'cellMedianErrors':[stats(u[:,1]),stats(u[:,2])],'rawErrors':[stats(a[:,2]-roof),stats(a[:,2]-flat)],'inheritedFlat':flat}
 raw,old=[np.quantile(abs(u[:,i]),[.5,.9]) for i in [1,2]];res['pass']=bool(len(u)>=18 and min(res['sides'])>=5 and raw[0]<.30 and raw[1]<.65 and raw[0]<old[0]*.70);print(row,res,flush=True);data[str(row)]=res
(d/'raw-source.json').write_text(json.dumps({'scope':'Source-family corroboration, 2020 PEI first returns against frozen roofs, no new fit', 'results':data,'pins':pins},indent=1)+'\n')
