# Victoria-by-the-Sea · seaport light

Choose **Victoria-by-the-Sea · seaport light** in Standard dispatch, then **Begin flight**. Look to the **right of the nose** shortly after launch: beyond the houses is the Victoria Seaport Museum, a compact white tapered tower with a red lantern at the edge of the harbour. Previously that spot had no building. The landmark is geographical scenery when approached elsewhere in a supported Standard flight; the sightseeing route is a shortcut, not the only way to see it.

![Stock bare virtual shoreline at left and native museum exterior at right; two successive ordinary flight crops](victoria-seaport.webp)

### What the model represents

The [Canadian Register](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=19185) and [PEI Lighthouse Society](https://peilighthousesociety.ca/index.php/lighthouses/range-lights/76-leard-s-front-range-light) identify this 1879 building as Leards Front Range / Palmers Rear Range Lighthouse. Its model includes the broad square taper, concave cornice, narrow two-level metal gallery, octagonal lantern with some opaque red panels and some dark glazing, original pale maple-leaf marks, trimmed high sash and a projecting pediment over the paneled double entrance. The close tier uses derivative-filtered painted cedar courses, not a photograph. This is an interpreted exterior, not the operating light, interior or gardens.

Architectural visual references, **not distributed pixels**: [Erie Bard’s 2022 entrance](https://commons.wikimedia.org/wiki/File:2022_Leards_Front_Range_01.jpg), [another 2022 view](https://commons.wikimedia.org/wiki/File:2022_Leards_Front_Range_04.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); [Hayden Soloviev’s January 2026 exterior](https://commons.wikimedia.org/wiki/File:Victoria_Range_Lighthouse_in_Victoria,_Prince_Edward_Island.jpg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); [Dennis G. Jarvis’s 2015 side view](https://commons.wikimedia.org/wiki/File:Leard%27s_Front_Range_Lighthouse_(22300038601).jpg) and [Jim Munro’s 2017 film view](https://commons.wikimedia.org/wiki/File:Victoria_light_(36646805971).jpg), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). The small red wall mark seen in older photographs is not reproduced on the white wall in the more recent frontage. Paint colour, exact joinery, less-visible elevations and all tiny opening dimensions remain artistic choices.

### Registration and cost

Two independently checked levels in the [original 2020 Canadian LiDAR](../../tools/geodata/victoria-seaport/) support the gallery and the compact cap above it. The mesh’s gallery sits 8.264 m above its local artwork datum; the cap rises to 10.66 m and the interpreted finial to 11.15 m. The virtual ground used in the ordinary frame is 2.009 m. It is **not** the historical source apron (median 3.051 m). The plinth seats on the live rendered surface rather than floating at the historical absolute height.

The local building tile is checked against its exact already-fetched bytes. A changed tile, incompatible graphics profile, unstaged ground, missing bundle or unsupported terrain owner leaves the stock scene alone. No original buildings, trees, roads, coast, collision contacts or terrain vertices are removed or moved. The artwork is loaded only near this site and submits **one opaque draw**: 2,026 triangles up close, 169 at distance. It adds no image texture and has no active beam.

### What was tested

On the [ordinary three-pose capture](../../tools/qa/victoria-seaport/), the full tower accounted for **805 pixels on departure and 1,960 pixels after 61.85 m of actual aircraft movement**. The later 108.83 m pose caught just 139 pixels of it leaving the bottom of the screen; that is not a third full-building view. Two separately coloured object markers and a projected bounding volume found no changed exterior pixels. The frame returned byte-for-byte to the original after each comparison, with unchanged alpha and the same ordered source draw queue. These are native flight pixels and a bounded improvement at Victoria, not a claim that the whole coast now looks like a photograph.

See also the independently checked [timber approach](victoria-timber-approach.md).

The [dated east grove](victoria-east-grove.md) adds an original three-dimensional canopy beside the light. The registered museum and its separate west timber approach remain unchanged.
