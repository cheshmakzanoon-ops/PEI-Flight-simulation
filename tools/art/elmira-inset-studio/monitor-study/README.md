# Elmira: an optional dormer finish

![The same original and optional dormer treatment at two fixed studio views](proof/monitor-comparison.webp)

The [Elmira wall studio](../) previously kept the unmeasured track-facing dormer closure as a blank dark panel. This separate studio can show two subdued blue-grey window-like areas surrounded by dark painted timber. The treatment is an **original planar material impression**, not a physical window, measured opening, modification of the roof shape, or addition to the flight map. The [record photographs](https://www.historicplaces.ca/en/rep-reg/image-image.aspx?id=4604) supported the broad visible character only; no pixels are embedded.

Run the repository’s usual `npm run dev`, open **`/tools/art/elmira-inset-studio/monitor-study/`**, and select **Show dormer finish**. This switches both wall design views together and stays off unless requested. **Use original dormer** restores their old render. Both wall dimensions remain illustrative.

| Existing fixed camera | Fully covered RGB changes >2 levels, two side-by-side models | Changed pixels beyond original signed closure |
| --- | ---: | ---: |
| Track side | 405 / 406 | 0 |
| Under the eaves | 3,260 / 3,251 | 0 |

The original position, normal, roof and closure geometry, shadow, texture source, scenery and the shader's output alpha remain as before. The six original closure triangles remain unchanged; only five track-facing triangles are eligible. The dark cheek and rest of the scene stay original. In the 1,120 and 414 CSS-pixel viewer checks, real clicks enabled the finish and restored the original exactly. The 1,120-pixel button also reproduced the independent optical comparison byte for byte. This says nothing about in-game drawing, current condition or hardware speed.

[Viewer button controls](proof/viewer-controls.json) · [Native scope and image hashes](proof/native.json) · [Independent source and image replay](proof/independent-native.json) · [Control data at track side](proof/track-physical.json) · [Control data under the eaves](proof/joinery-physical.json) · [Reproduce the opt-in viewer and observer](qa/README.md)
