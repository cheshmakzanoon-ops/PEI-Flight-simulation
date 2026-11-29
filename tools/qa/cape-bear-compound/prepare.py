"""Build a private loopback QA copy. No change is made to the checkout's app."""
import argparse
import base64
import hashlib
import json
import shutil
import subprocess
from pathlib import Path

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('work',type=Path)
p.add_argument('--source-root',type=Path,help='Use a separate checkout of the exact historical application source.')
p.add_argument('--contact-probe',action='store_true',help='Prepare a separate, synchronous World.surface test.')
p.add_argument('--atomic-probe',action='store_true',help='Prepare a one-frame all-owner commit and rollback test.')
p.add_argument('--lifecycle-probe',action='store_true',help='Prepare repeated ordinary frames and a requested stock unload.')
p.add_argument('--dated-bearing',action='store_true',help='Prepare the dated window-face bearing replay, without contact changes.')
cases=p.add_mutually_exclusive_group()
cases.add_argument('--attribute-native-retirement',action='store_true',help='Report the exact cause and local effect of stock woodland retirement.')
cases.add_argument('--typed-woodland-rebind',action='store_true',help='Rebind both native woodland draw roles while retaining typed World contact.')
p.add_argument('--with-dated-bearing',action='store_true',help='Use the same dated quarter-turn in the typed woodland test.')
p.add_argument('--test-low-owner-loss',action='store_true',help='Prepare the private controlled pre-solver/presentation owner-loss test.')
p.add_argument('--test-historic-yard',action='store_true',help='Prepare a detached Cape four-crown historical scenery replay.')
p.add_argument('--compose-historic-yard',action='store_true',help='Render the historic yard draft alongside graded terrain and the dated tower.')
p.add_argument('--with-yard-turf',action='store_true',help='Compare the two archival grass materials over the detached compound scene.')
a=p.parse_args()
if a.with_yard_turf and not a.compose_historic_yard:
    p.error('The grass material compares the exact compound historic yard; pass --compose-historic-yard as well.')
if a.compose_historic_yard and (not a.dated_bearing or a.test_historic_yard):
    p.error('Composition requires the dated bearing and does not use the stock-only yard probe.')
if a.test_historic_yard and not a.dated_bearing:
    p.error('The historical yard uses the unchanged dated-visual fixture app; pass --dated-bearing as well.')
if a.test_low_owner_loss and not (a.with_dated_bearing and a.typed_woodland_rebind):
    p.error('The owner-loss fixture requires both typed rebind and dated bearing.')
if a.with_dated_bearing and not a.typed_woodland_rebind:
    p.error('The joint bearing/lifetime test requires --typed-woodland-rebind.')
if a.attribute_native_retirement or a.typed_woodland_rebind:a.lifecycle_probe=True
if a.dated_bearing and (a.contact_probe or a.atomic_probe or a.lifecycle_probe):
    p.error('The dated optical replay does not use the contact or lifetime probes.')
if a.lifecycle_probe:a.atomic_probe=True
if a.atomic_probe:a.contact_probe=True
tool=Path(__file__).resolve().parent
repo=a.source_root.resolve() if a.source_root else tool.parents[2]
# These traces are custody-pinned to the original pre-Kings runtime.
# Fail before creating or copying any work files on an incompatible checkout.
source_main=repo/'src/main.ts'
if not source_main.is_file() or hashlib.sha256(source_main.read_bytes()).hexdigest()!='806d0587046651bddc220f7775742df76a7bddd74935eebbdf82f9fbe102668a':
    raise SystemExit('This historical Cape Bear replay requires checkout c3d03fcf3903b9fe42ac354f10601d9155508546. See the replay README.')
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
instrument=(tool/'instrument.txt').read_text()
if a.dated_bearing:
    shutil.copy2(tool/'dated-window-bearing.ts',app/'src/qa-cape-dated-window-bearing.ts')
    imports="import {capeDatedWindowBearing as QATurn} from './qa-cape-dated-window-bearing.ts';\n"+imports
    patch=json.loads((tool/'bearing-source-patch.json').read_text())
    h=lambda text:hashlib.sha256(text.encode('utf-8')).hexdigest()
    if h(instrument)!=patch['beforeSHA256']:raise SystemExit('Unrecognized Cape bearing starting source.')
    for edit in patch['edits']:
        if instrument.count(edit['before'])!=1:raise SystemExit('Ambiguous Cape bearing edit.')
        instrument=instrument.replace(edit['before'],edit['after'])
    if h(instrument)!=patch['afterSHA256']:raise SystemExit('Unrecognized Cape bearing output.')
