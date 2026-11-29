"""Second implementation of the frozen Seacow temporal support review."""
import collections
import hashlib
import json
from pathlib import Path
import sys
import numpy as np
from PIL import Image

root = Path(sys.argv[1])
raw = (root / "receipt.json").read_bytes()
report = json.loads(raw)
times = (14, 14.6, 15.2, 15.8, 16.4, 17.0, 17.6, 18.2, 18.8, 19.4, 20, 20.6, 21.2, 21.8, 22.4, 23)
roles = ("off", "repeat", "gainHalf", "gainFull", "keptA", "keptB", "roleA", "roleB", "rest")
dims = (760, 1200)
stamp = lambda a: hashlib.sha256(np.ascontiguousarray(a, dtype=np.uint8).tobytes()).hexdigest()
wide = lambda a: np.asarray(a, dtype=np.int16)
luma = lambda delta: delta[:, 0] * 0.2126 + delta[:, 1] * 0.7152 + delta[:, 2] * .0722
compact = []
for n, f in enumerate(report["frames"]):
    ref = np.asarray(Image.open(root / f"{n}-old.png").convert("RGBA")).reshape(-1, 4)
    live = np.asarray(Image.open(root / f"{n}-on.png").convert("RGBA")).reshape(-1, 4)
    assert ref.shape == (dims[0] * dims[1], 4) and live.shape == ref.shape
    assert stamp(ref) == f["old"]["RGBA"] and stamp(live) == f["arms"]["on"]["RGBA"]
    assert 0 <= f["pose"]["time"] - times[n] <= 0.14 and f["seal"]
    values = {}
    for role in roles:
        with np.load(root / f"{n}-{role}.npz", allow_pickle=False) as arc:
            si, val = arc["index"], arc["replace"]
        assert si.dtype == np.dtype('<u4') and si.ndim == 1 and val.shape == (len(si), 4)
        assert (si < len(ref)).all() and np.unique(si).size == len(si)
        px = ref.copy()
        px[si] = val
        rec = f[role] if role == "rest" else f["arms"][role]
        assert stamp(px) == rec["RGBA"]
        assert rec["calls"] == f["old"]["calls"] and rec["tris"] == f["old"]["tris"]
        assert np.array_equal(px[:, 3], ref[:, 3])
        values[role] = px
    assert np.array_equal(ref[:, 3], live[:, 3])
    assert np.array_equal(ref, values["off"]) and np.array_equal(ref, values["rest"])
    assert np.array_equal(live, values["repeat"])
    a, b = values["roleA"], values["roleB"]
    idband = np.logical_and(a[:, 1] == b[:, 1], a[:, 2] == b[:, 2])
    exact = (a[:, 0] == 255) & (b[:, 0] == 0) & idband
    assert a[exact, 1].size == 0 or (1 <= a[exact, 1].min() <= a[exact, 1].max() <= 60)
    bands = (exact & (a[:, 2] <= 29), exact & (a[:, 2] > 29) & (a[:, 2] < 200), exact & (a[:, 2] >= 200))
    pix_changed = np.logical_or.reduce(live[:, :3] != ref[:, :3], axis=1)
    may_change = np.logical_or.reduce(a[:, :3] != b[:, :3], axis=1)
    kept = np.logical_or.reduce(values["keptA"][:, :3] != values["keptB"][:, :3], axis=1)
    full_kept = ((values["keptA"][:, :3] == [255, 255, 0]).all(axis=1) &
                 (values["keptB"][:, :3] == [255, 0, 255]).all(axis=1))
    lum = luma(wide(live[:, :3]) - wide(ref[:, :3]))
    rows = [dict(collections.Counter(a[mask, 1].tolist())) for mask in bands]
    exact_cert = sum(sum(k.values()) for k in rows)
    doc = dict(time=f["pose"]["time"], changed=int(np.sum(pix_changed)),
               supportCount=int(np.sum(may_change)), strictFullCoverageCount=exact_cert,
               nontrivialCohortCountByBand=tuple(sum(1 for num in band.values() if num >= 2) for band in rows),
               outside=int(np.sum(pix_changed & ~may_change)),
               mixedKeptChanged=int(np.sum(pix_changed & kept & ~full_kept)),
               fullKeptChanged=int(np.sum(pix_changed & full_kept)),
               qualifiedDarkCount=int(np.count_nonzero(exact & (lum < -.5))),
               insideStockBranchChanges=int(np.sum(pix_changed & bands[2])),
               completeBranchMismatch=int(np.count_nonzero(np.logical_or.reduce(values['gainFull'] != live, axis=1) & bands[0])),
               calls=f["old"]["calls"], triangles=f["old"]["tris"])
    for mine, recorded in (("changed","changed"), ("supportCount","potential"), ("strictFullCoverageCount","full"),
                           ("outside","outside"), ("mixedKeptChanged","mixedKeptChanged"),
                           ("fullKeptChanged","fullKeptChanged"), ("qualifiedDarkCount","darkLuma"),
                           ("insideStockBranchChanges","farEndNotStock"), ("completeBranchMismatch","nearEndNotAnchor")):
        assert doc[mine] == f["scores"][recorded], (n,mine)
    doc["qualifiedChartCellsByBand"] = [sorted(k for k,v in band.items() if v >= 2) for band in rows]
    compact.append(doc)

counts = [collections.Counter() for _ in range(3)]
for f in compact:
    for c, values in zip(counts, f["qualifiedChartCellsByBand"]):
        c.update(values)
shared = sorted(k for k in set().union(*counts) if min(c[k] for c in counts) >= 3)
print(json.dumps(dict(rawReceiptSHA256=hashlib.sha256(raw).hexdigest(), plannedFrames=len(times), completedFrames=len(compact),
                      actualContinuousAdmission=report["pass"] is True and len(compact) == len(times) and bool(shared),
                      stableOriginalCellIDs=shared, partialMakesNoPromotion=True, captures=compact), indent=2))
