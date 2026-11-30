# Maple Lane: physical shoulder overlay

**Engineering comparison passed. Not installed or made available to pilots.**
This is the mapped Maple Lane ground contact over a 71 m local street
section in the original Kensington Port camera. The old pavement retains
its full geometry, material and native commands, and the exact original
terrain remains rendered beneath the shoulder. Flight, ground collision,
roofs, all outside areas and the existing private town preview are unchanged.

A direct ground recut had [failed byte-neutrality](../native-recut-hold/).
The replacement contains only raised surface and hidden under-road
curtain triangles, not retessellated original terrain. It has 508
nonindexed triangles and costs one additional ordinary command in the
diagnostic scene. The closed physical clip was 4.2 mm, with independently
measured minimum true surface clearance of 4.026 mm after Float32
translation and at least 11.714 mm under the original paved deck.
There is no polygon offset or manufactured depth bias.

## Actual 1× evidence

The unchanged frame, actual mounted no-color/no-depth-write frame, and
restored frame are byte-identical. Each mounted trial adds exactly one
1524-vertex command; all 59 peer commands still appear in their original
relative order with signed slots, sampler state and native geometry. A
raised stock-color arm, a separately linked earth finish and its repeat
were taken in the same held real camera view. The final arm changed
15,536 RGB pixels, none in 26,054 conservatively interior paved pixels,
none outside the independently projected compact overlay aperture and
no alpha. The same physical shape uses ordinary GPU depth testing.

[Original and finish, unscaled](qa/native-1x.png) ·
[Independent aperture evidence](qa/terminal-optics.json) ·
[Native stage digest and commands](qa/native-digest.json)

**Art is held at this quality bar.** The road stays dominant and the
shoulder joins it without a conspicuous lifted lip. At actual 1×, the
finish is mostly muted brown-green gradation and reads too much like a
parallel band rather than convincing differentiated road-edge material.
The measured color counts are not an art pass, a hardware performance measurement,
an as-built current finish, or a whole-road rebuild. The near start is
clipped; only the in-frame length and far fade were inspectable.

## Replay notes

The archived private patch applies atop the documented local Kensington
V3 build, before the separate V4 material patch. It does not change
the repository default. The Python observer runs against separately
pinned exact source/build/asset and browser identities; a fresh physical
review is still required to go beyond stock and invisible control. The
private replay code does not include any live review grant, user session
or native framebuffer payload. QA scripts additionally require the
original archive and old geometry fixture used by the source study.
