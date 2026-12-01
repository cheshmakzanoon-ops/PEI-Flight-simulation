/** Signed original R bank, not a registry or route grant. */
const deep=<T extends object>(x:T):Readonly<T>=>{
 for(const v of Object.values(x))if(v&&typeof v==='object')deep(v);
 return Object.freeze(x);
};
export const SOURCE=deep({
  "base": "b2de5a54dc69ddc0f5ac34a5b532d8ac602f6952",
  "tile": "1,5",
  "network": "72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1",
  "road": {
    "kind": "road",
    "rows": 37260,
    "matrix": [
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
    "drawCount": "full",
    "attributes": {
      "position": {
        "size": 3,
        "bytes": 447120,
        "sha": "63a4d97c0b4fe9de43d833b85849c7674cbf19aa8ec27e3e1fc817171cf0f93a",
        "type": "Float32Array",
        "normalized": false
      },
      "color": {
        "size": 3,
        "bytes": 447120,
        "sha": "afe16cf51a0d082b62bc9fb858a96e243e1b2eea18e86493a86d7b2e83cc3fa5",
        "type": "Float32Array",
        "normalized": false
      },
      "roadSurface": {
        "size": 2,
        "bytes": 74520,
        "sha": "6a0c5df4fd78702ef02f7400dd7172bbe85a7bd9a4d9e3e5a08861155d5159d8",
        "type": "Int8Array",
        "normalized": true
      },
      "normal": {
        "size": 3,
        "bytes": 447120,
        "sha": "741a6565e96b1195c76295002e101c23f893998cfb8b867997221f9ebe067801",
        "type": "Float32Array",
        "normalized": false
      },
      "crossingSlot": {
        "size": 1,
        "bytes": 37260,
        "sha": "6a7be4b0c97e7826e4d207025268d6c7ff0e8a49dd002ed1b4c1e249d5fe6430",
        "type": "Uint8Array",
        "normalized": false
      }
    },
    "spans": [
      [
        21750,
        21786,
        1
      ],
      [
        25380,
        25422,
        2
      ]
    ],
    "group": "PEI National Road Network",
    "meshName": "",
    "roleSha": "a05c8c8efb888a9016ec29b695d8ea1e0a69481d5bf06b202727105183d47949",
    "roleCounts": {
      "1": 36,
      "2": 42
    },
    "shaderSha": "c5b47568debd9474aa73f322dcd5fe55d14a3c22e757f8cac2560747cdd9c8ca",
    "sourceKey": "pei-road-surface-v3-pavement-victoria|mapped-aggregate-b1|mapped-crossings-v1",
    "sourceUniforms": [
      "aggregateEyeAGL",
      "aggregateGain",
      "aggregateMap",
      "crossingAxes",
      "crossingProfile",
      "roadPaveA",
      "roadPaveB",
      "roadPaveBlend"
    ],
    "sourceState": {
      "side": 2,
      "transparent": false,
      "blending": 5,
      "blendSrc": 201,
      "blendDst": 200,
      "blendEquation": 100,
      "blendSrcAlpha": 200,
      "blendDstAlpha": 201,
      "blendEquationAlpha": 100,
      "alphaToCoverage": true,
      "alphaHash": false,
      "alphaTest": 0,
      "depthTest": true,
      "depthWrite": true,
      "depthFunc": 3,
      "colorWrite": true,
      "stencilWrite": false,
      "polygonOffset": true,
      "polygonOffsetFactor": -2,
      "polygonOffsetUnits": -2,
      "visible": true,
      "toneMapped": true,
      "premultipliedAlpha": false,
      "forceSinglePass": false,
      "shadowSide": null,
      "clipIntersection": false,
      "clipShadows": false,
      "dithering": false,
      "fog": true,
      "vertexColors": true,
      "wireframe": false
    }
  },
  "projection": [
    1.2702701091766357,
    0,
    0,
    0,
    0,
    2.0056896209716797,
    0,
    0,
    0,
    0,
    -1.0000004768371582,
    -1,
    0,
    0,
    -0.1600000411272049,
    0
  ],
  "stockNative": "3620610fcd7bc132f5b0ffa7da83249adf82c01498e630b3f13f1106cc260072",
  "artistSeal":"3a13ccd3c3e0952fe991170ca690dcd660e52ef5971285f9533219b4203891dd",
  "archivedUntouchedRoad": "f71d732f90a499475b1eb98f79c6abc9dfa99ebf24add568ec4cc25db64b92fe"
} as const);
