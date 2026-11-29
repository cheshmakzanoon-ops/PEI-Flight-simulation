# Cape Bear: a stock sightline for future geometry checks

This is a **verification-only flight**, not a published simulator departure.
It does not install the archived lighthouse, alter the bank, change tree
positions, or turn on the measured contact terrain.

The neutral route begins offshore at 42 simulated metres above the stock
surface. It identifies the **relocated museum lighthouse**, not the separate
operating steel aid. The stock mesh belongs to exactly 42 non-indexed vertices
of tile q1100 row 447. The image marker is applied to that owned range only in
a private copy during a real Standard Chase flight. The ordinary frame is
recorded before the marker and an immediate restore must match it byte-for-byte.

Two flight samples **42.54 m** apart exposed **499** and **957** pixels
of the unaltered stock owner, above the old 250-pixel lower bound in both.
The test decoded and compared the same signed stock position words, and the
marker draws retained alpha and their original submission counts. Separately,
the archived original Three.js exterior projects well inside the candidate
screen bounds at two predeclared early poses on several rotation hypotheses.
This is not proof of its native visible pixels, exact bearing, flashing light,
ground seat, landscaping or collision fit. Retest the complete proposed model
and actual surrounding terrain before activation.

With npm ci, Python Playwright, Pillow and NumPy, and a local WebGL2 Chromium:

~~~sh
D=$(mktemp -d)
python tools/qa/cape-bear-sightline/prepare.py "$D"
PEI_CHROME=/path/to/chromium python "$D/qa/capture.py" "$D" --port 4782
~~~

[Signed stock and projected-art study](admission-candidate.json) ·
[Original raw frame hashes, controls and actual camera matrices](native-stock-receipt.json) ·
[Detached Cape Bear art and survey limits](../../art/cape-bear-study/README.md).