if a.contact_probe:
    c=tool/'contact-field.ts';source=c.read_text();tag="from '../../../src/sim/coastal-terrain.ts';"
    if source.count(tag)!=1:raise SystemExit('Unknown contact module location.')
    (app/'src/sim/qa-cape-contact-field.ts').write_text(source.replace(tag,"from './coastal-terrain.ts';"))
    imports="import {PrivateCapeContactField as QAContact} from './sim/qa-cape-contact-field.ts';\n"+imports
    anchor=" const snapshot=()=>({ready:!!assets"
    if instrument.count(anchor)!=1:raise SystemExit('Unknown Cape contact test site.')
    instrument=instrument.replace(anchor,(tool/'contact-probe.txt').read_text()+anchor)
    if a.atomic_probe:
        shutil.copy2(tool/'scene-lease.ts',app/'src/qa-cape-scene-lease.ts')
        imports="import {CapeSceneLease as QAMount,capeClearToSwitch as qaSafe} from './qa-cape-scene-lease.ts';\n"+imports
        instrument=instrument.replace(anchor,(tool/'atomic-read-stamp.txt').read_text()+anchor)
        commit="     const gl=renderer.getContext(),glError=gl.getError();"
        if instrument.count(commit)!=1:raise SystemExit('Unknown Cape phase boundary.')
        instrument=instrument.replace(commit,(tool/'atomic-probe.txt').read_text()+commit)
        instrument=instrument.replace("const ready={before,glError,","const ready={before,glError,atomic,")
if a.lifecycle_probe:
    patch=json.loads((tool/'lifecycle-source.json').read_text())
    h=lambda text:hashlib.sha256(text.encode('utf-8')).hexdigest()
    if h(instrument)!=patch['beforeSHA256']:raise SystemExit('Unrecognized Cape atomic starting source.')
    for edit in patch['edits']:
        if instrument.count(edit['before'])!=1:raise SystemExit('Ambiguous Cape stage edit.')
        instrument=instrument.replace(edit['before'],edit['after'])
    if h(instrument)!=patch['afterSHA256']:raise SystemExit('Unrecognized Cape lifetime source output.')
if a.attribute_native_retirement or a.typed_woodland_rebind:
    def apply_word_patch(name,code):
        patch=json.loads((tool/name).read_text())
        sha=lambda text:hashlib.sha256(text.encode('utf-8')).hexdigest()
        if sha(code)!=patch['beforeSHA256']:raise SystemExit('Unrecognized Cape woodland starting owner: '+name)
        for edit in patch['edits']:
            if code.count(edit['before'])!=1:raise SystemExit('Ambiguous Cape woodland edit: '+name)
            code=code.replace(edit['before'],edit['after'])
        if sha(code)!=patch['afterSHA256']:raise SystemExit('Unrecognized Cape woodland output: '+name)
        return code
    name='woodland-rebind-source.json' if a.typed_woodland_rebind else 'woodland-attribution-source.json'
    instrument=apply_word_patch(name,instrument)
    if a.typed_woodland_rebind:
        world=app/'src/render/world.ts'
        world.write_text(apply_word_patch('woodland-typed-world-source.json',world.read_text()))
        if a.with_dated_bearing:
            shutil.copy2(tool/'dated-window-bearing.ts',app/'src/qa-cape-dated-window-bearing.ts')
            imports="import {capeDatedWindowBearing as QATurn} from './qa-cape-dated-window-bearing.ts';\n"+imports
            instrument=apply_word_patch('woodland-dated-bearing-source.json',instrument)
prepared_main=imports+s[:i+1]+instrument+s[i+1:]
if a.test_historic_yard:
    yard=tool.parent/'cape-bear-yard'
    pin=json.loads((yard/'program-pin.json').read_text())
    sha=lambda text:hashlib.sha256(text.encode('utf-8')).hexdigest()
    if sha(prepared_main)!=pin['beforeSHA256']:raise SystemExit('Unknown historic yard source app.')
    prepared_main=imports+s[:i+1]+(yard/'snippet.txt').read_text()+instrument+s[i+1:]
    if sha(prepared_main)!=pin['withYardSHA256']:raise SystemExit('Unknown prepared yard source app.')
