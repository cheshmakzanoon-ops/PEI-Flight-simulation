"""Prepare only a separate original-Kings research renderer; no installed player file or current checkout is edited."""
from pathlib import Path
import argparse,hashlib,shutil,subprocess
me=Path(__file__).resolve().parent
def dialect(phase,where,root,base):
 d=where.resolve();d.mkdir();app=d/'app';app.mkdir();qa=d/'qa';qa.mkdir()
 ge=root.resolve();doc=me.parents[2]/'docs/qa/kings-woodland-old-roles'
 if not doc.exists():doc=ge/'docs/qa/kings-woodland-old-roles'
 if subprocess.check_output(['git','-C',str(ge),'rev-parse',base],text=True).strip()!=base:raise ValueError('original commit unavailable; fetch its public history in a separate clone')
 tracked=['src','tools/art','index.html','package.json','tsconfig.json','vite.config.ts']
 with subprocess.Popen(['git','-C',str(ge),'archive',base,*tracked],stdout=subprocess.PIPE)as tree:
  subprocess.run(['tar','-x','-C',str(app)],stdin=tree.stdout,check=True)
  if tree.wait():raise ValueError('old source archive failed')
 for name in('public','node_modules'):
  q=ge/name
  if not q.is_dir():raise ValueError('project public assets and installed lockfile dependencies required')
  (app/name).symlink_to(q,target_is_directory=True)
 def pull(p,to):
  dst=d/to;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p,dst)
 for f in('build.mjs','application-base','main.patch','stock-source.json','old-source-roles.json','PHASE-II-SELECTION.md'):pull(me/f,f)
 pull(me/'serve.py','qa/serve.py')
 subprocess.run(['patch','--fuzz=0','-p0','-i',str(me/'main.patch')],cwd=app,check=True)
 if phase==1:
  for f in('PRELOCK.md','observer.patch','source-independent.json','route-independent.json'):pull(me/f,f)
  pull(me/'STOCK-QUALIFICATION.md','qualification-independent.md')
  for f in('capture.py','select-original.py'):pull(me/'phase1'/f,'qa/'+f)
  pull(me/'phase1/intake.ts','app/src/render/qa-kings-woodland-stock.ts');pull(me/'phase1/FROZEN.sha256','FROZEN.sha256')
 else:
  for f in('GATE.md','stock-static-pins.json','phase-ii.patch','FROZEN.sha256'):pull(me/'phase2'/f,f)
  pull(me/'STOCK-QUALIFICATION.md','STOCK-QUALIFICATION.md')
  for f in('capture.py','score.py','endpoints.py'):pull(me/'phase2'/f,'qa/'+f)
  for f in('COMMON-STOCK-SELECTION.json','accepted-original-source.json'):pull(doc/f,f)
  pull(me/'phase2/roles.ts','app/src/render/qa-kings-woodland-stock.ts');pull(me/'phase2/groups.ts','app/src/render/qa-kings-woodland-groups.ts')
 subprocess.run([str(app/'node_modules/.bin/tsc'),'--noEmit'],cwd=app,check=True);subprocess.run(['node','build.mjs'],cwd=d,check=True)
 subprocess.run(['sha256sum','-c','FROZEN.sha256'],cwd=d,check=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('phase',type=int,choices=(1,2));p.add_argument('fresh_directory',type=Path);p.add_argument('repository',type=Path);z=p.parse_args()
 dialect(z.phase,z.fresh_directory,z.repository,base=(me/'application-base').read_text().strip())
