# McLean House Inn | dormer finish R1

This detached studio revision builds on the [original joined roof](../).
It recuts the back of each hood where it met the flashing and refines the
paint and backed glass. The six fitted LiDAR hip faces and the existing
116 mm recess remain exact in both detail levels. An offline mesh audit
counted 16 proper hood/flashing intersections per tier before the change
and zero at the same threshold afterward. See [the geometry audit](GEOMETRY.ndjson).

The bundled GLBs and matched warm and diffuse-light comparisons are
original digital art. They are not photos, a current-condition survey,
or evidence that the complete house seats at its correct world elevation.
The close-up still looks like a model. The simulator is unchanged.

## Open the workbench

From the root of this folder after cloning:

    sha256sum -c PARTS.sha256
    cat mclean-roof-recovery-r1.zip.part* > mclean-roof-recovery-r1.zip
    sha256sum -c ZIP.sha256
    unzip mclean-roof-recovery-r1.zip

The archive includes the controls, both GLBs, the lighting comparison,
source code and exact rebuild instructions. See [the seal](MODEL-SEAL.json)
for reproduction and scope.
