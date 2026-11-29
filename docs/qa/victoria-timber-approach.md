# Victoria Seaport Museum · timber approach

The museum's bay-facing rocks and its visitor entrance are different places.
This local detail adds the inner cedar-coloured approach to the existing
[Leards Front Range tower](victoria-seaport.md), on the WSW entrance face.
It represents the photographed 2022 aisle, not the whole garden, an exact
current condition, or a public pedestrian route.

- **Appearance.** [Erie Bard's July 2022 entrance](https://commons.wikimedia.org/wiki/File:2022_Leards_Front_Range_01.jpg)
  and [second sight line](https://commons.wikimedia.org/wiki/File:2022_Leards_Front_Range_02.jpg)
  show pale transverse boards, low timber edging and planted sides
  ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)).
  The board opening is a little wider than the door in both references. In the
  third view an independent position still shows the same transverse boards.
  The run fits the approach line in the
  [Government of PEI 2020 orthophoto](https://www.princeedwardisland.ca/en/feature/orthophoto-map-comparison).
  Photography is reference only. No aerial or street photo is packaged.
- **Placement.** The photograph does not give a surveyed endpoint. The first
  5.51 m is limited to the dry strip immediately outside the tower, with a
  1.42 m clear width between its low edges. Those are modeled dimensions.
  The original [Canada 2020 point cloud](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947)
  provides 18 fit and 25 held low returns along that strip. The held median
  absolute difference from a short broken-plane fit was 2.4 cm, P90 6.6 cm,
  and the worst point 60 cm near the outer edge. This supports a continuous
  low corridor; return class alone does not prove timber or today's grade.
- **Virtual contact.** The complete rectangle sits in the same signed native
  N112 terrain facet as the tower's base. No height, collision, tree, road
  or shoreline replacement is made to force the historical ground slope on
  the game. The mesh follows the actual visual ground, finishes flush at the
  edge of the limited reconstruction and disappears with the near tower LOD.
  It adds one opaque draw, 420 triangles and no image texture. Detail fades
  before individual plank grooves alias at altitude.

To reproduce the 2020 corridor check, prepare the original source and pulse
split using the [Victoria source guide](../../tools/geodata/victoria-seaport/),
then run:

```sh
python tools/geodata/victoria-seaport/source/timber-approach.py /path/to/source-working-copy
```

## Ordinary flight check

![Matched normal Chase crops showing the doorway before and after adding the timber approach](victoria-timber-approach.webp)

The same native comparison changes 51 walkway pixels at departure and 156
during the pass. Both change sets are confined to the independently marked
draw; outside RGB, source draw order and alpha are unchanged, and switching
back restores the frame byte-for-byte. The crops are enlarged and show a
local scenery detail, not an aerial photographic replacement.

With Python Playwright, Pillow and NumPy installed:

```sh
python tools/qa/victoria-timber-approach/replay.py --out /tmp/pei-victoria-timber \\
  --chromium /path/to/chromium
```
