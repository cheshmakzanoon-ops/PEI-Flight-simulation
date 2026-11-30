# Green Bay · original road in a real stock flight

The original standard chase camera flew the **Queens County · inland meadow pass** once in the cloud WebGL renderer. No special camera, scripted aircraft commands, ground reshaping, shader marking or replacement road was enabled. Dispatch used the original place and the real Begin button. The verifier sampled the first natural advancing frame in each fixed interval.

| Interval from dispatch | Actual distance | Virtual ground clearance |
| --- | ---: | ---: |
| Approach 638–646 m | 640.870 m | 48.843 m |
| Close 718–726 m | 722.468 m | 42.997 m |
| Exit 820–828 m | 823.280 m | 34.658 m |

The default 1080 × 700, 4× antialiased, 24-bit-depth surface drew the original
5,400-vertex road batch and the unchanged indexed N112 receiver. All original
road buffer bytes (including signed normalized Int8 edge/material values)
matched independent CPU reconstruction. The exact registered ground planes
also matched; the remainder was independently replayed with the original
N/E/S/W stitch signature. Local aircraft, vegetation, road material and
neighbouring tiles remained on their original paths. The renderer saw no
errors; all archived canvas pixels are opaque.

Using the actual camera matrices, the old selected road falls outside the
view at exit even if every target point is conservatively allowed to move
±1.10 m vertically. The two earlier images show the original road context,
but occlusion and mixed antialias samples prevent calling the geometric
pixel counts exact selected-surface visibility. The source flight is not
proof of a changed road appearance, candidate activation, speed,
streaming safety or a driver-level frame-rate improvement.

[Original flight receipt and raw fingerprints](evidence/receipt.json) ·
[Independent frame-by-frame check](evidence/NATIVE-CONTEXT.json) ·
[Active terrain rim proof](evidence/NATIVE-GROUND-RIM.json) ·
[Separate road geometry study](../../art/green-bay-road-seat/)

The frozen source uses an uninstalled observation patch and the included
capture driver. On a disposable checkout with the Q691 or Q692 player code,
apply the patch only there. The supplied Vite configuration excludes copying
public files for this local build; link the three original public paths
back into the compiled output. No application entry imports these tools.

```sh
git apply /path/to/stock-scout.patch
cp /path/to/detached-vite.config.ts vite.config.ts
node_modules/.bin/tsc --noEmit && node_modules/.bin/vite build
ln -s ../public/world dist/world
ln -s ../public/art dist/art
ln -s ../public/wing.svg dist/wing.svg
python /path/to/capture.py --dist "$PWD/dist" --spec /path/to/STOCK-LOCK.json \
  --chromium /path/to/chrome-headless-shell --out /path/to/new-raw-receipt
```

The offline check requires the exact signed road emitter and assessment
intermediate from the separate study. The older unlaunched 960 m
proposal was held for the frozen minimum clearance; see
[the motion-only forecast](EXIT-FORECAST.json). This is a visual simulation,
not live aviation information.
