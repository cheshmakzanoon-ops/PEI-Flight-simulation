"""Replay without network, native graphics or site changes. Python3/GDAL/NumPy, Node24, c++, installed original repo/Three dependencies. Pass a new output location explicitly."""
from pathlib import Path
import sys,shutil,subprocess,hashlib,tempfile
if len(sys.argv)!=3:raise SystemExit('usage: replay.py PATH_TO_Q_REPO EMPTY_BUILD_DIR')
H=Path(sys.argv[1]).resolve();D=Path(sys.argv[2]).resolve();base=Path(__file__).resolve().parent;src=base/'source';Q=base.parents[2]/'docs/qa/queens-south-trough'
if D.is_dir() and any(D.iterdir()):raise SystemExit('Choose an empty output directory; no existing files will be replaced.')
D.mkdir(parents=True,exist_ok=True);A=D/'intact';A.mkdir()
def run(args):subprocess.run([str(x)for x in args],check=True)
def filehash(f):return hashlib.sha256(f.read_bytes()).hexdigest()
for f in src.iterdir():shutil.copy(f,D/f.name)
node=['node','--experimental-transform-types','--disable-warning=ExperimentalWarning'];p=[sys.executable]
run(node+[D/'emit.mjs',H,D/'stock-and-overview.json.gz']);run(['c++','-std=c++17','-O3','-shared','-fPIC',D/'terrain-rays.cc','-o',D/'ray.so'])
run(p+[D/'physical.py',D])
run(node+[D/'root-sources.mjs',H,D]);run(node+[D/'land-owners.mjs',H,D]);run(node+[D/'stand-roles.mjs',H,D])
run(p+[D/'contact-envelope.py',D,H]);run(p+[D/'hardscape.py',D,H]);run(p+[D/'stand-clearance.py',D,H])
run(node+[D/'intact.mjs',D,H,A]);run(p+[D/'intact-continuous.py',D,H,A])
pairs=[(D,n)for n in ('PHYSICAL-FEASIBILITY.json','CONTACT-ENVELOPE.json','OLD-COOWNERS.json','STAND-AND-SIGHTLINE.json')]+[(A,n)for n in ('INTACT-SOURCE.json','CONTINUOUS.json')]
for where,f in pairs:
 a=filehash(where/f);b=filehash(Q/f);print(f,a,'MATCH'if a==b else 'MISMATCH');assert a==b
