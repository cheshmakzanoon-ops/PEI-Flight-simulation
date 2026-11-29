# Elmira station: track-facing wall in ordinary flight

![Existing Elmira station to the right of the aircraft in two plain, unmarked chase views](stock-flight.webp)

The simulator already shows [Elmira passenger station’s measured hipped roof and dormer](../elmira-station-flight.md). The wall below it still uses the generic painted surface and repeating window treatment. This is a baseline for that wall only, not a new model or change to the game.

| Normal Chase frame | Fully visible original wall pixels | Closed projected wall pixels before occlusion |
| --- | ---: | ---: |
| 0.200 sim seconds | 497 | 704 |
| 1.489 sim seconds | 1,019 | 1,388 |

Both views came from one genuine Begin flight input, about 66.5 m apart with neutral controls. The recorded pixels cover the same three original track-facing triangles of the existing lower body. A later independent check used the actual stock matrices with those three source triangles, confirmed zero visible markers outside them, and rechecked the exact original and restored color, alpha and draw order. It does not certify the siding under the eaves, the lower skirt that is largely obscured here, or the measured dimensions of windows.

The [Canadian Register’s 2004 photographs](https://www.historicplaces.ca/en/rep-reg/image-image.aspx?id=4604) and the [provincial anniversary publication](https://www.princeedwardisland.ca/en/news/elmira-railway-museums-50th-anniversary-celebration) document painted timber, shadowed openings and deep support brackets. They are appearance references only; no photograph is included. No plank spacing, shading, overhang, ground contact or site geometry changed for these original frames.

[Native observation](stock-live.json) · [Independent replay](stock-independent.json) · [How to reproduce](../../../tools/qa/elmira-siding/README.md)

The first [detached siding trial](paint-hold.md) stayed out of Standard after the early view missed its required visible area.
