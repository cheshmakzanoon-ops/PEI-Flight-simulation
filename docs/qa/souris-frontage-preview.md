# Optional Souris Town Hall frontage

In **Souris · waterfront pass**, choose **Try lower Main Street frontage**
in Dispatch. Use the 1080 × 700 desktop Chase view at 1× display scaling.
Wait for **Town Hall frontage preview ready**, then begin the flight. Other
layouts or missing resources keep the original scenery. Starting early,
switching away from Chase, or losing the original streamed building leaves
the original scenery in that loaded preview. To opt back in, choose
**Use original frontage**, then select the preview again.

This is a local appearance option, not a new model of the entire Town Hall
or a survey of its current cladding. The lower two levels use an original
Three.js-authored sandstone illustration with pale trim and the observed
opening layout. The visible upper grid, original roof and sides, ground,
streets, neighbouring buildings, and flight mechanics do not change.
The [original art and two matched advancing views](../../tools/art/souris-lower-frontage/)
document the independent optical check and its limitations.

Normal Standard and other departures do not load the plate. Dispatch
admits a single existing streamed building program only after checking
the packed atlas row, exact positions/roof tags, the original protected
index, and a completed default-framebuffer stock submit. The alternate
material is prepared with the current scene configuration before a
trusted Begin. During a compatible Chase flight it uses the original
opaque sorted draw, exact input buffer layout and existing index; it
does not add a mesh or make physical openings. A foreign live shader,
buffer, texture, geometry or saved viewport retires the alternate.
The return path is the already-loaded original material.

## Verified runtime handoff

The [real player lifecycle](../../tools/qa/souris-frontage-preview/receipt.json)
used the actual Dispatch card and Begin button. Both first advancing
chase windows (522.218 m and 537.673 m) used the one previously linked
alternate program with the original element buffer and verified texture.
Choosing another camera restored stock; returning to Chase did not
re-arm it. Choosing original and opting back in went through a fresh
Dispatch. The same two windows drew stock when the asset was held until
after Begin. Ordinary and incompatible desktop paths loaded no plate.
The [independent replay](../../tools/qa/souris-frontage-preview/FINAL-GUI-REPLAY.json)
records those native identities. No CPU/GPU performance or hardware-wide
compatibility measurements are implied.
