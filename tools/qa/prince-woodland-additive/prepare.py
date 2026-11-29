#!/usr/bin/env python3
"""Rebuild the quarantined Prince geometry test at its original player revision."""
from pathlib import Path
import argparse
import shutil
import subprocess

HERE = Path(__file__).resolve().parent
BASE = '38d3e55a91c33378320d369465beac97f261f929'
SOURCES = (
    'prince-low-woodland-stock-frame-witness.ts', 'qa-prince-branch-model.ts',
    'qa-prince-branch-normalize.ts', 'qa-branch-geometry-pins.ts',
    'qa-prince-woodland-roles.ts', 'qa-branch-leafmask.ts',
)
FILES = ('approved.json', 'LOCK.md', 'independent-prelock.md', 'build.mjs',
         'export.mjs', 'FROZEN-SHA256SUMS', 'DIST-SHA256SUMS')
TRACKED = ('src', 'index.html', 'package.json', 'tsconfig.json', 'vite.config.ts',
           'tools/art/hangar9-nw-finish', 'tools/art/basin-head-cannery-finish',
           'tools/art/north-cape-lighthouse', 'tools/art/summerside-station/roof-finish',
           'tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz')


def run(command, cwd):
    subprocess.run(command, cwd=cwd, check=True)


def prepare(out, repo):
    out.mkdir()
    app = out / 'app'
    app.mkdir()
    for name in ('public', 'node_modules'):
        (app / name).symlink_to((repo / name).resolve(strict=True), target_is_directory=True)
    with subprocess.Popen(['git', '-C', str(repo), 'archive', BASE, *TRACKED],
                          stdout=subprocess.PIPE) as archive:
        run_with_stream = subprocess.run(['tar', '-x', '-C', str(app)], stdin=archive.stdout)
        if archive.wait() or run_with_stream.returncode:
            raise RuntimeError('cannot recover exact signed stock source')
    run(['patch', '-p1', '--fuzz=0', '-i', str(HERE / 'main.patch')], app)
    for name in FILES:
        shutil.copyfile(HERE / name, out / name)
    for name in SOURCES:
        shutil.copyfile(HERE / 'source' / name, app / 'src/render' / name)
    shutil.copytree(HERE / 'qa', out / 'qa', ignore=shutil.ignore_patterns('__pycache__'))
    run(['node', '--experimental-strip-types', 'export.mjs'], out)
    run([str(app / 'node_modules/.bin/tsc'), '-p', 'app/tsconfig.json', '--noEmit'], out)
    run(['node', 'build.mjs'], out)
    run(['sha256sum', '-c', 'FROZEN-SHA256SUMS'], out)
    run(['sha256sum', '-c', 'DIST-SHA256SUMS'], out)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('out', type=Path)
    p.add_argument('--repo', type=Path, default=HERE.parents[2])
    a = p.parse_args()
    prepare(a.out.resolve(), a.repo.resolve())
