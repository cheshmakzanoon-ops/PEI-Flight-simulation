# Therese Mair House | studio views

These four separate browser renders show the [detached interpretive model](../)
under staged sunlight, not in PEI Flight Sim. A [factual heritage record](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=11204)
describes the shop and the dwelling but does not supply this geometry,
finish, historic paint, or dimensions. This is original art, not a
photogrammetric texture or a current-condition photo.

![Three-quarter view of the modeled shop and dwelling](evidence/corner.png)

- [Storefront and real corner cornice](evidence/shop.png)
- [Dwelling bay and hooded entrance](evidence/dwelling.png)
- [Gable returns and bracket geometry](evidence/eaves.png)
- [Portable model](../mair-exterior.glb)
- [Native WebGL render receipt](evidence/receipt.json)

The renderer captured four actual 1600 × 1000 images at four samples per
pixel, with no observed shader or WebGL errors. Shadows emphasize the
physical pane recess and separate storefront/residential masses. Surfaces
are still restrained study finishes: roof variation, physically realistic
glazing, detailed seams, and ground setting are open. No installation,
ground contact, scale validation, or map placement is implied. The
studio settings are not a frame-rate benchmark.

From the project root with locked dependencies, run the detached studio:
```sh
node_modules/.bin/vite tools/art/therese-mair-corner/studio --config tools/art/therese-mair-corner/studio/vite.config.mts --host 127.0.0.1
```
Use a 1600 × 1000 content viewport at DPR 1. Views are selected with
`?view=corner`, `?view=shop`, `?view=dwelling` or `?view=eaves`. To rebuild
the studio, use the same command with `build` before the folder and omit
`--host 127.0.0.1`. The local capture tool requires Python with Playwright
and Pillow, and explicit `PEI_CHROME` to a WebGL-capable Chromium
executable. No preview is published to a hosting service.

A [later material-only comparison](../finish/) tests a weathered roof
finish and restrained illustrative glazing on the same model. The
studio above, portable model and player did not change.

A [separate historical roof analysis](../historical-roofs/) fits two
distinct local pitched fields in the original 2020 point cloud. It does
not prove how the studio model or its neighbor should be seated.
