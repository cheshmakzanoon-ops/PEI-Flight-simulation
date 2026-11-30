# Kensington | In-flight neutral road and verge verification

In one native 1200×760 Scenery flight, the original, zero-gain road,
zero-gain verge, and restored frames were byte-for-byte identical. All
four preserved the recorded 178 actual commands and the original alpha.
No visible new street material was enabled.

The [independent evidence](evidence/STREET-V6-NATIVE-INDEPENDENT.json)
verified the actual inactive aggregate binding on the old road and the
native matrices. The road's stock shader does not need a directly linked
camera-position uniform; the observer instead derives the eye from the
actual uploaded view matrix. The terrain still requires its active
camera-position uniform. Original resource requests also completed.

The previous observer [stopped safely](evidence/PREVIOUS-CAMERA-UNIFORM-HOLD.json)
when it expected the unused road uniform. It was neither a material test
nor an approved result. The new neutral result is an in-context diagnostic,
not permission to turn on effects in a different session, benchmark
hardware, alter road grades, or publish a playable build.
