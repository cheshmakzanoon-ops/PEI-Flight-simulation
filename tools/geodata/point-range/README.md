# Exact byte ranges for bounded elevation validation

Historical point-cloud checks use a fixed combined body cap. On one
[western field audit](../../../data/west-grassland-relief/validation-hold.json) the validation completed seven of eight frozen
windows before a decoder asked for another full 64 KiB range. The checker
stopped without scoring partial evidence. This does **not** tell us whether
that terrain met the error threshold.

`bounded_reader.py` is an offline utility for the **next** separately
registered cohort. It can combine exact overlapping or adjacent octree-node
ranges without fetching the spaces between them. After a decoder has read a
byte, its in-memory cache serves subsequent overlaps without requesting them
again. All readers of a fold can share one budget. A read which won't fit
fails before that read contacts its source. A failed transport is never
refunded on the assumption that no bytes reached the client.

This utility does not choose a source, implement HTTP, read points at import,
or change the simulator. Validate ETag, immutable object size, Content-Range,
HTTP 206 and the exact response length in the caller. Charge authentication
body bytes to the same cap. An already authenticated and charged prefix can
be passed in to avoid reading it twice. Inspect the published file's local
hierarchy and total authenticated header bytes plus the union of requested
point-node intervals before exposing or scoring **any** held observations.
If a source needs more than the fixed total, report an incomplete check.

Test with synthetic byte fixtures only:

```sh
cd tools/geodata/point-range
python3 -B -m unittest -v
```
