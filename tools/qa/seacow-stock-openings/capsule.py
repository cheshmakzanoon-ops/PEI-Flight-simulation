"""Recreate the detached stock-opening optical checks, without WebGL."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import argparse
import json
import math
import zipfile

import numpy as np
from PIL import Image

PIXELS = 1200 * 760
ARMS = ('on', 'off', 'eligibleA', 'eligibleB', 'keptA', 'keptB', 'rest')
DEFAULT = Path(__file__).resolve().parents[3] / 'docs/qa/seacow-stock-openings/native.zip'


def req(ok, why):
    if not ok:
        raise ValueError(why)


def digest(raw):
    return sha256(raw).hexdigest()


def delta(a, b):
    return np.max(np.abs(a[:, :3].astype(np.int16) - b[:, :3].astype(np.int16)), axis=1)


def score(src, arms):
    eligible = delta(arms['eligibleA'], arms['eligibleB']) != 0
    kept = delta(arms['keptA'], arms['keptB']) != 0
    full = ((arms['keptA'] == [255, 255, 0, 255]).all(axis=1) &
            (arms['keptB'] == [255, 0, 255, 255]).all(axis=1))
    changed = delta(src, arms['on'])
    return dict(changed=int((changed != 0).sum()), strong=int((changed > 2).sum()),
                eligible=int(eligible.sum()), kept=int(kept.sum()),
                keptFullyCovered=int(full.sum()), mixed=int((eligible & kept).sum()),
                outside=int(((changed != 0) & ~eligible).sum()),
                fullKeptChanged=int(((changed != 0) & full).sum()))


def pack(raw, output):
    receipt = (raw / 'receipt.json').read_bytes()
    with zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as pack:
        def add(name, data):
            info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            pack.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        add('receipt.json', receipt)
        for i in range(2):
            old = Image.open(raw / f'{i}-old.png').convert('RGBA')
            opt = BytesIO()
            old.save(opt, 'WEBP', lossless=True, exact=True, method=6)
            add(f'{i}-old.webp', opt.getvalue())
            src = np.asarray(old).reshape(-1, 4)
            for name in ARMS:
                if name == 'on':
                    after = np.asarray(Image.open(raw / f'{i}-on.png').convert('RGBA')).reshape(-1, 4)
                    index = np.flatnonzero(np.any(after != src, axis=1)).astype('<u4')
                    replace = after[index]
                else:
                    with np.load(raw / f'{i}-{name}.npz', allow_pickle=False) as data:
                        index, replace = data['index'], data['replace']
                a = np.empty(index.size, dtype=[('p', '<u4'), ('rgba', 'u1', 4)])
                a['p'], a['rgba'] = index, replace
                add(f'{i}-{name}.delta', a.tobytes())


def check(path):
    with zipfile.ZipFile(path) as capsule:
        expected = {'receipt.json'} | {f'{i}-{key}' for i in range(2)
                                       for key in ('old.webp', *(a + '.delta' for a in ARMS))}
        entries = capsule.infolist()
        req(set(capsule.namelist()) == expected and len(entries) == len(expected), 'capsule membership')
        req(all(m.file_size <= (2_500_000 if m.filename.endswith('.webp') else 100_000)
                for m in entries), 'capsule member cap')
        doc = json.loads(capsule.read('receipt.json'))
        req(doc['pass'] is True and not doc['errors'] and len(doc['frames']) == 2, 'native receipt state')
        req(doc['start']['mode'] == 'dispatch' and doc['start']['site'] == 'seacow-head-coast',
            'true stock departure')
        keys = doc['input']
        req(len(keys) == 2 and all(k['trust'] is True and k['repeat'] is False for k in keys)
            and keys[0]['down'] is True and keys[1]['down'] is False
            and 2 <= keys[0]['t'] <= 2.24 and 3.1 <= keys[1]['t'] <= 3.37, 'trusted input windows')
        poses = [d['pose'] for d in doc['frames']]
        travel = math.hypot(poses[0]['x'] - poses[1]['x'], poses[0]['z'] - poses[1]['z'])
        req(travel >= 42 and abs(travel - doc['travelM']) < 1e-8, 'distinct flown positions')
        for i, d in enumerate(doc['frames']):
            anchor = (21.5, 22.5)[i]
            req(d['seal'] is True and d['keys'] == keys and d['pose']['status'] == 'flying'
                and abs(d['pose']['bank']) < .05 and anchor <= d['pose']['time'] <= anchor + .14,
                'exact original receiver and optical time window')
            img = Image.open(BytesIO(capsule.read(f'{i}-old.webp'))).convert('RGBA')
            req(img.size == (1200, 760), 'native frame size')
            old = np.asarray(img).reshape(-1, 4)
            req(digest(old.tobytes()) == d['old']['RGBA'], 'original frame hash')
            arms = {}
            for name in ARMS:
                data = capsule.read(f'{i}-{name}.delta')
                req(len(data) % 8 == 0, 'sparse role alignment')
                x = np.frombuffer(data, dtype=[('p', '<u4'), ('rgba', 'u1', 4)])
                p = x['p']
                req((p < PIXELS).all() and (p[1:] > p[:-1]).all(), 'sorted sparse offsets')
                after = old.copy()
                req(np.any(old[p] != x['rgba'], axis=1).all(), 'malformed sparse role')
                after[p] = x['rgba']
                receipt = d['rest'] if name == 'rest' else d['arms'][name]
                req(digest(after.tobytes()) == receipt['RGBA'] and np.array_equal(after[:, 3], old[:, 3]),
                    'frame seal/alpha')
                req(all(receipt[k] == d['old'][k] for k in ('calls', 'tris')), 'draw cost parity')
                arms[name] = after
            req(np.array_equal(arms['off'], old) and np.array_equal(arms['rest'], old), 'exact restoration')
            s = score(old, arms)
            req(s == {k: d['scores'][k] for k in s}, 'independent pixel counts differ')
            req(s['changed'] >= 20 and s['strong'] >= 8 and s['keptFullyCovered'] >= 15
                and s['outside'] == 0 and s['fullKeptChanged'] == 0, 'optical gate')
            print(f"{d['pose']['time']:.4f}s, {s['changed']} changed, {s['strong']} strong, "
                  f"{s['keptFullyCovered']} intact control pixels, no spill")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    p = sub.add_parser('pack')
    p.add_argument('raw', type=Path)
    p.add_argument('output', type=Path)
    p = sub.add_parser('check')
    p.add_argument('capsule', type=Path, nargs='?', default=DEFAULT)
    args = parser.parse_args()
    if args.command == 'pack':
        pack(args.raw, args.output)
        check(args.output)
    else:
        check(args.capsule)
