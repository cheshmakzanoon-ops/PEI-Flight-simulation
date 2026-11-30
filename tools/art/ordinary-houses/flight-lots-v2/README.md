# Kensington | Revised ordinary-house flyby

The [first test](../flight-lots/) kept the original geometry and renderer
around the buildings but left the revised walls far too blank. This version
uses 18 modeled window openings of different widths, paired sash, visible
trim, aligned levels around the corner and two restrained original finishes.
It keeps the exact three old wall slots, both footprints and both roofs.

- [Earlier flight angle, same-camera 1× crops](evidence/d190-matched-detail.png)
- [Closer angle, same-camera 1× crops](evidence/d235-matched-detail.png)
- [Independent scope check](evidence/ORDINARY-LOTS-V2-NATIVE-INDEPENDENT.json) /
  [native record](evidence/NATIVE.json)

The private simulator changed no pixels outside the three projected wall
supports and restored the original frame exactly in both tests. The optical
revision cost one recorded draw and 288 additional triangles in this setup.
The windows and thinner trim now read at 1×. The old roofs and untouched
return are still obvious, and the new materials remain illustrative rather
than photoreal. The two images are not photos or surveys of real premises.

This source is archived for a separate optional integration review. It
does not install anything in the downloadable playtest or public simulator.
