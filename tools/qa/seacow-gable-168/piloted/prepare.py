"""Make only a new private test app. No current gameplay changes or historical source access."""
from pathlib import Path
import hashlib,shutil,subprocess,sys
here=Path(__file__).resolve().parent; old=here.parent; out=Path(sys.argv[1]).resolve()
repo=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else Path(subprocess.check_output(['git','-C',str(old),'rev-parse','--show-toplevel'],text=True).strip())
if out.exists():raise SystemExit('Need a new temporary path, not an existing checkout.')
subprocess.run(['bash',str(old/'prepare.sh'),str(out),str(repo)],check=True)
p=out/'app/src/main.ts'; b=p.read_bytes(); before=(old/'snippet.ts.txt').read_bytes()
def sha(data):return hashlib.sha256(data).hexdigest()
assert sha(b)=='7efcd29fb7251c6ed6822a8ff362da4404833040e1bd77530833f1a78636b6e8' and b.count(before)==1
b=b"import {RAD as houseRad168} from './sim/geo.ts';\n"+b.replace(before,(here/'snippet.ts.txt').read_bytes())
assert sha(b)=='0f013d15b3787d4f94fe48fb63449d9a52e1a114081871db9a6ec82e39c809e5'
p.write_bytes(b)
for name in ('capture.py','score.py'):shutil.copy2(here/name,out/'qa'/name)
print('Prepared exact source. Build as for the neutral case and launch two original route checkpoints using qa/capture.py.')
