# Wood Islands | one-cell render-only sky closure

The [stock diagnosis](README.md) found sky visible between the old sloping
ground and sea. This separate trial adds a small old-shaded curtain **behind**
every existing opaque scene draw, just after the original sky. It does not
write or test depth. It does not move the old curtain, reclassify the coast,
change terrain or water elevation, or correct player contact.

![Unchanged stock on the left; exact same flight moment with the proposed narrow sky backstop on the right](actual-shore-before-after-1x.png)

This unscaled matched view was captured after an ordinary trusted launch at
278.426 m of neutral flight. The former bright white slit is largely gone.
The chunky old bank, coastline and broad water appearance are not remade.

The candidate is tied to the unchanged 2021 signed Cover cell [2779,2697],
with 32 fixed horizontal intervals along its exact bilinear zero. The
vertical extent comes from the actual old regular terrain and sea planes.
Only those original data are used. The analytic **pre-packing** plan-chord
bound is about 1.43 mm; that bound is not an accuracy claim for the Float32
packing, a real coast, or survey.

- **677 → 61 native sky samples** at the first frame. Exactly 616 old sky
  samples become the new curtain, and no fully sky pixel remains in that
  narrow slit. Every original land, sea and stock curtain role count, alpha,
  and every exterior pixel is unchanged. There are 177 changed RGB pixels.
- Existing blended draws had 11 real first-view negative aperture queries.
  The old draw list and clearing sequence are unchanged.
- At 333.013 m, the entire packed candidate lies to the left of the actual
  linked camera's clip limit; the view and candidate-only probes equal stock.
  No blended-overlap premise is needed for a fully clipped geometry.
- At 643.785 m, the whole packed candidate is behind camera (max W
  −184.550) and all 21 native images are byte-identical to stock.

A separate earlier broad rejection remains valid: an unrelated old blended
draw touched the large diagnostic aperture in the second view. The current
control permits skipping that query only when the new component has no
projected sample, with exact original output required. The native q2 result
does not allow a broader scene or a default activation. Protect source
ownership, ordered draw compatibility and fallbacks before public use.

[Trial plan](closure-prelock.json) · [Exact receipt](closure-receipt.json) ·
[Independent scorer](score-wood-underlay.py). The scorer expects a retained raw
capture bundle and the trial plan; raw native control buffers are not bundled.
The retained [packed test positions](one-cell-closure-packed.f32) are original
derived coordinates, not an authoritative new shoreline.

The [same-frame Standard renderer replay](standard-option-v2/) later verified
the actual opt-in prototype's native draw and unaffected old receivers.
The tested prototype is not yet a playable release. The rollout must still
prove compatibility and isolate the work from default scenery loading.

The seam treatment does not remake the old upright bank. The later
[matched NRCan elevation profiles](../../../tools/geodata/wood-islands-bank-profiles/)
show the dated ground rising farther inland, with a several-metre
difference under the old wall. The original geometry and water mask
cannot be replaced independently near the edge.
