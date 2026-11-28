# Wrought thistle | New Glasgow Christian Church

In February 2012, [Carter W. Jeffery photographed](https://peiheritagebuildings.blogspot.com/2012/02/new-glasgow-winter-wonderland-today.html)
both New Glasgow Christian Church and the small thistle above its steeple.
Two tiers of open iron scrolls support the flared leaves and flower. In this
interactive Three.js study, the left plate is the previous block-in and the
right is an original close interpretation at the **same scale and camera**.

![Previous and newly forged 2012 interpretations, same camera and scale](proof/paired-iron.webp)

## Explore the ironwork

Run `npm run dev` from the project root and open
`/tools/art/new-glasgow-church/forged-tower/`. Switch between the two models,
drag to orbit, and choose the front, three-quarter or whole-church view to
reset the camera. The inspector draws on input or resize, not a permanent
animation loop. [Three-quarter still](proof/paired-quarter.webp).

Each scroll now has flattened faces, narrow bevels and a tapered, bent-back
end. The upper leaves curve out before turning upward; their two edges have
different teeth, and their channel-shaped sections catch light from the side.
The flower is a single continuous shell. Raised, staggered bracts merge into a
dark cup under the oval head. Its iron grain is computed from local geometry;
the model contains no photographic pixels, tracing or baked lighting.

## What the reference supports

The source gives proportions, not a survey. Across three useful contrast cuts
of the dated frontal photograph, apparent width relative to the broad lower
scroll is **0.122–0.130 for the bud, 0.149–0.160 for the cup and 0.554–0.574
for the upper leaves**. In the authored front plane these ratios are **0.126,
0.151 and 0.571**. This is a loose shape check only: snow conceals part of the
iron, and a fourth, intentionally dark cut loses still more of the silhouette.
The source's broad left/right leaf reaches are slightly unequal, as are the
model's. The angles, thicknesses, surface finish and unseen reverse face are
artist interpretations, not measured facts. [Original width observations](proof/2012-gross-proportions.json) ·
[Model width calculation](proof/proportions.json).

The underlying church, socket position, original local apex and footprint are
unchanged. The [separate 2020 LiDAR evidence](../../../geodata/new-glasgow-church-source/)
records a tall cluster, not the identity or present dimensions of the finial.
The simulator still renders its existing building. This model is for close
inspection, **not** a registered scenery replacement or a flight-distance LOD.

## What was tested

- All **15,072** retained non-ornament position/normal/UV/material-role records
  remain identical. The 5,088 supporting socket, shaft, clasp and scroll
  triangles are also byte-stable across the foliage and flower refinements.
  Full study geometry goes from **6,376 to 17,104 triangles** in one opaque
  church draw. The studio floor is a separate draw; nothing loads in flight.
- All **25 closed forged parts** connect to the socket. Every one of the
  **18,120** unique uploaded edges is traversed once in each direction; all
  signed shell volumes are positive. A separate non-neighbour edge-through-
  triangle test found no strict same-shell crossings. It does not classify
  coplanar contacts or replace the separate intentional assembly-contact test.
  [Geometry check](proof/closed-iron.json) · [Crossing check](proof/strict-crossings.json).
- Three native four-sample GLES frames use the material and generated shaders
  from Three.js r187. The close front/quarter and full-church views changed
  **44,072 / 40,058 / 361** pixels; none changed outside the projected old/new
  ornament bounds. The attached pairs are lossless native-resolution crops,
  not enlarged distant frames. [Native receipt](proof/receipt.json).
- A [separate Chromium run](proof/browser-receipt.json) exercises the original
  and revised models, all three lenses, orbit, exact camera reset and the
  still-image link. No outside network request was needed.

### Reproduce

Use the repository's locked Node/Three.js installation, plus Python with NumPy,
Pillow and the existing Mesa EGL/GLES3 studio dependencies:

```sh
p=tools/art/new-glasgow-church/forged-tower
node --experimental-strip-types --test "$p/forged-finial.test.mjs"
w=$(mktemp -d)
for mode in old new; do
  node --experimental-strip-types "$p/close-packet.mjs" "$mode" > "$w/$mode.json"
  PYTHONDONTWRITEBYTECODE=1 python3 "$p/../studio-church.py" "$w/$mode" < "$w/$mode.json"
done
python3 "$p/score-self-crossings.py" "$w/new.json" --require-pass
python3 "$p/score-proportions.py" "$w/new.json"
python3 "$p/score-plates.py" "$w/old" "$w/new" "$w/old.json" "$w/new.json" "$w/comparison"
```

If you separately obtained the original 019 photograph from its publisher,
`score-reference-widths.py FILE` checks its exact digest and reports aggregate
widths (SciPy also needed). The original image is not distributed.
[Congregation history](https://ngcc.ca/ourroots/) · [Original study source notes](../SOURCES.json).
