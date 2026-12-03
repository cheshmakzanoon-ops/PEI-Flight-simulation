# Independent roof morphology sanity check, not a mesh producer

For one signed owner, consume already qualified, vegetation-screened,
same-acquisition interior roof points in the published source CRS only.
Input pack is immutable and must be supplier-hashed. Columns per row:
[X,Y,Z,spatialBlock] with explicit train and never-trained held sets.
No ground, façade paint, eave heights or date-current building claims.
Absolute Z fitting takes place in the acquisition coordinate system, not
the Three.js game altitude. Mesh integration needs independent datum and
exact original footprint provenance later.

Fit flat, single-plane, two-slope ridge and four-slope ridge/hip candidates.
Use only training data, weighted equally by signed spatial cell. Score
three predetermined folds (lexically sorted training block IDs modulo
three) before any held-point scoring. Choose lowest-order model unless
each added complexity improves the present simpler candidate's pooled
block p90 by both 15% and 0.035 m, then evaluate the chosen family once
on all original held blocks. No reranking by held residual and no
arbitrary cap shape. Plane/ridge/hip are simplified interior hypotheses,
not assertions of real dormers, roof sides or outer walls.

For a nonflat result require at least 40 train points, 24 held points,
six training blocks and four held blocks. Held p90 ≤0.20 m, median ≤0.09
m; must beat independently fitted training flat p90 by at least 20%
and 0.050 m and win at least 70% of held blocks by a strict positive
p90 margin. A two-slope ridge needs at least eight held samples by side;
a hip needs at least six under each of four active slope branches. All
simpler or mixed roof failures are HOLD pending other evidence. These
rules can select no models; no visual score, country/province coverage,
as-built optical-surface or publication follows from passing.

CLI uses separate files: run `author TRAIN.json` and seal its stdout
before enabling a read of the held JSON; `check FROZEN-AUTHOR.json HELD.json`
then scores only those frozen coefficients. Supplier spatial blocks must
never be reused between input phases. Do not use fixture synthetic cases
as stock or model evidence.
