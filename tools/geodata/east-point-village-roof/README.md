# Recheck two measured village roofs against the original PEI 2020 laser returns

The two original planes and signed outlines come from the [frozen roof study](../../../data/east-point-roof-study/). Do not refit them from this comparison. The [preregistered acceptance limits](protocol.md) evaluate each roof independently.

From the checkout, after installing Python 3, laspy with its COPC/lazrs backend, NumPy, SciPy and pyproj:

```sh
mkdir -p /tmp/east-village-returns
python3 tools/geodata/east-point-village-roof/check.py /tmp/east-village-returns .
```

The program makes conditional byte-range reads from the pinned [NRCan PEI 2020 original point cloud](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_478000_711000.copc.laz). National DSM/DTM fitting and original first returns are related elevation-source evidence, **not separate observation years**. The source header uses NAD83(CSRS)/UTM 20N for XY. The original national mosaic describes CGVD2013 heights; no new vertical adjustment is estimated. No point coordinates, intensities or photograph pixels are shipped in the simulator.

CGVD2013 flat comparison heights are the historical game caps, not new fitted horizontal models. Reproduce both directly from the existing exact q1333 emitter:

```sh
node --input-type=module -e "import {shapes} from './tools/art/east-point-measured-roofs/rim/stock-owner.mjs'; console.log(JSON.stringify({48:shapes.position.getY(3018),49:shapes.position.getY(3072)}));"
```

Compare the output with [flat.json](flat.json), and the source run with the included [conditional range receipts and observations](named-2020.json). Data: Natural Resources Canada, [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
