# Exact sparse stock-bank roles

This is an engineering comparison, not a new playable bank or an art
sign-off. The first detached version assigned a flag and arc length in
new geometry attributes. The sparse version keeps the literal original
nonindexed mesh and derives those same values for precisely 42 vertices
from their authenticated `gl_VertexID` and metre stations. It needs no
duplicate position, UV, or role arrays for the old 8,370-vertex draw.
That avoids 209,250 bytes per copy of those proposed attribute buffers;
it is not an elapsed-time or total memory measurement.

The simultaneously tested colors also filter the high-frequency clod
contribution according to the projected footprint. In the same actual
Chase frame the two mask palettes were byte-identical between sparse
and dense implementations, while their fitted colors properly differ
because of that filtering. The original material's P/UV, draw order,
protected faces, alpha, water and existing terrain were traversed
unchanged. A separate aperiodic aesthetic treatment is still needed;
a data-encoding optimization does not repair an implausible surface.
The original visible sky seam is outside this work.

Build both native alternatives using the
[detached preparation tool](../prepare.sh) with `--sparse`. The same
ordinary route, two poses, archived mesh pins and local capture commands
apply. Do not generalize the sparse ordinal bounds to an indexed,
multi-draw, reordered or shared coast receiver.
