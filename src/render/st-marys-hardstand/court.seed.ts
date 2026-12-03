// Original conservative inside footprint based on OSM way 1088035100 and a dated aerial reference.
// Dated neutral gray parking surface only. No asphalt subtype, current access or line markings.
// Original OS OpenStreetMap contributor trace, ODbL; no image pixels.
import type {ParkingTile} from '../parking-surfaces.ts';
export const ST_MARYS_COURT={
 "id": "70,15",
 "ox": 72192.0,
 "oz": 15872.0,
 "box": [
  72650.78,
  15616.325,
  72720.976,
  15699.709
 ],
 "lots": [
  [
   5,
   [
    [
     [
      [
       460237,
       -238586,
       255
      ],
      [
       505648,
       -173761,
       255
      ],
      [
       527519,
       -189369,
       255
      ],
      [
       482123,
       -254205,
       255
      ]
     ]
    ]
   ],
   [
    [
     [
      [
       505395,
       -172291,
       0
      ],
      [
       528976,
       -189119,
       0
      ],
      [
       482375,
       -255675,
       0
      ],
      [
       458780,
       -238836,
       0
      ]
     ],
     [
      [
       482123,
       -254205,
       255
      ],
      [
       527519,
       -189369,
       255
      ],
      [
       505648,
       -173761,
       255
      ],
      [
       460237,
       -238586,
       255
      ]
     ]
    ]
   ]
  ]
 ]
} as const satisfies ParkingTile;
