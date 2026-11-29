# Kings County field shoulder: the ordinary player path

Select **Kings County · fields low pass** in Standard. When Dispatch says **historical terrain and aircraft ground contact ready**, click **Begin flight**. Compare against `?departure=kings-fields&stockKingsFieldShoulder`. The [source study and geometry](../) describe the 2.56 ha field and separate historical holdout. This is a local, restrained improvement to game topography. It is not a new crop texture, evidence of contemporary conditions, or navigational data.

### What changed

The signed N112 terrain tile retains its original material, original light, stock surrounding triangles and culling bounds. One 68,699-byte compressed, same-origin geometry packet is requested only in eligible, warm Dispatch. Nine old grid squares gain a shallow shoulder. Eighteen triangles become 5,560 inside **one existing draw**, increasing the tile’s attribute/index payload by 121,988 bytes. The published game reuses the same local asset as the earlier terrain study. The original and replacement geometries are retained during the flight for safe reversion; this does not represent an FPS benchmark.

A bounded 4 m lookup (at most 32 triangle candidates) relates aircraft height to the drawn triangles. The interpolation keeps the original floor at the zero-weight rim, uses the real submitted height at full weight, and tapers the difference between the old collision system and old visible surface in between. Original water, runways and off-parcel ground remain unchanged. The actual aircraft integration algorithm has not been replaced.

### Which flight can use it

A trusted Begin click after a **displayed** ready frame arms only the current flight. The source guard verifies the registered terrain geometry, neighbor seam, transform, material, depth context, ordinary road and building sources, and local foliage clearance. The archived optical test uses 4× antialiasing; unqualified contexts use the unchanged original ground. Low-detail/changed owners, ambiguous raw query parameters, optional study settings, late data and early or synthetic starts cannot arm an existing flight. Failed authorization is not a reason to wait: the original route is immediately usable.

The game checks the source before each physics tick group, after terrain streaming and again at drawing. The original terrain owns streaming outside that one draw. If the holder is lost, a swept position/altitude check separates safe high or distant retirement from a possible gear conflict. A pre-solver near conflict holds without advancing; a post-solver **prepaint** conflict rewinds the pending aircraft step before a different surface can be shown. In both cases Dispatch must be chosen again. A discrepancy first detected after GPU submission can stop future flight but cannot retract a frame already issued. The [continuous signed-height bound](height-cap.json), independently reproduced by [this calculation](height-cap.py), is 19.257469 virtual metres or less across the transition, below the conservative 20 m local cutoff; the sweep adds separate reserves for gear, speed, drift and step length.

### Actual player-camera evidence

| Ordinary Chase time | RGB pixels changed | Over two levels | Max channel change | Stock / measured draws |
| --- | ---: | ---: | ---: | --- |
| 3.978 s | 7,110 | 1,652 | 6/255 | 144 / 144 |
| 6.989 s | 14,791 | 3,609 | 7/255 | 144 / 144 |

These are **two fresh trusted dispatch launches**, not consecutive frames from one flight. The aircraft moved under ordinary neutral controls, not a scripted camera. For each pose the actual integrated draw was compared to a same-frame stock-geometry replay and an exact measured restore; image alpha, the full ordered draw roster, and all pixels outside the exact old/new projected field triangles were preserved. Each run also stepped three copied aircraft through independently preselected near-gear positions against the actual mounted ground. All stopped at native ray height plus 1.4 m to within 0.000000001 m. The live pilot was not flown through those three collision positions.

- [First flight and low post-step source loss](moving-low.json) · [raw-image projection score](moving-low-score.json): the controlled fault marginally intersected measured terrain, then rolled the pending solver result back before a draw. Both 1080×640 composited terrain canvases matched, 82 actual scene draws before and after; the UI displayed a return-to-Dispatch message. Canvas-only comparison hides the independent overlay. It held the last ordinary airborne view, not a fabricated low-approach image.
- [Second flight and safe high retirement](moving-high.json) · [raw-image projection score](moving-high-score.json): a controlled high source loss did not stop flight. The original reference was restored later, but measured contact did not reactivate.
- [Separate pre-solver low loss](pre-low.json): even before the first physics integration after that controlled near-gear loss, the pilot retained its last state and the last rendered canvas stayed intact.
- [Six dispatch-source epochs](dispatch-custody.json): actual delayed fetch / early trusted Begin, same-route reentry and original spawn, ready → Help → fresh authorization, synthetic Begin, Map → cancellation → replacement source, departure switch and reselection. No stale authorization.
- Each of [an explicit stock comparison](veto-explicit.json), [an otherwise-normalized Wood token](veto-stripped.json) and [another ordinary departure](veto-other.json) ran with no shoulder request.
- The [separate older real-LOD test](../physical/) concerns the actual 112→56→fresh 112 selector. That transition was controlled rather than flown. Neither these controlled losses nor these independent gear fixtures are a claim to have sampled every possible in-flight failure on all hardware.

### Reproduce

Use the matching source revision, Node 24, the checkout’s `npm ci` dependencies, a Chromium/Playwright installation and Python 3 with Pillow and NumPy. Install SciPy and pyproj too for the independent geometric replay. Set `PEI_CHROME` if the system/browser path is not discoverable. There is no external network dependence during the simulation; it serves the checkout's stock assets on localhost.

```sh
T=tools/art/kings-field-shoulder
W="$(mktemp -d)"
G="$(mktemp -d)"
python3 "$T/standard/prepare.py" "$W" --repo "$PWD"
python3 "$T/restore.py" "$G"
python3 "$W/qa/serve.py" --port 4805
# From a second terminal, choose fresh output directories.
python3 "$W/qa/warm.py" http://127.0.0.1:4805 post-low "$W/low"
python3 "$W/qa/warm.py" http://127.0.0.1:4805 high "$W/high"
python3 "$W/qa/preloss.py" http://127.0.0.1:4805 "$W/pre"
for case in dispatch explicit stripped other; do
  python3 "$W/qa/dispatch.py" http://127.0.0.1:4805 "$case" "$W/$case"
done
python3 "$T/standard/score.py" "$W/low" "$G"
python3 "$T/standard/score.py" "$W/high" "$G"
python3 "$T/standard/height-cap.py" "$G" "$PWD"
```

Runs save full original PNGs locally; the project retains compact receipts rather than megabytes of duplicate framebuffers. Light and simulation time can vary on different machines. The scorer checks the actual pixels, affected region, source holder, geometric difference and rollback rather than requiring another machine to reproduce one screenshot hash.
