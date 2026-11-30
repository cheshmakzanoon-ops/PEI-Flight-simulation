"""Decode only the three planned 32x32 same-epoch bare-earth windows; no DSM."""
from pathlib import Path
import importlib.util,argparse,json,time
from ranges import Archive,get,sha,J
PLAN='0f0053582f6d3917a0c6f75c556afa658e33692c3785487550808c4cb11d3679'
Q=J('PRELOCK.json',PLAN);B=Q['bounded'];S=Q['dtm']
def main():
 p=argparse.ArgumentParser()
 p.add_argument('repo',type=Path)
 p.add_argument('--acquire-registered-bounded',action='store_true')
 a=p.parse_args();code=a.repo/'tools/art/province-ground-relief/read-paired.py'
 get(code,Q['inputs']['datedReader'])
 s=importlib.util.spec_from_file_location('official',code);n=importlib.util.module_from_spec(s);s.loader.exec_module(n)
 assert S['url']==n.ORIGIN+'-dtm.tif' and tuple(S['native3979Grid'])==n.GRID
 assert (S['sourceObjectBytes'],S['etag'],S['headSHA256'])==n.SRC['dtm']
 h=get('dtm.bin',S['headSHA256']);get('dtm.hdr',S['headerReceiptSHA256'])
 t=Archive(Path('dtm-chunks'),S,h,PLAN,B['maxDtmBytesInclHeader'],B['maxDtmRequestsInclHeader'],a.acquire_registered_bounded)
 class Input(n.Read):
  def range(self,at,length,phase):return t.range(at,length)
 w=Input('dtm',[0],[0],time.monotonic()+240.,Path('.'),Path('.'))
 out=[];used=[]
 for r in Q['roles']:
  ij=r['datedDtmCrop'];assert ij[2:]==[32,32]
  y,f=n.decode(w,ij);used+=f
  x=y.tobytes();name=f'{r["i"]}-dtm-f32le.bin'
  if a.acquire_registered_bounded:Path(name).write_bytes(x)
  else:assert get(name)==x
  out.append({'i':r['i'],'cropXYWH':ij,'literalNativeBlockIndices':f,'name':name,'sha256':sha(x),'bytes':len(x)})
 assert len(set(used))<=2
 done=t.done()
 print(json.dumps({'prelockSHA256':PLAN,'source':S,'actualBareEarthNoSurface':True,'sourceRangesSHA256':sha(get('dtm-chunks/RANGES.json')),
  'combinedWireBytes':done['uniquePayloadBytesIncludingPinnedHeader'],'rows':out},indent=2))
if __name__=='__main__':main()
