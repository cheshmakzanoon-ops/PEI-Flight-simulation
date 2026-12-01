# O’Leary railway station pass: daylight at two building bases

The two existing modeled shells now have a soft fixed-daylight footprint on
the original terrain when the optional finish is ready. The larger model
casts a longer shadow; the smaller model gains a separate band of shade at
its base. Both keep their roof positions and original ground reference.

The shape comes from the simulator’s existing NRCan-derived modeled walls and
roof planes, tested against the original near terrain triangles and the
simulator’s fixed sun. The shader attenuates only the original direct light.
It does not add pavement, alter the land height, move the runway, or darken
the road, nearby parking, roof, or other material owners. The ground cover
and streetscape beyond this area are the originals.

From the ordinary start page, select **O’Leary · railway station pass** and
use **Standard Chase** at **1200 × 760**, **DPR 1**. The shadow file is
optional. If you start before it is ready or it cannot load, flight starts
with the existing ground, building finishes, and road. To try again, use
**Pause**, then **Choose departure** to start a new flight.

[Later matched cut at native 1×](oleary-ground-daylight-chase.png). Two
actual same-camera flight comparisons preserved the surrounding scene and
restored the original draw byte for byte. The change is intentionally local,
not a reconstruction of the town, time of day, or surveyed site conditions.
