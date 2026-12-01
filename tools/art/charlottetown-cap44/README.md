# Charlottetown harbour cap finish
These are original art materials for one anonymous building outline, not a surveyed roofing product, current use or shape. The source layer is Natural Resources Canada’s Automatically Extracted Buildings, derived from the 2020 PEI LiDAR survey under the Open Government Licence – Canada. The stock simulator’s submitted cap triangles and palette are distinct from the catalogue’s measured heights, which do not identify roofing materials.

The supplied geometry is the exact 81-vertex position slice from the old q12000111 draw. Its digest, scope and source full buffer digest are fixed in cap-source.json. Native UV was tied to local XZ. The art baker uses only the 29 true outer segments for a restrained edge transition; its 26 internal triangulation edges never define seams. The broader tone fields carry the detail at flight distance.

With Python, NumPy, SciPy and Pillow, run the bake script from an empty output directory. The selected mineral-grey.rgba.gz must have SHA-256 285843b8928c2f14d3d62238cb19822bad7566d042525c7040cc451163ad6ffc. Only that material is transferred to the simulator; the two alternate material experiments are not game assets.
