# Offline mapped-crossing source and native-panel replay

Install the normal npm development dependencies from the lockfile. The source stage needs Python ≥3.11 with GDAL/OGR (including its OSM driver and GEOS) and NumPy. Supply the exact [dated PEI PBF](../../../data/odbl/mapped-crossings/README.md) yourself. From the project root:

```sh
/usr/bin/python3 tools/geodata/mapped-crossings/replay.py /data/prince-edward-island-261101.osm.pbf /tmp/empty-pei-crossing-replay
node --experimental-strip-types --test test/mapped-crossings.test.ts
```

Replay reads the original PBF and all full stock road/terrain/cover/building inputs, without a network request. It reconstructs OSM way membership from delta-encoded node IDs, instead of snapping independent labels based on proximity. It checks explicit tags, actual compatible road-plan intersections, actual overlapping road envelopes, shoreline interpolation support, nearby stock buildings, special profiles, site cohorts, shared native panels and the downstream historical hold. It then reconstructs the game’s actual Three.js road geometry: every accepted panel is identified uniquely from its original ordered four corners, with six native positions/normals retained. The data-role stamps and cumulative in-game GPU costs are independently recorded in [geometry.json](../../qa/mapped-crossings/geometry.json). Replays write only to the supplied empty scratch folder. No Google imagery, credentials, third-party requests or input PBF are needed to display crossing paint during gameplay.

Neither agreeing source records nor the numerical residual to a rendered road is a site survey. Read the [published limits and visible examples](../../../docs/qa/mapped-crossings.md) and [original source notices](../../../data/odbl/mapped-crossings/README.md).
