# Wood Islands | sunlight at the ferry waterline

**Native optical test passed. The ferry is not on the playable map.** The
[previous trial](../in-flight-proof/) rendered the original closed MV
Confederation exterior but allowed bright sea glitter to run uninterrupted
to its hull. This trial takes light out of the existing sun glints only
where the above-water steel is between sun and sea. It adds no shadow decal,
new waves, wake, new water colour or change to the flight model.

**Left: unchanged direct sun. Right: hull blocks part of that direct sun.**
These are unscaled, lossless crops from the same simulator frame, not artist
illustrations or separate camera fits.

![Matched first low flight view of the original ferry at sea](flight-1-1x.webp)

![Matched second low flight view of the same ferry](flight-2-1x.webp)

### What changed

The study clips the original closed hull at the stock sea surface and
projects its above-water triangles along the real fixed world sun direction.
The [footprint](source-footprint.json) is relative to the same illustrative
static ship pose in both images. The [TypeScript shader adapter](direct-glint.ts)
reduces only the old additive direct glitter term, by at most 62%. A 22 mm
inward reserve and screen-footprint filtering at its edge keep the support
inside the projected steel. The “original” comparison already has the same
ferry; it is not a comparison against an empty ocean. The material is not
imported by the game. Nothing here locates a berth, sets a tide, or models
a moving or operating ferry.

### What the capture measured

The instrumented copy of the real Three.js r187 simulator uses its ordinary
Wood Islands departure and Chase camera. After the normal Begin-flight
action the unchanged aircraft flew through three predeclared distance
bands. At each accepted frame, native captures used the same model, view,
projection and four-sample 1200 × 760 RGBA8/D24 target.

| Travel | Pixels in guarded hull projection, all originally 4/4 sea | Pixels with 4/4 glint support | Pixels with changed RGB | Pure-support pixels changing by >2 codes |
|---|---:|---:|---:|---:|
| 10.682 m | 15,367 | 3,455 | 3,296 | 2,717 |
| 34.297 m | 22,484 | 5,328 | 5,171 | 4,561 |

Independent two-colour markers recovered 0–4 visible samples per pixel.
Old water coverage equals water remaining plus the ship. Active and
unmodified water coverage match everywhere. No exterior pixel or alpha
changed; disabling and restoring the treatment returned the original
image exactly. At 643.785 m the whole ship and its projected cast were
behind the camera. All **20** submitted-frame images were byte-identical,
including the still-active treatment. This is not a direct read of
individual multisample depths.

A second check inverts each genuine camera. Every changed native pixel
centre independently ray-hits the original steel from the sea toward the
sun in 3D (3,296/3,296 and 5,171/5,171). That is an independent geometric
check at pixel centres, not an assumption about hardware sample locations.

The contact reads better at these angles, but the waterline still looks
too sharp for a finished installation. The illustrative position, hull
motion and interaction with waves have not been qualified. Do not enlarge
the shadow or add a white waterline to disguise this limit.

### Replay the evidence

From a checkout with the repository's Node and Three.js dependencies,
Python 3, NumPy and Pillow installed:

```sh
a=tools/art/mv-confederation-exterior/direct-glint-flight
(cd "$a" && sha256sum -c SHA256SUMS)
node --experimental-transform-types "$a/../stock-water/position-packet.mjs" |
  python3 "$a/verify-crops.py"
```

This checks both losslessly stored halves against the captured RGB hashes,
counts every changed pixel, and recomputes its sun ray against the original
closed ship. [Camera matrices, source hashes and late-frame identity](capture.json)
and the [full-frame score](native-score.json) are archived separately.
The renderer's raw full-size marker buffers and linked programs are not
redistributed. With the retained raw witness one can rerun
`python3 "$a/score-native.py" /path/to/raw/receipt.json "$a/trial-plan.json"`
and compare the output to the archived native score. No game service or
network connection is needed for the compact replay.
