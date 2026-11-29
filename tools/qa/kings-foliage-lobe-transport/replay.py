"""Source-only. Fresh output workspace, no browser or network. Optionally export the verified sampled-only table."""
from pathlib import Path
import tempfile,json,hashlib,shutil,subprocess,sys,os,argparse
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2]
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def main(repo,docs,emit):
 pins=json.loads((HERE/'expected.json').read_bytes());env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'}
 for cohort,parent in [('docs',docs),('tools',HERE),('source',repo)]:
  for name,sha in pins[cohort].items():assert digest(parent/name)==sha,name
 def copy(p,q):q.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p,q)
 with tempfile.TemporaryDirectory()as t:
  d=Path(t)/'study';prior=Path(t)/'prior';old=repo/'docs/qa/kings-woodland-old-roles'
  for cohort,parent in [('docs',docs),('tools',HERE)]:
   for n in pins[cohort]:copy(parent/n,d/n)
  for n,v in pins['prior'].items():copy(repo/v,prior/n)
  def run(*args):return subprocess.run([str(a)for a in args],cwd=d,env=env,text=True,check=True,stdout=subprocess.PIPE).stdout
  print(run(sys.executable,d/'source-features.py',repo,prior,old),end='');assert digest(d/'SOURCE-AND-OLD-FOLIAGE.json')==pins['docs']['SOURCE-AND-OLD-FOLIAGE.json']
  print(run(sys.executable,d/'literal-f32/precision.py',repo,prior),end='');assert digest(d/'literal-f32/PRECISION-RESULT.json')==pins['docs']['literal-f32/PRECISION-RESULT.json']
  table=d/'literal-f32/literal-directions.rgba32f';assert digest(table)==pins['reconstructedTable']
  print(run('node','--test',d/'literal-f32/scope.test.mjs'),end='')
  upload=run('node',d/'contract/audit-upload.mjs',repo,table);assert hashlib.sha256(upload.encode()).hexdigest()==pins['docs']['contract/CPU-UPLOAD.json']
  if emit:
   with emit.open('xb')as f:f.write(table.read_bytes())
  print('PASS: all fixed old-only materials, failed oct16, exact literal transport and real Three.js CPU upload calls. No native run or changed scenery.')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--repo',type=Path,default=ROOT);p.add_argument('--docs',type=Path,default=ROOT/'docs/qa/kings-foliage-lobe-transport');p.add_argument('--emit-table',type=Path);a=p.parse_args();main(a.repo.resolve(),a.docs.resolve(),a.emit_table)
