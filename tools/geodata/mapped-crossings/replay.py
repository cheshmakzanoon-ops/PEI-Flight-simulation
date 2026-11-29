#!/usr/bin/env python3
"""Rebuild this 22-row set and its exact real Three.js panel registration in a private scratch folder."""
import argparse,hashlib,json,shutil,subprocess,sys
from pathlib import Path
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('pbf',type=Path);ap.add_argument('work',type=Path);ap.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[3]);a=ap.parse_args()
 d=a.work.resolve();d.mkdir(parents=True,exist_ok=True)
 if any(d.iterdir()):raise SystemExit('Use a new empty scratch directory.')
 root=a.repo.resolve();tools=Path(__file__).resolve().parent;db=root/'data/odbl/mapped-crossings';qa=root/'tools/qa/mapped-crossings'
 source=a.pbf.resolve(strict=True)
 with source.open('rb')as fp:
  if hashlib.file_digest(fp,'sha256').hexdigest()!='a194019961a640669474f9679a23a8fb9a7522d3ff08f0852e61c4d20d6d4bd7':raise SystemExit('Wrong dated OSM extract.')
 (d/'source.osm.pbf').symlink_to(source);shutil.copy2(tools/'LOCK.md',d/'LOCK.md');shutil.copy2(tools/'colour-guard.md',d/'colour-guard.md')
 for name,args in [('census.py',[]),('refs.py',[]),('select.py',[str(root)]),('cohort.py',[])]:
  subprocess.run([sys.executable,str(tools/name),*args],cwd=d,check=True)
 pre=json.loads((d/'selected.json').read_text());assert len(pre)==25
 history=json.loads((db/'history.json').read_text());exclude=[int(k)for k in history['held']];assert set(exclude)=={1035142090,1324923054,1535934646}
 meta=subprocess.check_output([sys.executable,str(tools/'edits.py'),str(source),str(d/'selected.json'),'--excluded',*map(str,exclude)])
 assert json.loads(meta)==json.loads((db/'edit-metadata.json').read_text())
 rows=[v for v in pre if v['way']not in exclude];assert len(rows)==22
 archived=json.loads((db/'selected.json').read_text())
 # Geography and policy rows must agree; tolerate only roundoff in derived metre doubles between libm builds.
 def equal(a,b):
  if isinstance(a,dict):return isinstance(b,dict)and a.keys()==b.keys()and all(equal(a[k],b[k])for k in a)
  if isinstance(a,list):return isinstance(b,list)and len(a)==len(b)and all(equal(x,y)for x,y in zip(a,b))
  if isinstance(a,float):return isinstance(b,(int,float))and abs(a-b)<=1e-7
  return a==b
 assert equal(rows,archived)
 app=d/'runner';app.mkdir();(app/'selected.json').write_text(json.dumps(rows))
 for x in ['src','public','node_modules']:(app/x).symlink_to(root/x,target_is_directory=True)
 shutil.copy2(tools/'nrn-panels.mjs',app/'bake-walk.mjs')
 subprocess.run([str(root/'node_modules/.bin/esbuild'),'bake-walk.mjs','--bundle','--packages=external','--platform=node','--format=esm','--define:import.meta.env.BASE_URL="/"','--outfile=bake.mjs'],cwd=app,check=True)
 subprocess.run(['node','bake.mjs'],cwd=app,check=True)
 assert (d/'mapped-crossings.generated.ts').read_bytes()==(root/'src/render/mapped-crossings.generated.ts').read_bytes()
 assert json.loads((d/'tile-geometry.json').read_text())==json.loads((qa/'geometry.json').read_text())
 print('OK: 22 exact adapted records, edit metadata and real original Three.js registered positions/normals; no project files modified.')
if __name__=='__main__':main()
