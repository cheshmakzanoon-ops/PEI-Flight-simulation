"""Make a private copy with only the temporary Cape Bear observation route."""
import argparse
import json
import shutil
import subprocess
from pathlib import Path

p=argparse.ArgumentParser()
p.add_argument('work',type=Path)
d=p.parse_args().work.resolve()
tool=Path(__file__).resolve().parent
repo=tool.parents[2]
d.mkdir(parents=True,exist_ok=True)
if any(d.iterdir()) or not (repo/'node_modules/vite').is_dir():
    raise SystemExit('Use an empty work directory and run npm ci from the repository first.')
app=d/'app'
shutil.copytree(repo/'src',app/'src')
for rel in (
    'tools/art/north-cape-lighthouse/north-cape-lens-draft.ts',
    'tools/art/hangar9-nw-finish/hangar9-nw-cladding.ts',
    'tools/art/summerside-station/roof-finish/rail-roof-finish.ts',
    'tools/art/basin-head-cannery-finish/basin-waterfront-finish.ts',
):
    dest=app/rel
    dest.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(repo/rel,dest)
for name in ('index.html','package.json','package-lock.json','vite.config.ts','tsconfig.json'):
    shutil.copy2(repo/name,app/name)
for name in ('node_modules','public'):
    (app/name).symlink_to(repo/name,target_is_directory=True)
j=json.loads((tool/'admission-candidate.json').read_text())
where=app/'src/sim/places.ts'
source=where.read_text()
hook='export const SITES: Site[] = ['
assert source.count(hook)==1
route={**j['route'],'note':'Offline inspection only. This departure is not published.'}
where.write_text(source.replace(hook,hook+'\n '+json.dumps(route)+','))
main=app/'src/main.ts'
s=main.read_text()
i=s.index('\n',s.index(' const names=options.has('))
mark=(tool/'snippet.txt').read_text().replace('__PINS__',json.dumps(j['stockSource'],separators=(',',':')))
main.write_text(s[:i+1]+mark+s[i+1:])
qa=d/'qa'
qa.mkdir()
shutil.copy2(tool/'capture.py',qa/'capture.py')
shutil.copy2(repo/'tools/qa/confederation-east-grade/serve.py',qa/'serve.py')
entry=d/'build.mjs'
entry.write_text("import {build} from './app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
subprocess.run(['node',str(entry)],cwd=d,check=True)
