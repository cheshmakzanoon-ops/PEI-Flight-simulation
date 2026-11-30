# First native retessellation control: hold

The regular flight started with the stock route then entered Scenery with
three real V keys, paused with P at 242.432 m, and only then measured the
geometry-neutral recut at the same frozen camera. No lowered plane, collar
lift or new paint reached the renderer in this exercise.

The two original commands were replaced with the 75,552-index
terrain and two pavement commands (see exact counts in the attached trace).
Original and restore are byte-identical and fully opaque. Peers occur in
identical order when those local commands are removed. The neutral is not
identical: 7,676 changed RGB pixels, mostly one code value; 55 pixels changed
by at least 2, 43 by at least 3, and none outside the independently projected
combined support. The two distinct resource paths with canceled requests
are logged even though earlier instances completed. Neither issue is waived.

This is a mechanical hold, not a street update or native approval.
Next compare pavement-only and terrain-only at the same paused pose to
distinguish the changed interpolants and any changes in the overlap.
