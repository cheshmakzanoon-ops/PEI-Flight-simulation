# Wood Islands | a joined measured bank, before water replacement

**The dry shape joins the original ground, but the old cliff and water
cannot be replaced by this mesh alone.** This detached Three.js test
uses a broader 2020 survey window and the existing terrain faces,
compared in the same native flight camera and a separate oblique view.
The painterly neutral finish is diagnostic, not a material survey or
the final game shading.

![Old diagnostic scene and joined dry grade, same native flight camera and original sea and wall retained](evidence/joined-1x.webp)

## Geometry and transitions

The patch replaces 42 complete old ground cells inside the detached
scene. All **26 directed boundary edges** share the old ground's exact
Float32 endpoints; no new vertex hangs off a coarse exterior edge.
The remaining **75,012 old element words** are kept in their original
order. The wider mesh has 29,666 vertices and 59,304 triangles.
There are 9,342 fully weighted measured core vertices. Where the
dated source does not support interpolation, the old ground is
retained rather than invented. A separate normal blend reduces
faceting on only the proposed land; it falls to zero at the old
boundary. This does not prove continuous GPU subpixel coverage
or update road, building, vegetation or flight contact.

## Isolate the water rule

The [native four-arm matrix](evidence/coverage.json) varies the original
vs joined mesh and the original atlas discard vs an experimental
depth-only visual sea. It keeps the original curtain draw in **all
four arms**. Each arm uses two distinct marker colours and observed
4× RGBA8/D24 at 1200 × 760; the old unmarked frame restores exactly.

| Literal low-flight view comparison | Pixels gaining old/experimental sea samples | Pixels losing sea samples |
| --- | ---: | ---: |
| Original → joined, same original atlas rule | 14 | 0 |
| Joined with old rule → joined with flat sea visibility from depth alone | 22,212 | 5,010 |

The first arm reveals the inland slope but leaves the old wall visibly
angular. The flat-sea experiment does not restore the old water coverage;
on the original high mesh, it hides all visible sea in these two
neutral views. These are not navigation- or tide-grade observations.
The next game proposal must test a coupled land, old wall and water
transition in the actual simulator, not simply disable the atlas
discard to get a more appealing picture. **No runtime change.**

## Repeat in a disposable workspace

Use GDAL with Python, NumPy/SciPy, Node and the existing Three.js
dependencies. The visual matrix uses local Chromium with Python
Playwright. Obtain the original native capture and thin dated inputs
as in the [measured terrain workbench](../wood-islands-measured-bank/)
and [actual Wood paired gate](../../qa/wood-shore-paired/). In addition,
with the same NRCan DTM URL and 16 KiB header, extract the **wider**
EPSG:3979 box in [LOCK.json](LOCK.json) using
`gdal_translate -projwin 2425719 287560 2426223 287084`.
Put that `dtm.tif` and a copy of `LOCK.json` in a separate joined
input directory. The smaller earlier DTM window is still used to
prepare the baseline viewer packet, not to fit the collar.

```sh
repo="$PWD"
j="$repo/tools/art/wood-islands-joined-bank"
m="$repo/tools/art/wood-islands-measured-bank"
w="$(mktemp -d)"
mkdir "$w/public"
cp "$j"/{build.mjs,index.html,shore.ts,matrix.py} "$w/"
ln -s "$repo/node_modules" "$w/node_modules"
python3 -B "$m/source-packet.py" /path/to/native-paired /path/to/small-dated-window "$repo" "$w"
python3 -B "$j/make-joined.py" /path/to/native-paired /path/to/joined-input
python3 -B "$j/prepare-view.py" "$repo" /path/to/joined-input "$w"
(cd "$w"; node build.mjs)
```

Serve the temporary `dist` folder on localhost port 4714 and run
`python3 matrix.py "$w" /path/to/chromium` from the temporary folder.
A driver's output can vary. The geometry receipt preserves packed
word hashes for the tested solver. The archived images are unresized
RGB crops, not a whole game release.

Derived elevation: [Natural Resources Canada HRDEM](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995),
licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
No imagery, raw terrain windows or raw original draw buffers are copied
into this workbench.

### Separate single-buffer topology check

The reproduced viewer uses separate draws for the retained and new
land. A [separate indexing proof](evidence/combined-index.json) combines
the geometry while retaining all old vertices and welding the patch to
the same 26 **original vertex indices**, not matching duplicates. Only
the original whole-tile exterior remains open. This exported geometry
was not the rendered viewer variant and is not installed in the app;
an actual renderer must still propagate and authenticate its UV and
material attributes. To repeat it, pass the native capture folder, the
joined scratch folder and a fresh output folder to
`merge-geometry.py`.

### Follow-up: dry ground without changing the shoreline

The [dry terrain revision](dry-grade/) keeps the original shore while
protecting roads and foundations, then checks the reduced geometry in
the ordinary flight renderer. It records the separate, still-uninstalled
aircraft contact decision.
