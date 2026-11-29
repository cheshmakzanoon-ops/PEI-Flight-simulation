#!/usr/bin/env python3
"""Registered, offline roof-envelope screen. The three stages keep fit and holdouts separate."""
from pathlib import Path
import argparse
import json
import os
import shutil
import subprocess
import sys

from case_files import Collection, PINNED_PROTOCOL_SHA, digest, validate_rim

if not __debug__:
    raise SystemExit('Run the source checker with Python assertions enabled')

HERE=Path(__file__).resolve().parent
ENGINE=HERE.parent/'tignish-roof'
AUTHOR_FILES=('prepare.py','extract.py','roof_model.py','fit.py','blind.py','rim-points.py')
SHARED=('case.json','LOCK.json','roster.json','author-seal.json','roof_model.py','rim-points.py','case_files.py')

def save(path,data):
    with path.open('x') as f: f.write(json.dumps(data,indent=1)+'\n')

def load(path): return json.loads(path.read_text())

def run(interpreter,script,*args):
    subprocess.run([str(interpreter),str(script),*map(str,args)],check=True,
        env={**os.environ,'OPENBLAS_NUM_THREADS':'1','PYTHONOPTIMIZE':'0'})

def setup(args):
    w=args.work.resolve();w.mkdir(parents=True,exist_ok=True)
    if any(w.iterdir()): raise ValueError('Use a fresh empty private work directory')
    data=load(args.case); source=args.source.resolve(); template=ENGINE/'LOCK.json'
    if digest(template)!=PINNED_PROTOCOL_SHA: raise ValueError('Base survey protocol differs from the published source')
    lock=load(template);tile=data['tile'];lock.update(
        scope='Frozen regional collection: '+data['id']+'. All eligible native plain stock plans; no texture/occupancy claims.',
        oldStore=[data['atlasSHA256'],tile['id'],tile['offset'],tile['bytes'],tile['sha256']],
        nativeCOPCSHA256=data['native']['fileSHA256'],excludedBeforeData=data['protected'])
    c=Collection.read(args.case,lock)
    if not source.is_file() or source.stat().st_size!=c.source_bytes or digest(source)!=c.source_hash:
        raise ValueError('Provide the complete correct local public point object')
    save(w/'LOCK.json',lock);shutil.copyfile(args.case,w/'case.json')
    for n in AUTHOR_FILES:shutil.copyfile(ENGINE/n,w/n)
    shutil.copyfile(HERE/'case_files.py',w/'case_files.py')
    (w/'inputs').mkdir();(w/'inputs'/c.source_file).symlink_to(source)
    run(args.geo_python,w/'prepare.py',w,w/'inputs',args.repo.resolve())
    run(args.point_python,w/'extract.py',w,w/'inputs')
    print('Parts sealed: author/ for fitting and sealed-check/ for a later, separate decision.')

def fit(args):
    w=args.work.resolve()
    Collection.read(w/'case.json',load(w/'LOCK.json'))  # do not fit a modified prepared case
    if (w/'author-seal.json').exists():raise ValueError('This author model was already frozen')
    if (w/'blind-result.json').exists():raise ValueError('Never fit an already-opened holdout')
    run(args.point_python,w/'fit.py',w)
    print('For the separate review invocation, pass --seal',digest(w/'author-seal.json'))

def review(args):
    w=args.work.resolve();f=w/'author-seal.json'
    if digest(f)!=args.seal:raise ValueError('Author seal does not match; never silently refit')
    if (w/'blind-result.json').exists():raise ValueError('Existing blind decision; use the saved result')
    case=Collection.read(w/'case.json',load(w/'LOCK.json'))
    case.local_source(w/'inputs')
    run(args.point_python,w/'blind.py',w,args.seal)
    blind=load(w/'blind-result.json');accepted=sorted(int(row) for row,z in blind['sources'].items() if z['passAll']);rim_results={}
    for row in accepted:
        target=w/'rim'/str(row);target.mkdir(parents=True,exist_ok=False)
        template=load(ENGINE/'RIM-LOCK.json');template.update(row=row,existingFit=args.seal);validate_rim(template)
        save(target/'RIM-LOCK.json',template)
        for n in SHARED:(target/n).symlink_to(w/n)
        run(args.point_python,target/'rim-points.py',target,w/'inputs')
        rim=load(target/'rim-result.json');rim_results[str(row)]={k:rim[k] for k in ('passed','checks','coverage','coherent','quantile')}
    decision=dict(collection=case.identifier,authorSeal=args.seal,rosterCount=len(load(w/'roster.json')['rows']),
          authorSelected=sorted(map(int,blind['sources'])),blindPassed=accepted,rim=rim_results,
          disposition='No automatic publication. Verify untouched stock, bare earth, independent 1m DSM, joined walls, projection and a real flight before release.')
    save(w/'batch-result.json',decision);print(json.dumps(decision,indent=1))

def main():
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='cmd',required=True)
    a=sub.add_parser('prepare');a.add_argument('--case',type=Path,required=True);a.add_argument('--source',type=Path,required=True);a.add_argument('--repo',type=Path,required=True);a.add_argument('--geo-python',default=sys.executable);a.set_defaults(action=setup)
    b=sub.add_parser('fit');b.set_defaults(action=fit)
    c=sub.add_parser('review');c.add_argument('--seal',required=True);c.set_defaults(action=review)
    for step in (a,b,c):step.add_argument('--work',type=Path,required=True);step.add_argument('--point-python',default=sys.executable)
    args=p.parse_args();args.action(args)
if __name__=='__main__':main()
