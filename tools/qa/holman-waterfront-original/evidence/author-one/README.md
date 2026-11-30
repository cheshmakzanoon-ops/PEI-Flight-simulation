# Holman waterfront: reject the coating, keep the original

This material was tested on the visible harbour/trail-facing stock wall, not
the Water Street frontage. The first and second normal Chase views are actual
simulator frames. Each strip shows original pixels on the left and trial pixels
on the right, at 1× without resampling or colour edits. This is a **rejected**
finish, not an update to the playable map.

| Fixed window | Achieved distance | Wall pixels changing by >3 codes, within the strict old mask | Of which lower masonry | Of which upper brick |
|---|---:|---:|---:|---:|
| 720–728 m | 722.182 m | 840 | 104 | 192 |
| 900–908 m | 902.345 m | 3,448 | 112 | 1,539 |
| 1080–1088 m | 1,083.115 m | genuine geometric exit | no art arm | no art arm |

The native tests confirmed stable old, zero-gain, active, repeat, and restored
pixels and matching untouched opacity. The authored only active draws really
submitted four times in total. Conservative original road, terrain, aircraft
and shade were retained; no exterior changed. The material did **not**
improve the architecture enough: the first view clips the base at the wing,
the second shows a narrow lower corner, and the result still reads as a flat
red slab over a repetitive window grid. Individual 73 mm modeled brick
courses projected to a median 0.17 / 0.37 pixels. Increasing their colour
contrast would not recover convincing masonry at either distance.

The current full façade, stock roof, pavement, camera, aircraft and gameplay
are unchanged. The next physical test needs a legitimate closer, clear view
or a wider real structural cue, not a brighter band or a re-timed cut.
No WebGL performance gain or surveyed finish is asserted here.

The raw same-frame archive (not included in the player) is identified by
`b5bdbdf81485eeb7d006eb9fc780db43179d31e9888b75da9250a769fd8ce12c`.
The [independent optics](OPTICS.json), [native buffer custody](CUSTODY.json),
[resolution](RESOLUTION.json), and [producer replay](PRODUCER-REPLAY.json)
record the exact detached comparison and its unchanged geometric exit.
