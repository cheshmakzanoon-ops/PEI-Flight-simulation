"""Small registered historic crop with raw LAS confidence flags."""
from pathlib import Path
from hashlib import sha256
import argparse,json
import numpy as np
from laspy import CopcReader
from laspy.copc import Bounds
PIN='410dece7c30209d5fd5931e0e8b0c988066b9812ec323ef0227fce242716197c'
NAMES=['x','y','z','classification','return_number','number_of_returns','point_source_id','synthetic','withheld','overlap']
LOW=[421254.0,5200965.0];HIGH=[421306.,5201021.]
def main():
 p=argparse.ArgumentParser();p.add_argument('raw',type=Path);a=p.parse_args()
 with a.raw.open('rb')as f:assert __import__('hashlib').file_digest(f,'sha256').hexdigest()==PIN
 with CopcReader.open(a.raw)as r:
  assert 'EPSG","2961' in ' '.join(str(getattr(x,'string',''))for x in r.header.vlrs)
  q=r.query(Bounds(np.array(LOW),np.array(HIGH)))
  x=np.column_stack([np.asarray(getattr(q,k))for k in NAMES])
 assert np.isfinite(x).all()and len(x)>1000
 key=Path('SMALL-FLAGGED.npz')
 with key.open('xb')as f:np.savez_compressed(f,points=x)
 cleaned=x[~np.any(x[:,7:]!=0,axis=1)]
 def classification(a):
  k,n=np.unique(a[:,3].astype(int),return_counts=True)
  return {str(int(i)):int(j)for i,j in zip(k,n,strict=True)}
 print(json.dumps(dict(scope='Source locked 2020 EPSG2961 local point sample; present vegetation not directly established.',
  source=PIN,sourceProduct='NRCan CanElevation high-resolution airborne COPC project PEI 2020',
  bounds=[LOW,HIGH],fieldNames=NAMES,compactSHA=sha256(key.read_bytes()).hexdigest(),rawCount=len(x),qualifiedCount=len(cleaned),
  rawClass=classification(x),qualifiedClass=classification(cleaned),flagsRemoved={k:int(x[:,i].sum())for i,k in enumerate(NAMES)if i>=7},
  pointSourcesQualified=sorted(set(map(int,cleaned[:,6])))),indent=2))
if __name__=='__main__':main()
