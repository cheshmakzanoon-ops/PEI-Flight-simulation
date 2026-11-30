# Therese Mair House | roof and glazing finish study

[Original architectural model](../) · [Original studio](../studio/) ·
[Exact match receipt](evidence/receipt.json)

The original roof read as a single flat-color slab. This opt-in studio
comparison adds filtered laps, some low-frequency aging, and staggered
joints to the original roof slopes. The actual glazing backings remain
opaque and receive only a weak view-dependent response to an illustrative
sky. No actual roofing material, age, glass properties or reflection from
this site is asserted. There are no photo textures, additional geometry,
opacity changes or world placement. The existing portable GLB and the
player are unchanged.

| Same native camera | Original | Modeled roof and glazing |
| --- | --- | --- |
| Corner | [Before](evidence/corner-base.png) | [After](evidence/corner-wear-v2.png) |
| Eaves | [Before](evidence/eaves-base.png) | [After](evidence/eaves-wear-v2.png) |
| Shop | [Before](evidence/shop-base.png) | [After](evidence/shop-wear-v2.png) |

The eaves show the clearest change. Glazing remains a restrained
illustration, not a photoreal reflection, and the skin and thresholds are
unchanged. All three matched 1600 × 1000 native views retain the exact
old shape and alpha. Independent flat-color native masks of the two
visible modeled parts bound every changed RGB pixel, including at sampled
edges. The masks identify renderer roles, not real-world materials.

Build the detached comparison with the project’s locked dependencies:
```sh
node --experimental-transform-types --disable-warning=ExperimentalWarning --test tools/art/therese-mair-corner/finish/finish-v2.test.mjs
node_modules/.bin/vite build tools/art/therese-mair-corner/finish --config tools/art/therese-mair-corner/finish/vite.config.mts
```

The separate local capture tool requires Python with NumPy, Pillow and
Playwright and an explicit WebGL-capable `PEI_CHROME`. It produces no
uploads and does not open or change the main simulator. The compiled
studio is not a player build or a performance benchmark.