if a.test_low_owner_loss:prepared_main=apply_word_patch('fence-main-source.json',prepared_main)
if a.compose_historic_yard:
    patch=json.loads((tool.parent/'cape-bear-yard'/'compound-yard-source-patch.json').read_text())
    sha=lambda text:hashlib.sha256(text.encode('utf-8')).hexdigest()
    if sha(prepared_main)!=patch['beforeSHA256']:raise SystemExit('Unrecognized dated tower source for historical yard composition.')
    for edit in patch['edits']:
        if prepared_main.count(edit['before'])!=1:raise SystemExit('Ambiguous combined historical yard edit.')
        prepared_main=prepared_main.replace(edit['before'],edit['after'])
    if sha(prepared_main)!=patch['afterSHA256']:raise SystemExit('Unrecognized composed historical yard program.')
if a.with_yard_turf:
    turf=tool.parent/'cape-bear-yard'/'turf'
    recipe=json.loads((turf/'program-patch.json').read_text())
    sha=lambda src:hashlib.sha256(src.encode('utf-8')).hexdigest()
    if sha(prepared_main)!=recipe['beforeSHA256']:raise SystemExit('Unrecognized composed Cape yard for grass material comparison.')
    footprint=(turf/'coverage.u8').read_bytes()
    mask=json.loads((turf/'coverage-receipt.json').read_text())['mask']
    if hashlib.sha256(footprint).hexdigest()!=mask['sha256'] or len(footprint)!=94*74:
        raise SystemExit('Unexpected authored grass coverage.')
    for step in recipe['edits']:
        if prepared_main.count(step['before'])!=1:raise SystemExit('Ambiguous archival grass material edit.')
        insert=step['after'].replace('__CAPE_TURF_BYTES__',base64.b64encode(footprint).decode('ascii'))
        prepared_main=prepared_main.replace(step['before'],insert)
    if sha(prepared_main)!=recipe['afterSHA256']:raise SystemExit('Unrecognized authored grass material program.')
main.write_text(prepared_main)
qa=d/'qa';qa.mkdir()
shutil.copy2(tool/'capture.py',qa/'capture.py')
if a.dated_bearing:shutil.copy2(tool/'capture_bearing_flight.py',qa/'capture_bearing_flight.py')
if a.contact_probe:shutil.copy2(tool/'capture_contact.py',qa/'capture_contact.py')
if a.atomic_probe:shutil.copy2(tool/'capture_atomic.py',qa/'capture_atomic.py')
if a.lifecycle_probe:shutil.copy2(tool/'capture_lifecycle.py',qa/'capture_lifecycle.py')
if a.with_yard_turf:shutil.copy2(tool.parent/'cape-bear-yard'/'turf'/'capture.py',qa/'capture_turf_material.py')
if a.compose_historic_yard:shutil.copy2(tool.parent/'cape-bear-yard'/'capture_compound.py',qa/'capture_compound_yard.py')
if a.test_historic_yard:shutil.copy2(tool.parent/'cape-bear-yard/capture.py',qa/'capture_yard.py')
if a.test_low_owner_loss:shutil.copy2(tool/'capture_owner_loss.py',qa/'capture_owner_loss.py')
shutil.copy2(repo/'tools/qa/confederation-east-grade/serve.py',qa/'serve.py')
entry=d/'build.mjs'
entry.write_text("import {build} from './app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
subprocess.run(['node',str(entry)],cwd=d,check=True)
assets=d/'build/assets'
for name in ('cape-compound.json','cape-shadow-packed.bin.gz','cape-seal.bin.gz'):
    shutil.copy2(tool/name,assets/name)
shutil.copy2(repo/'tools/art/cape-bear-study/cape-aligned-solver-r2.gz',assets/'cape-grade.bin.gz')
if a.contact_probe:
    shutil.copy2(repo/'tools/art/cape-bear-study/cape-contact-master-weights.bin',assets/'cape-contact-master.bin')
