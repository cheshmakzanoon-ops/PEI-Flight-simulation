"""Build a detached copy of the pinned stock-openings experiment."""
from pathlib import Path
import argparse
import shutil
import subprocess
import sys

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("empty_output", type=Path)
out = parser.parse_args().empty_output.resolve()
subprocess.run([sys.executable, str(here.parent / "prepare.py"), str(out)], check=True)
for source, dest in (
    ("material.ts", "app/src/render/stock-opening-fit.ts"),
    ("witness.ts", "app/src/render/stock-opening-witness.ts"),
    ("capture.py", "qa/capture.py"),
):
    shutil.copyfile(here / source, out / dest)
