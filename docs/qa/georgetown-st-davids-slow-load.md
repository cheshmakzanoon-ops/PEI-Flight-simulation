# Georgetown: St. David’s scenery during slower loads

On normal flights near Georgetown, St. David’s and its ground lighting now have up to six seconds each to load their existing resources. A slow request used to be dropped before the artwork or its lighting arrived, even when the resource itself was valid. These are optional effects: **Begin flight** still starts immediately, and the original scenery remains available when a resource cannot be verified.

This change keeps the same church mesh, terrain mask, road, and readiness checks. It changes only the two time limits in the Standard scenery path, not the flight model or other departures’ assets.

In the controlled check, the old build canceled the delayed ground resource. The updated build drew the church, original road, and live ground lighting in two views after delays were added to the existing modules and ground response. An unrelated optional terrain input was canceled in that run; the separate unthrottled check completed all observed requests and reproduced both views. See the [test receipt](georgetown-st-davids-slow-load.json).
