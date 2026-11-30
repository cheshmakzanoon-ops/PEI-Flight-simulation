# Belvedere #796 road join: isolated neutral result

Before the patch, an aperture between two adjacent rendered road sections
exposed the neutral terrain at three fixed views. The single upward-facing
typed triangle fills that local aperture in the same existing road draw.
It neither widens the road nor adds a curb or sidewalk.

| Fixed view | RGB pixels changed | Fully covered terrain pixels replaced | RGB changes outside one-triangle support |
| --- | ---: | ---: | ---: |
| Modeled camera 190 | 29 | 6 | 0 |
| Modeled camera 240 | 91 | 41 | 0 |
| Low lateral diagnostic | 131 | 59 | 0 |

Each view has actual fitted base, patch, repeat and restore captures.
Base/restore match the earlier bench byte-for-byte; patch/repeat also
match exactly. The same ground and road are still the only two real
draw calls, with 37,542 → 37,543 triangles including the entire neutral
floor. Selected weather, lighting, aerial imagery, stock gameplay and
tactile surface appearance are not measured. The join is not mounted in
the game. No frame-rate, road survey or province-wide effect is implied.

Use the paired low lateral PNGs for the clearest 1× evidence, then
inspect the modeled camera pairs. These are 1200×760 preserved actual
framebuffers, not old/new gameplay screenshots.
