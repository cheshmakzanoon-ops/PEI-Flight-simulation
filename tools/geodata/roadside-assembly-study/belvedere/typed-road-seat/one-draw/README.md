# One-draw Belvedere road buffer assembly

The per-tile original stock road has 37,260 vertices. The assembled
Float32 position, normal, color and normalized Int8 roadSurface buffers
keep those exact original bytes as their prefix and append the detached
prototype's 150 rows. A single Uint16 index buffer references 37,362
vertices, placing the 50 new triangles where the original 16 triangles
were scheduled and leaving all other triangle order unchanged. This is a
detached buffer contract, not an installed geometry or proven live render.

The packet is for the literal non-crossings Scenery observer ABI only.
Ordinary Standard can bind a separate mapped crossing slot and does not
use this four-lane layout as-is. The original geometry and material are not
updated by either script, and all runtime, optional features and rendering
modes remain unchanged. No CPU or GPU benchmark is implied by the planned
single draw.

## Reproduce

Run the parent replay first. From this directory:

    bash ../replay/replay.sh REPO_ROOT NEW_SOURCE_WORK_DIRECTORY
    bash test-detached.sh NEW_SOURCE_WORK_DIRECTORY NEW_TEST_OUTPUT_DIRECTORY

The second script verifies that two independent combinations give identical
buffers and the exact pinned manifest, and rejects a corrupted stock lane
before creating any submitted packet. All geometry remains local and tests
do not open a browser. See the parent for survey and licensing limits.
For upcoming changes on the physical street, see
[the dated present-day source distinction](BELVEDERE-PRESENT-DAY-SOURCE.md).
