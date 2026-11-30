# Reproduce the detached mapped facade role census

Use GDAL/OGR with GEOS, Python 3 with its GDAL bindings, and Node 22.12+
for the reader test. Point MAP at the exact dated PEI OSM extract. Do not
approximate a different map extract or remap features if it is unavailable.

```sh
mkdir -p "$work"
OGR_INTERLEAVED_READING=YES ogr2ogr -f GPKG "$work/buildings.gpkg" "$MAP" \
  -dialect SQLite \
  -sql "SELECT osm_id,osm_way_id,building,geometry FROM multipolygons WHERE building IS NOT NULL AND building <> 'no'" \
  -nln roles
python3 tools/geodata/facade-candidates/building-before-join.py "$work" . "$MAP"
python3 tools/geodata/facade-candidates/reverse-old-owners.py "$work" .
python3 tools/geodata/facade-candidates/pack-role-census.py . "$work"
cmp "$work/role-census.bin" data/odbl/facade-candidates/role-census.bin
node --experimental-strip-types --test tools/geodata/facade-candidates/facade-roles.test.mjs
```

The staging gate requires a mutual overlap of at least 90%, intersection
over union of at least 84%, metric centroid separation no greater than 1.4 m,
and no material original/mapper ownership competition. Broad height and area
screens keep obvious wrong-envelope material roles out. The packed bytes
carry the exact original chunk hashes and sorted feature roles but no current
finish, measured fenestration, or alternate playable artwork. The reader
validates fixed source stamps, exact caller-owned signature, bounded allocs,
and exact native chunk role context before providing any lookup.
