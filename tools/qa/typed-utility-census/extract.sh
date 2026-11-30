#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
test "$(sha256sum "$1" | cut -f1 -d' ')" = a194019961a640669474f9679a23a8fb9a7522d3ff08f0852e61c4d20d6d4bd7
test ! -e "$2"
OGR_INTERLEAVED_READING=YES ogr2ogr -f GPKG "$2" "$1" -oo CONFIG_FILE="$PWD/osmconf.ini" \
  multipolygons other_relations -where 'building IS NOT NULL OR building_part IS NOT NULL'
