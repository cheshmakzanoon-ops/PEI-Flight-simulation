# Heritage Quad ground and entrance · detached study

![Mapped paths and interpreted Dalton Hall entry in the Quad studio](mapped-quad.webp)

This original Three.js studio places the Heritage Quad approach around Dalton
Hall, Charlottetown, without changing the playable simulator. It is not a flight
frame, current site survey, complete campus model or a photoreal claim. The
[playable optional roof](../../../../docs/qa/dalton-campus-roof-preview.md)
does **not** include this scene or the separate façade.

## Measured terrain and mapped approach

The 95×88 native 1 m terrain shares its exact edge heights with an optional
unsurveyed outer surround. It uses the original NRCan vertical datum.
Four mapped OpenStreetMap footways are draped onto the same ground triangles.
Their interpreted 266.0 m² surface is separated by about 5 cm for rendering;
this is not a measured pavement height. The source stair run is 3.94 m in
plan. Its risers, rails, landing and width are modeled from campus reference
views, not LiDAR or map dimensions. The underlying measured building roof
and lower wall toes stay as before. No source photographs are included.

Original and adapted walkway data are in the
[Heritage Quad ODbL subset](../../../../data/odbl/dalton-heritage-quad/README.md).
Terrain: Natural Resources Canada [CanElevation 1 m HRDEM Mosaic](https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b).
Contains information licensed under the
[Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
The independent source images and layout are described in the
[parent exterior study](../README.md).

## Optional studio context

![Interpreted foliage and studio sky fill, not surveyed individual trees](authored-canopy-context.webp)

Four fitted historic canopy peaks suggest modeled crowns. They are not
a count or survey of present trunks or species. The taper and branch joins
are original meshes, and foliage uses the simulator’s existing canopy atlas.
Optional sky fill uses the repository’s existing CC0 sky asset:
[Greg Zaal and Jarod Guest, Poly Haven](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky).
It changes the whole studio lighting, not real PEI weather or a glass-only
effect. Procedural shaded brick and slate relief are illustrative.

## Open locally

From the repository root with the pinned dependencies installed:

```sh
npx vite tools/art/dalton-hall/quad --host 127.0.0.1
```

Use `?stage=anchored&light=directional` for the clear path and entry,
or `?stage=canopy&light=directional&equirect` for the optional fuller
studio context. `?stage=survey` retains the earlier authored stairs over
the same ground for comparison. The original output hashes and data bounds
are in [evidence.json](evidence.json).

For direct source verification, run `python3 tools/art/dalton-hall/quad/replay-survey.py`
with Python GDAL and access to NRCan’s public data. Add `--osm PATH` to
recheck the exact five local ways against the pinned archive described above.
