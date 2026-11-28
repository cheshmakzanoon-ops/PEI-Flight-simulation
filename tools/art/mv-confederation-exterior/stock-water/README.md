# Stock water behind a hypothetical ferry

This trial did not render the ferry or enable a new water stage. It identifies
which underlying pixels are the existing ocean using the ordinary Wood Islands
virtual departure, unchanged Chase camera, and original log-depth renderer.
The fixed trial pose is an artistic virtual point at sea, not an operator
track, berth, current draft, real tide, or a navigation instruction.

The first two true flight views at +14.055 m and +32.048 m used a predeclared
pixel rectangle. The unchanged water draw was observed twice, at the same
simulation instant, using two literal RGB marks. Both frames resolve only
integer samples and preserve alpha and exact neutral restoration. The entire
large rectangle fails the conservative first-hit gate: 300 and 880 pixels
respectively are not wholly old ocean. **Keep this broad trial on hold.**

The fixed originally authored closed model's proposed body is more tightly
bounded than the rectangle. Using its full 32,316 literal F32 vertices and
the two actual linked native camera matrices, an independent conservative
projection found 27,470 and 33,220 possible body pixels at a half-pixel
guard. All are fully old tagged water. Even an 8.505 px edge expansion
has zero non-full water pixels (37,770 and 44,256 possible pixels). This
separate analysis uses every original geometry triangle, not a rectangle
chosen from the captured image. At the actual +641.532 m control, the
full proposed body projects behind the camera and all five old frames
are byte-identical. It does not prove an actual subject can replace the
corresponding samples with opaque, correctly lit art.

- [Broad stock receipt](original-ocean-receipt.json)
- [Projected closed body proof](closed-footprint-check.json)
- [Predeclared scope](field-plan.json)

The optional projection checker can replay the last analysis against a
retained original capture bundle with per-file bytes. Its full frames are
not redistributed here:

```sh
d=tools/art/mv-confederation-exterior/stock-water
node --experimental-transform-types "$d/position-packet.mjs" |
  python3 "$d/verify-closed-footprint.py" /path/to/retained/receipt.json
```

No gameplay, new coordinates, water, foam, reflection, terrain physics,
landmarks, walls, or source packs change. A separate on/off probe would
need to prove conservation of the original water's 0–4 native samples
under the exact physical body, including any actual old blended peers.
