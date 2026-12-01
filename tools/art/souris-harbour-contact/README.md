# Souris building-ground contact art

This recipe reproduces the optional 4,822-byte optical atlas. It does not alter a heightmap, land cover, a building, a road, or aircraft physics.

GROUND-SEED.json.gz holds five existing footprint outlines from the Natural Resources Canada 2020 source atlas, and only the sparse permitted sample cells inside the locked world rectangle. Coordinates are in original scene metres. The original encoder excluded roads, water and other footprints, and left each edge one complete filter radius from protected ground. FIELD.json records original input hashes, source rectangle and protection checks.

Use Node 22+ with type stripping enabled, or Node 24, and run reproduce.mjs from an empty directory. It rebuilds the original two-channel linear field exactly, checks the decoded and compressed SHA-256 and writes only harbour-contact.rg.gz in that directory. The first channel is the local contact balance and the second is a subtle matte tint mix, not a cast-shadow measurement. The file has no imagery or third-party paint textures.
