# Replay the Kings crossing source review
Reuse the exact November archive used by the [original replay](../README.md), pins and public attribution unchanged. Store the original as `prince-edward-island-261101.osm.pbf` in a fresh scratch folder. With the normal repository dependencies, GDAL/OGR and NumPy installed, run from the repository root:

```sh
/usr/bin/python3 -B tools/geodata/mapped-crossings/replay.py "$SCRATCH/prince-edward-island-261101.osm.pbf" "$SCRATCH/baseline-replay"
/usr/bin/python3 -B tools/geodata/mapped-crossings/kings-source-review/check-area-roles.py "$SCRATCH" tools/geodata/mapped-crossings/kings-source-review "$PWD" > "$SCRATCH/kings-area-result.json"
cmp "$SCRATCH/kings-area-result.json" docs/qa/kings-crossing-source/source-result.json
```

The original three circles were selected without reading their crossing records. The independent checklist distinguishes missing source identifiers from actual road-geometry rejections. Other city rows are data discovery only, not a new candidate or material.
