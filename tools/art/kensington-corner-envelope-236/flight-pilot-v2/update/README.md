# Compact local playtest update

The update is approximately 0.97 MB. It reads the original playtest ZIP
without changing or extracting it. The original remains required. The
launcher uses local files and binds only to the loopback address.

From the extracted update folder, put the original
`PEI Flight Sim - Kensington Playtest.zip` beside `play-v2.py`, then run
`python3 play-v2.py` (on Windows, `py -3 play-v2.py`).
Choose **Begin with detailed building · Scenery view** after Ready.
The regular Begin uses the original building.

The [split closure verification](DELTA-STATIC-INDEPENDENT.json) checks every
one of 367 final simulator files. The [actual local flight](DELTA-NATIVE.json)
started from the extracted update and original archive. It used the real
button without a diagnostics query and submitted the original building
residual in nine advancing camera poses. Other
[no-diagnostics tests](NO-DIAGNOSTICS-INDEPENDENT.json) verified that the
ordinary Begin remains stock and that leaving and returning to Scenery
keeps the original building for that flight. These normal-control tests used
1200×760 at 1×; the separate diagnostic optical comparison also used
1280×720. Nothing has been installed into the public simulator.
