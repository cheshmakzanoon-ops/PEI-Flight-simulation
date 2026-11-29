# Original Prince woodland optics

This is a detached measurement fixture on the original player commit. It
does not enable a new art asset or rename old trees. The first ordinary
Chase exposure at each of 120–125.5 and 240–245.5 virtual metres is
recorded, with the original woodland and all ordinary terrain/flight
choices. Read [the optical prelock](PRELOCK.md), and
[why this route was selected](source-protocol.md).

To verify the compact pictures-and-positions evidence on the project
checkout (Python with NumPy, SciPy and Pillow), run:

```sh
python tools/qa/prince-woodland-old-roles/capsule.py check docs/qa/prince-woodland-depth
```

A real rerun requires the project dependencies, Node 24, a compatible
Chromium, Python Playwright, Pillow, NumPy, and SciPy. From a full clone,
with the pinned player commit in history and the project's locked
Node packages installed:

```sh
repo="$PWD"
tool="$repo/tools/qa/prince-woodland-old-roles"
python "$tool/prepare.py" /tmp/pei-prince-old-roles
cd /tmp/pei-prince-old-roles
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4853
# In a second terminal:
PEI_CHROME=/path/to/chromium python /tmp/pei-prince-old-roles/qa/capture.py 4853 /tmp/pei-prince-old-roles/raw
python "$tool/verify-native-old-role.py" /tmp/pei-prince-old-roles
```

This uses actual trusted Dispatch Begin and the unmodified clock, camera
and geometry. Another browser may reach the first eligible frame a
little earlier or later; keep the windows and optics limits literally
unchanged. Do not tune the lens or select a convenient take. The two
original palette markers complement channel endpoints only in the
existing admitted original draw. The regular coverage and shadow remain
stock. Neither documented shader output nor timing should be read as
measured exterior or a hardware performance guarantee.
