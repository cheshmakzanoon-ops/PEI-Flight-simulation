# Belvedere Avenue road fit | detached prototype

This is a reversible prototype for one 209.53 m virtual road stretch in
Charlottetown. The current renderer's source positions sit above the modeled
ground. The prototype lowers the already-rendered eight road quads by up
to 0.593 m in the center and blends back to exactly unchanged original ends
over 24 m at each end. It is not a real grade survey or evidence of an
existing curb, sidewalk width, crossing or driveway. It changes neither
terrain nor road vertices outside the modeled patch.

The detached geometry has 150 vertices (50 triangles), with 32-bit modeled
positions and physically derived surface normals, the original interpolated
vertex-color lane and pavement style, and the separately reproduced unsigned
byte mapped-crossing lane with all local zero entries. The original tile
position payload pins the exact removable span [12750,12798). The complement
preserves all 37,212 unrelated rows in source order. No live shader,
streaming feature, activation flag, asset host or player is changed here.
The old mode can use a mapped crossing material; its actual linked native
slot and all other owners must still be proved before considering an
integrated footway or pavement preview.

## Check and reproduce

Run the test replay with Node and the repository dependencies installed and
NumPy available in Python:

    bash replay/replay.sh REPO_ROOT NEW_OUTPUT_DIRECTORY

It independently regenerates the old q1,5 road and N112 terrain payloads,
reproduces the historical contact recipe, and compares the typed detached road
buffers byte-for-byte. The full unchanged old mesh and the regenerated
complete old element complement are not published as new assets. The
late fixed sample and the two earlier camera placements were frozen in the
separate **perpendicular** CPU route before the new proof. The preceding
parallel approach failed the entry/exit geometry constraints and is not
inherited. CPU projected visibility is not native pixel, optical or
performance evidence. A fresh original-only capture is required first,
followed by matched old/neutral/fitted/repeated/restored visual tests before
any decision to include it in a playtest.

Original historical basemap data from NRCan and Statistics Canada under the
Open Government Licence, Canada. OpenStreetMap side tags are separately
sourced © OpenStreetMap contributors under ODbL. A tag is not a survey or
permission to paint a path across a junction.

The independent signed-floor replay checked all 16 old faces and all 50
candidate faces against the exact current CPU N112 triangle set. The original
model's road clears that floor by 0.159–0.655 m. Core new faces track the
unchanged floor at approximately +0.062 m; the fixed ends intentionally join
back to the old grade. No continuous derivative claim is made at the taper.
Float32 quantization moves added vertices by up to 0.122 mm in plan;
the original/candidate modeled plan has an approximately 0.0053 m²
symmetric difference after Float32 quantization over about 2,010 m².
Ten zero-weight signed height samples remain exact. New normals follow the
actual submitted triangles, not an inherited vertical average. Some
interpolated lateral codes move by less than half one Int8 step; none
changes the mapped paved road flag.

The physical audit was made against the four essential shape/style lanes.
The separate **CROSSING-SLOT-DETACHED.json** record reproduces the fifth
candidate Uint8 lane for the mapped crossing shader's ABI, without changing
its original material or enrolling this candidate in any actual renderer.
