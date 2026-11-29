"""Extend the published stock observer in a fresh stage. No network/browser."""
import sys, subprocess
from hashlib import sha256
from pathlib import Path

root,out=(Path(s).resolve() for s in sys.argv[1:])
here=Path(__file__).resolve().parent
legacy=root/'tools/qa/cape-egmont-stock-course/native-observer/prepare.py'
assert not out.exists() and not out.is_relative_to(root)
subprocess.run([sys.executable,str(legacy),str(root),str(out)],check=True)
diff=here/'sky-only-observer.patch'
subprocess.run(['git','apply','--check',str(diff)],cwd=out,check=True)
subprocess.run(['git','apply',str(diff)],cwd=out,check=True)
for line in (here/'EXACT-STAGE.sha256').read_text().splitlines():
    h,rel=line.split('  ',1)
    assert sha256((out/rel).read_bytes()).hexdigest()==h,rel
