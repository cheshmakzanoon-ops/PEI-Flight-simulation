# Paul’s Bluff · Wrights Front Range

From the **Paul’s Bluff · Wrights Front Range** departure, look toward the
higher land to the right. This is the short timber lighthouse outside the
village, not the red-lantern [Victoria Seaport Museum](victoria-seaport.md).
This scene is virtual sightseeing, not a navigational light or access guide.

## What the source supports

- [Parks Canada’s designation](https://www.pc.gc.ca/apps/dfhd/page_hl_eng.aspx?id=17693)
  gives the square, tapered 3.7 m timber structure, the red pyramid roof,
  its covered doorway, one high seaward window, and the chimney-like smoke
  head. The 2024 Fisheries and Oceans Canada face photograph informed the
  original door, window proportions, low canopy and gray trim. It does
  not ship as a texture. No beacon or glass emission is modeled.
- A source inspection of the [2020 Prince Edward Island airborne scan](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947)
  resolves the placement. The registered roof is 4.24 m from the coordinate
  listed by the [PEI Lighthouse Society](https://peilighthousesociety.ca/index.php/lighthouses/range-lights/78-wright-s-front-range-light).
  There is a separate, wider cluster nearby, but the small 2.4 × 2.1 m
  cluster matches the isolated pale structure in the
  [2020 provincial orthophoto](https://www.princeedwardisland.ca/en/feature/orthophoto-map-comparison).
  The [alternate guide coordinate](https://lighthousefriends.com/light.asp?ID=973)
  lies 71.2 m away and its raw 15 m neighbourhood has no candidate high
  return. The measured plateau agrees across 14 fit and 25 held observations
  (source median Z 8.790 m / 8.783 m).
- Height is interpreted from the heritage description, not forced to match
  the old scan’s absolute height above its separate local datum. The 3.69 m
  authored model meets the game’s existing terrain without changing it.
  ESE orientation is an interpretation of the outward-looking face in
  the register photo, not a surveyed bearing. Trim, paint, wall detail,
  and roof seam placement are original art.

Ground contacts, roads, terrain, other buildings, and the coastline are
unchanged. The ordinary model adds one opaque submission: 220 triangles
nearby and 108 at distance, with no image texture. The scene uses only an
already active signed regular ground tile and the local unchanged building
catalog; an unsupported source does not load a second tower or replace
existing terrain.

## Reproduce the source registration

Prepare Python with NumPy, SciPy, laspy, lazrs, and pyproj. In a separate
writable directory, acquire the original Open Government Licence source
and run the checked two-way pulse split. No original point cloud or photograph
is distributed with the project.

```sh
curl -fL 'https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_361000_683000.copc.laz' \\
  -o 361000_683000.copc.laz
python /path/to/repo/tools/geodata/wrights-front/locate.py .
```

The signed stock seat is separate from the height fit. All four rotated
corners occupy the same active N112 triangle, with game ground
1.955–2.128 m over the whole footprint and a signed coast-distance
minimum of 21.05 m. The image service viewed for cross-checking was the
province's dated 2020 aerial (GeoREACH ArcGIS level 18); none of its
pixels are in the release.

## Check it in the sim

![Matched Chase frames showing the Wrights tower at its actual registered position on the bluff](wrights-front-bluff.webp)

The two normal moving Chase views change 279 and 652 pixels, all belonging
to the independently marked opaque tower. Restoring the original draw
reproduces the matched frame byte-for-byte. Source draw order, exterior
RGB and rendered alpha do not change. These magnified crops show one new
architectural asset rather than a photographic replacement for the bluff.

With Python Playwright, Pillow, NumPy and Chromium:

```sh
python tools/qa/wrights-front/replay.py --out /tmp/pei-wrights-check \\
  --chromium /path/to/chromium
```

## Grounded lighting

![Matched Chase crops of the tower casting onto the existing bluff](wrights-front-sun-shadow.webp)

The tower casts a small ground shadow in the game’s existing sunlight
direction. The renderer projects the authored geometry onto the active
sloping terrain face, takes its conservative convex outline and feathers
the outer 11 cm. A narrow keep-out at the footing leaves the original
building paint untouched. The tower stays visible without the cast if the
terrain owner, slope, coast, or sun cannot be verified.

Two separately loaded ordinary flight views change **65** and **182**
ground pixels. Both retain every marked tower pixel, including its
partially covered edges, and restore the original frame byte-for-byte.
The cast adds one local translucent draw and 24 triangles without changing
terrain depth, collision, roads, or coast geometry. Add **--shadow** to
the replay command to reproduce the ground-shadow comparison.
