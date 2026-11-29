"""Build a private loopback QA copy. No change is made to the checkout's app."""
import argparse
import json
import shutil
import subprocess
from pathlib import Path

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('work',type=Path)
a=p.parse_args()
tool=Path(__file__).resolve().parent
repo=tool.parents[2]
d=a.work.resolve(); d.mkdir(parents=True,exist_ok=True)
if any(d.iterdir()) or not (repo/'node_modules/vite').is_dir():
    raise SystemExit('Use an empty work directory and run npm ci in the repository first.')
app=d/'app'
shutil.copytree(repo/'src',app/'src')
for rel in (
    'tools/art/north-cape-lighthouse/north-cape-lens-draft.ts',
    'tools/art/hangar9-nw-finish/hangar9-nw-cladding.ts',
    'tools/art/summerside-station/roof-finish/rail-roof-finish.ts',
    'tools/art/basin-head-cannery-finish/basin-waterfront-finish.ts',
    'tools/art/cape-bear-study/cape-bear-exterior.ts',
    'tools/art/cape-bear-study/cape-bear-lantern-v2.ts',
):
    dest=app/rel
    dest.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(repo/rel,dest)
for name in ('index.html','package.json','package-lock.json','vite.config.ts','tsconfig.json'):
    shutil.copy2(repo/name,app/name)
for name in ('node_modules','public'):
    (app/name).symlink_to(repo/name,target_is_directory=True)
shutil.copy2(tool/'ground-seal.ts',app/'src/qa-cape-ground-seal.ts')
route=json.loads((tool.parent/'cape-bear-sightline/admission-candidate.json').read_text())['route']
route={**route,'note':'Offline visual test only. No real-world flight or navigation use.'}
where=app/'src/sim/places.ts';s=where.read_text()
hook='export const SITES: Site[] = ['
if s.count(hook)!=1:raise SystemExit('Unknown departure registry.')
close=json.loads((tool/'close-base-route.json').read_text())
where.write_text(s.replace(hook,hook+'\n '+json.dumps(route)+',\n '+json.dumps(close)+','))
main=app/'src/main.ts';s=main.read_text()
i=s.index('\n',s.index(' const names=options.has('))
imports="""import {capeGroundSeal as QACapeSeal} from './qa-cape-ground-seal.ts';
import {makeCapeBearLanternV2 as QACapeTower} from '../tools/art/cape-bear-study/cape-bear-lantern-v2.ts';
import {project as qaCapeProject} from './sim/geo.ts';
import {CoastalGrid as QACapeGrid} from './sim/coastal-terrain.ts';
"""
main.write_text(imports+s[:i+1]+(tool/'instrument.txt').read_text()+s[i+1:])
qa=d/'qa';qa.mkdir()
shutil.copy2(tool/'capture.py',qa/'capture.py')
shutil.copy2(repo/'tools/qa/confederation-east-grade/serve.py',qa/'serve.py')
entry=d/'build.mjs'
entry.write_text("import {build} from './app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
subprocess.run(['node',str(entry)],cwd=d,check=True)
assets=d/'build/assets'
for name in ('cape-compound.json','cape-shadow-packed.bin.gz','cape-seal.bin.gz'):
    shutil.copy2(tool/name,assets/name)
shutil.copy2(repo/'tools/art/cape-bear-study/cape-aligned-solver-r2.gz',assets/'cape-grade.bin.gz')
