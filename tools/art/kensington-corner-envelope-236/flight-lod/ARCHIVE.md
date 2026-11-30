# Flight-texture derivative

This asset keeps all 5,236 triangles and the 13 material definitions from
the Kensington studio model. It reduces the six texture dimensions for
ordinary flight distances. The GLB falls from 3.15 MB to 1.33 MB. The
estimated complete texture mip-chain storage falls from 35.33 MB to 8.83 MB.
These are calculated texture bytes, not hardware benchmarks.

Run `python3 restore-model.py` to restore the exact portable GLB from the two
checked archive parts. For source, CPU verification and expected optical
footprints, see [the technical notes](README.md). The full studio master is
unchanged. This package does not install the asset into the playable map.
