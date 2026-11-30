export const PINS = {
  "oldRoadMatrix": [
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    7500,
    0,
    27500,
    1
  ],
  "terrainMatrix": [
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    3046.5154167193305,
    0,
    30013.492613549497,
    1
  ],
  "roadOld": {
    "position": {
      "file": "road-position.bin",
      "bytes": 447120,
      "sha256": "63a4d97c0b4fe9de43d833b85849c7674cbf19aa8ec27e3e1fc817171cf0f93a",
      "scalar": "Float32Array"
    },
    "normal": {
      "file": "road-normal.bin",
      "bytes": 447120,
      "sha256": "741a6565e96b1195c76295002e101c23f893998cfb8b867997221f9ebe067801",
      "scalar": "Float32Array"
    },
    "color": {
      "file": "road-color.bin",
      "bytes": 447120,
      "sha256": "afe16cf51a0d082b62bc9fb858a96e243e1b2eea18e86493a86d7b2e83cc3fa5",
      "scalar": "Float32Array"
    },
    "roadSurface": {
      "file": "road-roadSurface.bin",
      "bytes": 74520,
      "sha256": "6a0c5df4fd78702ef02f7400dd7172bbe85a7bd9a4d9e3e5a08861155d5159d8",
      "scalar": "Int8Array"
    }
  },
  "ground": {
    "position": {
      "file": "16-16-pos.bin",
      "bytes": 153228,
      "sha256": "1bdba10c24c96f0c75f3aeeb21df955d431f1a82199ba93461dec81c0e37ec6a",
      "scalar": "Float32Array"
    },
    "uv": {
      "file": "16-16-uv.bin",
      "bytes": 102152,
      "sha256": "16bfbe6af8dd57da6088a4ebe5a1b22a73fe3cafa3bf1e42930818cd27b7b260",
      "scalar": "Float32Array"
    },
    "index": {
      "file": "16-16-idx.bin",
      "bytes": 150528,
      "sha256": "33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa",
      "scalar": "Uint16Array"
    }
  },
  "candidate": {
    "color": {
      "bytes": 448956,
      "file": "wedge-color.bin",
      "scalar": "Float32Array",
      "sha256": "096de403680f143996dc839e3f4561266d0bf4a829f574bd2a0416afd8631ae7"
    },
    "index": {
      "bytes": 74730,
      "file": "wedge-index.bin",
      "scalar": "Uint16Array",
      "sha256": "6ed665495031fe57bdea9c809f6655d8b98befdba88188cdc3b7e4bd2dcff335"
    },
    "normal": {
      "bytes": 448956,
      "file": "wedge-normal.bin",
      "scalar": "Float32Array",
      "sha256": "2cf93a02c4673ab8fcdc85fa7b63ba1e12477dda3ea8360a9dab1da3abaa68ee"
    },
    "position": {
      "bytes": 448956,
      "file": "wedge-position.bin",
      "scalar": "Float32Array",
      "sha256": "d8d8cfcc418be2a0f9e5bb68f5c870ff42f6d043b0c8cd4372da6d9a81275714"
    },
    "roadSurface": {
      "bytes": 74826,
      "file": "wedge-roadSurface.bin",
      "scalar": "Int8Array",
      "sha256": "7e6dd5df53f447e086aa02ed66d200cfcc987a48818fc53bbd3f63b9dbb7608f"
    }
  },
  "payload": {
    "length": 5814,
    "sha256": "1a2a0abf90333afe5a59bae2f038c99bf2783e74e44a01d4d5c99f7c12c9944d"
  },
  "lanes": [
    "position",
    "normal",
    "color",
    "roadSurface"
  ]
} as const;
