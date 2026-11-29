# Confederation Bridge water-shadow source recipe

This data is original simulator artwork. The mask contains no aerial
imagery, source elevations, photographs, map tiles or captured pixels. It is
made from the current Three.js bridge model and the simulator's fixed daytime sun.

From the repository root, with project dependencies and Python NumPy/Pillow:

~~~sh
W=$(mktemp -d)
node --experimental-transform-types tools/geodata/confederation-water-shadow/project.mjs "$PWD" "$W/projected.json"
python tools/geodata/confederation-water-shadow/bake.py "$W"
cmp "$W/coverage.u8.gz" src/render/confederation-sun.v1.u8.gz
node --experimental-transform-types tools/geodata/confederation-water-shadow/validate.mjs "$PWD" "$W"
~~~

The emitter uses the active measured visual roadway, barriers, underside, and
existing shaft and shield meshes. It excludes the retired road dashes and
clips every face against the existing ocean level before projecting in the
opposite direction to the daylight. The coverage grid is oriented along the
bridge, uses 8,192 × 256 red-channel texels, and integrates sixteen sample
centres per texel. A separate real Three.js raycaster checks 1,200 fixed rays
covering clear, partial and solid texels. The bounding rectangle is not a map
of where water exists: the renderer's original wet/dry ownership still decides
which pixels can receive the shadow.

The published [eastern visual grade](../../../docs/qa/confederation-east-grade.md)
is a build-time source dependency, not a marine clearance or survey claim.
A change to the camera/rendering test GPU, the bridge mesh body/positions, or
scene lighting should be independently recorded and revalidated before replacing
this coverage atlas. Do not silently fit the image to a different water height.
