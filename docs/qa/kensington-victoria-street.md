# Kensington: Victoria Street West markings

The local close inspection flight can distinguish Victoria Street West
from the unmarked side street. Narrow paired yellow center stripes and pale
outside markings follow the existing simulated pavement on the western approach, with a quiet
fade toward the unchanged junction. No markings are drawn on the side
street or the eastern approach in this release. The two narrow yellow stripes may read as
one line from farther away.

The appearance was informed by two dated street references, not
by a survey of today's markings:

- [September 2017 street view](https://kartaview.org/details/589955/661)
- [August 2017 street view](https://kartaview.org/details/560957/536)
- [OpenStreetMap way 181689528](https://www.openstreetmap.org/way/181689528)
  identifies the two-lane asphalt route. The official road network already
  in the sim supplies the rendered roadway.
- [KartaView open imagery terms](https://kartaview.org/landing/open-imagery)

The stripe edges and spacing are illustrative within the sim's existing
width. Both reference cameras were on the east side of the junction;
extending the same visual language toward the west is an interpretation.
The photos are not bundled or used as textures. The western span is
the only one authored for the supported inspection camera.

This does not add asphalt, surveyed road widths, curbs, new parking,
signs or traffic rules. No scenery beyond the local close inspection
profile is changed. Nearby sidewalks were not moved into the current
road mesh, which overlaps their mapped alignment.

## Rendering checks

Open the local build at
`http://127.0.0.1:<port>/?departure=kensington-victorian-close-review`
and use the Standard Chase camera. The comparisons below show matching
in-flight camera frames at 1200 × 760 and device pixel ratio 1.
Each image is a lossless crop at the original render scale. The before
frame uses the same building detail as the after frame.

- [Before and after: first view](kensington-victoria-street/matched-west-road-1.webp)
- [Before and after: second view](kensington-victoria-street/matched-west-road-2.webp)

In both views, the pixel comparison found no changes to the side street,
eastern approach, or flight overlay. A separate local browser test blocked
the new road module and confirmed that the original unmarked road still
rendered.
