# Reproduce the CPU audit
From the repository root with the locked project dependencies, Python 3, NumPy, SciPy and Pillow, plus Node 24:
```sh
python3 tools/qa/kings-foliage-lobe-transport/replay.py
```
Rebuilds the old source/pose check, preserves the failed oct16 encoding, regenerates all direction/lobe words and reruns the numerical/scope/Three.js upload-call tests in a fresh temporary directory. It checks every recorded JSON/binary digest, including the old projected endpoint corpus, *before* combining its results. Optional `--emit-table PATH` writes just the regenerated verified 1,110,016-byte private table and refuses to overwrite an existing file. The repository does not store the table, recorded camera images or any raw external survey. No GL, renderer, live route, external download or source mutation is involved.

The optional authored `contract/no-raster-probe.mts` describes a future fresh WebGL2 context data-only transform feedback witness; it has been strictly type-checked, **not** run. The package deliberately has no website route, auto-start or world integration. The engine-call recorder is not a native driver stub capable of drawing; it receives calls from the real source modules in the existing installed r187 package.

Repro environment verified: Node 24 / THREE r187; Linux / NumPy / SciPy / Pillow. Floating-point reference aggregates use the snapshot's numerical stack. Older stock evidence and its source-generator fingerprints live in `docs/qa/kings-woodland-source-material` and `docs/qa/kings-woodland-old-roles`. Do not replace their source/poses or drop a failed threshold when porting.
