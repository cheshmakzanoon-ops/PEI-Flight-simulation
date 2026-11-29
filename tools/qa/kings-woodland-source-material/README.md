# Original Kings canopy source and failed branch-replacement feasibility

This offline study depends on the existing [Kings old-role capsule](../../../docs/qa/kings-woodland-old-roles/README.md), not a new camera, website, survey or graphics session. It replays the original procedural model and painter, not a candidate. There are no full raw screenshots or offscreen world outputs here.

Run from a complete checkout, including the public original canopy texture, using Python, Pillow, NumPy and SciPy:
```sh
python tools/qa/kings-woodland-source-material/replay.py
```
The byte-exact reference used Pillow 13.0.0 / libWebP 1.6.0. Differing encoding or library arithmetic must be reported, not silently accepted as proof that a new archive is identical. The wrapper verifies the exact original signed spatial endpoint arrays and per-pose input, works in a new temporary directory, and compares all outputs to their original hashes.

- The first program compares the original published texture with a fresh run of the original generator at all eight family/elevation views and records the source foliage and branch Float32 identities. Listed triangle totals are a hypothetical ceiling, **not** an in-game mesh.
- The second follows actual painter call order to derive procedural source classes. It conservatively accounts for the 384→256 Lanczos support and then uses an eight-native-texel reserve in both authored views. Its separate centerline projection is approximate (the original right-vector epsilon makes its carrier normal microscopically different from the nominal view ray); it establishes only prospective motion.
- The final material test uses exact original triangle-wise rational UV reconstruction, not that idealized centerline plane. On each *existing fully signed native pixel* it considers all four corners in both triangle charts, double precision and both unfused Float32 matrix associations, nonlinear texture clamp/Y flip, potential bilinear taps and a one-source-texel numerical reserve. Any-hit AABB eligibility is an optimistic upper bound within the declared source method; full-domain agreement is required for a conservative result. Eight texels is not a universal driver-anisotropy certificate.

See the [negative decision](../../../docs/qa/kings-woodland-source-material/README.md). This study establishes no actual species, compass orientation of a real tree, leaf exposure or vegetation change. It does not license a future foliage-only treatment without its own prior scope.
