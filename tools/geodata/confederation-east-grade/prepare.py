"""Rebuild cropped 2020 roadway reference cells. No runtime fetch or API key."""
import argparse,json,hashlib,subprocess,sys,shutil,urllib.request
from pathlib import Path
P=argparse.ArgumentParser();P.add_argument('out',type=Path);P.add_argument('--source-dir',type=Path);P.add_argument('--fetch',action='store_true');A=P.parse_args();this=Path(__file__).resolve().parent;out=A.out.resolve();out.mkdir(exist_ok=True,parents=True)
def sha(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
rows=json.loads((this/'sources.json').read_text())
for row in rows:
 name=row['key']+'.copc.laz';dest=out/name
 if not dest.exists():
  source=A.source_dir/name if A.source_dir else None
  if source and source.exists():dest.symlink_to(source.resolve())
  elif A.fetch:
   req=urllib.request.Request(row['url'],headers={'If-Match':'"'+row['tag']+'"'});tmp=out/(name+'.part')
   with urllib.request.urlopen(req,timeout=90)as res,tmp.open('wb')as f:
    assert res.headers['ETag'].strip('"')==row['tag'];shutil.copyfileobj(res,f)
   assert tmp.stat().st_size==row['size'] and sha(tmp)==row['sha256'];tmp.replace(dest)
  else:raise SystemExit('Missing '+name+': supply --source-dir INPUTS or --fetch.')
 assert dest.stat().st_size==row['size'] and sha(dest)==row['sha256']
subprocess.run(['node',str(this/'export-controls.mjs'),str(out)],check=True)
from pyproj import Transformer
import numpy as np
p=np.array(json.loads((out/'profile-control.json').read_text())['points']);get=lambda code:np.array(Transformer.from_crs(4326,code,always_xy=True).transform(p[:,1],p[:,2])).T.tolist()
(out/'native-control.json').write_text(json.dumps({'d':p[:,0].tolist(),'native':get(2961),'stockY':p[:,3].tolist(),'sourceGrid2954':get(2954)}));shutil.copy2(this/'sources.json',out/'input-seal.json')
subprocess.run([sys.executable,str(this/'bake.py'),str(out)],check=True)
