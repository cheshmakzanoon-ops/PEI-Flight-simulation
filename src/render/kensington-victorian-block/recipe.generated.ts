/** Automatically generated from exact sealed V2. No mode/QA marker or live authority. */
export const BLOCK={
  "scope": "Loopback workbench. V3 aperture collar retains old wall depth conservatively at coverage boundaries; measured banks unchanged.",
  "ancestor": "8cc7a760468231864e685ac0c8cbbe837df90dd3ab27cdda23488573a2456857",
  "nearEvidence": "cc75210ac95bdc4081c5ae44dc4b3cf0ccd014488040c55682dc8ae7e14d2615",
  "all": {
    "eyes": [
      [
        -33728.833411952466,
        65.60998317114354,
        7022.772497153665
      ],
      [
        -33728.09578567359,
        65.70890962005808,
        7036.467590404493
      ]
    ],
    "oldDrawRows": 28686
  },
  "h": "varying float roof,facade;",
  "a": "facade=facadeStyle;",
  "lighting": " c*=.61+.51*k;",
  "vPart": [
    "\nflat out highp int kblFace; centroid out highp vec2 kblAt;",
    "\n kblFace=0;kblAt=vec2(0.,position.y);\nif(gl_VertexID>=11370&&gl_VertexID<11376){kblFace=1;kblAt=vec2(dot(position.xz-vec2(1273.3762207031,206.3149719238),vec2(0.5206020375,0.8537994604)),position.y);}\nif(gl_VertexID>=11412&&gl_VertexID<11418){kblFace=2;kblAt=vec2(dot(position.xz-vec2(1264.7788085938,214.6520538330),vec2(0.8547415482,-0.5190538371)),position.y);}\nif(gl_VertexID>=11364&&gl_VertexID<11370){kblFace=3;kblAt=vec2(dot(position.xz-vec2(1270.5360107422,208.0935516357),vec2(0.8475354873,-0.5307387283)),position.y);}\nif(gl_VertexID>=18960&&gl_VertexID<18966){kblFace=4;kblAt=vec2(dot(position.xz-vec2(1313.9836425781,235.5503387451),vec2(0.9134297220,-0.4069964902)),position.y);}\nif(gl_VertexID>=3513&&gl_VertexID<3519){kblFace=5;kblAt=vec2(dot(position.xz-vec2(1263.2436523438,259.0053100586),vec2(0.9361946593,-0.3514819483)),position.y);}\nif(gl_VertexID>=18981&&gl_VertexID<18984){kblFace=6;kblAt=vec2(dot(position.xz-vec2(1313.9836425781,235.5503387451),vec2(0.9134297220,-0.4069964902)),position.y);}\nif(gl_VertexID>=28686&&gl_VertexID<29166)kblFace=7;\nif(gl_VertexID>=29166&&gl_VertexID<29766)kblFace=8;\nif(gl_VertexID>=29766&&gl_VertexID<29886)kblFace=9;\n"
  ],
  "fHeader": "\nflat in highp int kblFace;\ncentroid in highp vec2 kblAt;\nvoid kblOpening(inout vec3 ink,vec2 q, vec2 fw,vec4 box,float kind){\n  vec2 c=.5*vec2(box.x+box.y,box.z+box.w),v=.5*vec2(box.y-box.x,box.w-box.z);\n  vec2 s=abs(q-c)-v;\n  vec2 w=max(.5*fw,vec2(.0002));\n  vec2 inner=1.-smoothstep(-w,w,s);\n  vec2 frame=1.-smoothstep(-w,w,s-vec2(.100,.074));\n  float tau=inner.x*inner.y;\n  vec3 trim=kind==1.?vec3(.447,.414,.342):kind==2.?vec3(.425,.446,.431):vec3(.388,.334,.272);\n  vec3 wallShadow=trim*.55;\n  ink=mix(ink,trim,frame.x*frame.y*(.72+.22*smoothstep(.23,.8,(q.y-box.z)/(box.w-box.z))));\n  // Bounded inboard threshold. Return panels physically behind this retained stock plane.\n  if(all(lessThan(s,-max(1.25*fw,vec2(.002)))))discard;\n  vec3 glaze=mix(vec3(.041,.061,.068),vec3(.087,.116,.125),smoothstep(-.5,.44,(q.y-c.y)/v.y));\n  ink=mix(ink,mix(wallShadow,glaze,.91),tau);\n  float rail=1.-smoothstep(.030-w.y,.030+w.y,abs(q.y-c.y-.035));\n  ink=mix(ink,trim*.67,rail*tau);\n}\nvec3 kblPaint(vec2 q,vec2 fw,vec3 high,vec3 foot,float above,float down,float bandY,float kind){\n float grp=.59*sin(q.x*.62+q.y*.33)+.27*cos(q.x*1.06-q.y*.21)+.14*sin(q.x*2.44+q.y*.42);\n float weather=.58*sin(q.x*.31+q.y*.63)+.42*cos(q.x*.82-q.y*.39);\n float y=q.y-.008*sin(.61*q.x+q.y*.39);\n float pitch=kind==1.?.263:kind==2.?.202:.232;\n float anti=1.-smoothstep(.061,.275,fw.y);\n float lap=.5+.5*cos(y/pitch*6.2831853);\n vec3 field=high*(.969+.075*grp+.035*weather+.058*anti*lap);\n field*=.874+.126*smoothstep(.23,1.22,down);\n float plinth=.60*(1.-smoothstep(.57,1.42,above+.09*weather));\n field=mix(field,foot*(.91+.14*grp),plinth);\n float joint=1.-smoothstep(.045,.192,abs(q.y-bandY));\n return field*(1.-joint*(kind==2.?.025:.073));\n}\n",
  "fBody": "\n {\n vec2 fw=fwidth(kblAt);\n if(kblFace>0&&kblFace<=6&&roof==0.&&facade==0.){\n  \n if(kblFace==1){\n  float u=kblAt.x,y=kblAt.y;\n  float soil=mix(32.0028444118,31.9059840196,clamp(u/12.2384036779,0.,1.));\n  if(u>=-0.0000010000&&u<=1.4307423246)soil=mix(32.0028444118,31.9895045858,clamp((u-0.0000000000)/1.4307413246,0.,1.));\nif(u>=1.4307403246&&u<=4.8244677064)soil=mix(31.9895045858,31.9585145609,clamp((u-1.4307413246)/3.3937253818,0.,1.));\nif(u>=4.8244657064&&u<=12.2384046779)soil=mix(31.9585145609,31.9059840196,clamp((u-4.8244667064)/7.4139369715,0.,1.));\n  float above=y-soil, down=40.8812446594-y;\n  float blade = min(u,12.2384036779-u)-.175-.94*fw.x;\n  float edge = min(down- .182-.93*fw.y,above-.48-.73*fw.y);\n  float mask=smoothstep(0.,.22,blade)*smoothstep(0.,.23,edge);\n  if(mask>0.){\n   vec3 ink=kblPaint(kblAt,fw,vec3(0.4530000000,0.4210000000,0.3490000000),vec3(0.2020000000,0.1930000000,0.1670000000),above,down,36.2800000000,1.0);\n   kblOpening(ink,kblAt,fw,vec4(1.1400000000,2.3400000000,33.4200000000,35.6400000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(2.6600000000,3.7900000000,33.4200000000,35.6400000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(6.1500000000,7.4600000000,33.4300000000,35.8000000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(9.4800000000,10.7800000000,33.5700000000,35.6300000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(1.7700000000,2.8300000000,37.2100000000,39.1800000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(5.1000000000,6.2600000000,37.3500000000,39.2500000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(8.3300000000,9.4700000000,37.2500000000,39.1800000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(10.1100000000,11.0700000000,37.2500000000,39.1800000000),1.0);\n   c=mix(c,ink,mask);\n  }\n }\n\n if(kblFace==2){\n  float u=kblAt.x,y=kblAt.y;\n  float soil=mix(31.6801526881,31.8932277845,clamp(u/8.3522768972,0.,1.));\n  if(u>=-0.0000010000&&u<=6.1725189951)soil=mix(31.6801526881,31.8375506371,clamp((u-0.0000000000)/6.1725179951,0.,1.));\nif(u>=6.1725169951&&u<=8.3522778972)soil=mix(31.8375506371,31.8932277845,clamp((u-6.1725179951)/2.1797589021,0.,1.));\n  float above=y-soil, down=40.8812446594-y;\n  float blade = min(u,8.3522768972-u)-.175-.94*fw.x;\n  float edge = min(down-.455-.93*fw.y,above-.48-.73*fw.y);\n  float mask=smoothstep(0.,.22,blade)*smoothstep(0.,.23,edge)*(1.-smoothstep(5.905,6.105,u));\n  if(mask>0.){\n   vec3 ink=kblPaint(kblAt,fw,vec3(0.4530000000,0.4210000000,0.3490000000),vec3(0.2020000000,0.1930000000,0.1670000000),above,down,36.2800000000,1.0);\n   kblOpening(ink,kblAt,fw,vec4(1.1600000000,2.4400000000,33.4200000000,35.6400000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(3.4100000000,4.7000000000,33.5100000000,35.4900000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(4.9800000000,5.7700000000,33.4900000000,35.5500000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(1.1800000000,2.4400000000,37.2100000000,39.1800000000),1.0);\nkblOpening(ink,kblAt,fw,vec4(4.7000000000,5.7700000000,37.3800000000,39.2500000000),1.0);\n   c=mix(c,ink,mask);\n  }\n }\n\n if(kblFace==3){\n  float u=kblAt.x,y=kblAt.y;\n  float soil=mix(31.9169680257,32.0028444118,clamp(u/3.3511398678,0.,1.));\n  if(u>=-0.0000010000&&u<=3.3511408678)soil=mix(31.9169680257,32.0028444118,clamp((u-0.0000000000)/3.3511398678,0.,1.));\n  float above=y-soil, down=40.8812446594-y;\n  float blade = min(u,3.3511398678-u)-.175-.94*fw.x;\n  float edge = min(down- .182-.93*fw.y,above-.48-.73*fw.y);\n  float mask=smoothstep(0.,.22,blade)*smoothstep(0.,.23,edge);\n  if(mask>0.){\n   vec3 ink=kblPaint(kblAt,fw,vec3(0.4530000000,0.4210000000,0.3490000000),vec3(0.2020000000,0.1930000000,0.1670000000),above,down,36.2800000000,1.0);\n   \n   c=mix(c,ink,mask);\n  }\n }\n\n if(kblFace==4){\n  float u=kblAt.x,y=kblAt.y;\n  float soil=mix(31.9605473446,32.1245184067,clamp(u/8.7400248157,0.,1.));\n  if(u>=-0.0000010000&&u<=8.7400258157)soil=mix(31.9605473446,32.1245184067,clamp((u-0.0000000000)/8.7400248157,0.,1.));\n  float above=y-soil, down=37.3593292236-y;\n  float blade = min(u,8.7400248157-u)-.175-.94*fw.x;\n  float edge = min(down- .182-.93*fw.y,above-.48-.73*fw.y);\n  float mask=smoothstep(0.,.22,blade)*smoothstep(0.,.23,edge);\n  if(mask>0.){\n   vec3 ink=kblPaint(kblAt,fw,vec3(0.3710000000,0.4160000000,0.4280000000),vec3(0.1780000000,0.2030000000,0.2020000000),above,down,36.2800000000,2.0);\n   kblOpening(ink,kblAt,fw,vec4(1.3000000000,2.4300000000,33.4300000000,35.5800000000),2.0);\nkblOpening(ink,kblAt,fw,vec4(2.7400000000,3.6400000000,33.4300000000,35.4200000000),2.0);\nkblOpening(ink,kblAt,fw,vec4(5.5300000000,6.7900000000,33.5300000000,35.7200000000),2.0);\n   c=mix(c,ink,mask);\n  }\n }\n\n if(kblFace==5){\n  float u=kblAt.x,y=kblAt.y;\n  float soil=mix(30.7177137639,30.8730975581,clamp(u/6.6415391030,0.,1.));\n  if(u>=-0.0000010000&&u<=2.3784973616)soil=mix(30.7177137639,30.7733557329,clamp((u-0.0000000000)/2.3784963616,0.,1.));\nif(u>=2.3784953616&&u<=6.6415401030)soil=mix(30.7733557329,30.8730975581,clamp((u-2.3784963616)/4.2630427414,0.,1.));\n  float above=y-soil, down=39.4583282471-y;\n  float blade = min(u,6.6415391030-u)-.175-.94*fw.x;\n  float edge = min(down- .182-.93*fw.y,above-.48-.73*fw.y);\n  float mask=smoothstep(0.,.22,blade)*smoothstep(0.,.23,edge);\n  if(mask>0.){\n   vec3 ink=kblPaint(kblAt,fw,vec3(0.3960000000,0.3450000000,0.2900000000),vec3(0.1950000000,0.1670000000,0.1450000000),above,down,35.7900000000,3.0);\n   kblOpening(ink,kblAt,fw,vec4(1.0500000000,2.1200000000,32.6000000000,34.8800000000),3.0);\nkblOpening(ink,kblAt,fw,vec4(3.3600000000,4.7800000000,32.6000000000,34.9300000000),3.0);\nkblOpening(ink,kblAt,fw,vec4(1.5800000000,2.5600000000,36.6500000000,38.4100000000),3.0);\nkblOpening(ink,kblAt,fw,vec4(3.7700000000,4.7100000000,36.6000000000,38.4100000000),3.0);\n   c=mix(c,ink,mask);\n  }\n }\n\n if(kblFace==6){\n  float y=kblAt.y,u=kblAt.x;\n  float h=y-37.3593292236,peak=4.6889991760;\n  float nearSide=.5*8.7400248157*(1.-clamp(h/peak,0.,1.))-abs(u-.5*8.7400248157);\n  float taper=smoothstep(.175+.95*fw.x,.420+.95*fw.x,nearSide)*smoothstep(.172+.91*fw.y,.432+.91*fw.y,h);\n  vec3 ink=kblPaint(kblAt,fw,vec3(.346,.389,.405),vec3(.181,.196,.202),4.,peak-h,34.,2.);\n  // quiet timber on original side of gable end; physical cap remains outside this role.\n  c=mix(c,ink*(.938+.07*smoothstep(0.,2.5,h)),taper);\n }\n\n }else if(kblFace>=7){\n  // Neutral physical return lighting, not art on a plane: pan/trim normals and sampled eye matter.\n  if(kblFace==7){c=tint*.79+.014*vec3(.91,.90,.84);}\n  else if(kblFace==8){c=tint*(.93+.14*k);}\n  else{\n   vec3 v=normalize(cameraPosition-wp),r0=reflect(-v,n);\n   float sky=mix(.06,.25,smoothstep(-.18,.40,r0.y));\n   c=tint*(.86+.26*sky)+vec3(.017,.025,.028)*(.62+.38*sin(kblAt.y*1.12+wp.x*.16));\n  }\n }\n }\n",
  "snapshots": {
    "raw": {
      "incumbent": {
        "vertex": {
          "bytes": 609,
          "sha": "c6d7c48dc2263d3547330c173fb0d5f3516d7585b8e74f379aa3bd6bffe42aeb"
        },
        "fragment": {
          "bytes": 15330,
          "sha": "cfb4dc414bab0ceffa7f0f1e252edcf4981789a20da1abd65e57757b82a8ff60"
        }
      },
      "beauty": {
        "vertex": {
          "bytes": 1844,
          "sha": "3e3d7ac04864e351f3efd61340bfce68564b6304d1d3b63150cc6f879728ccc8"
        },
        "fragment": {
          "bytes": 23690,
          "sha": "36040da7995254c7cf2764eb8ed97920d28093630fd097b59c0a5046dc92ed23"
        }
      }
    },
    "linked": {
      "incumbent": {
        "vertex": {
          "bytes": 4948,
          "sha": "c19c40dd80993dedacdaa8be9b7a88b98f2fec06051380a4d7b52ddd183843d0"
        },
        "fragment": {
          "bytes": 23786,
          "sha": "902aa64ddef6a4b03f1ee22b3ee00005bcb8ac9faa29d6f3d8f979bc642ab374"
        }
      },
      "beauty": {
        "vertex": {
          "bytes": 6183,
          "sha": "5b2da73f438d8fffe1d7393faab889347ae91840d2cb5890128ab15b5cd5291f"
        },
        "fragment": {
          "bytes": 32146,
          "sha": "015760173a0d66253dc7a9b8495044518b5b24d541b94f50de24f3513f1a5848"
        }
      }
    }
  },
  "peers": {
    "G": {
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
        -33511.66796875,
        0,
        6568.609375,
        1
      ],
      "attached": [
        {
          "sha": "82b0e70cfb51e1520b71a2ed51c58567aec062d3571606ee8a5d11ddfa9e1c48",
          "bytes": 4906
        },
        {
          "sha": "e8177237a5a26adb4b477d43ef43a4470ea0aae4ca8c0d6992324cddc1787d54",
          "bytes": 31875
        }
      ],
      "bank": {
        "position": {
          "sha": "bad335ec0dbf24b60b78439d60bf3ee278ffbc46946012942436699009e0c98b",
          "bytes": 153228
        },
        "index": {
          "sha": "33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa",
          "bytes": 150528
        }
      }
    },
    "R": {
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
        -32500,
        0,
        7500,
        1
      ],
      "attached": [
        {
          "sha": "f106d6e3add81bf4b731bc845c1cb00357374444407070fd568afedde454c3f7",
          "bytes": 20334
        },
        {
          "sha": "94910ec89dd08d9e111c300e33639df4f595b171693afd362c8954621952432e",
          "bytes": 90916
        }
      ],
      "bank": {
        "position": {
          "sha": "781b840e4e36db964e4cf2f54f00fb786b2e6521853222445d9e5a56a9a65423",
          "bytes": 111096
        }
      }
    }
  },
  "opened": 58800,
  "openedSHA": "4a66de09d9aaf04d8b7cd0dd66143b8a8b0ac058e892ec3133a13199c4aade34",
  "packed": 4441,
  "packedSHA": "19caaa426ce89e588b0bc574ccc947c386d7051429de220f9ce8f889b2958a84",
  "tail": [
    {
      "name": "position",
      "file": "tail.position.f32",
      "count": 1200,
      "width": 3,
      "bytes": 14400,
      "sha256": "7c9ecb8c43bec5656c42d17f04caded386f818613b16484f1cc5f6c29c4af49f",
      "type": "f32"
    },
    {
      "name": "normal",
      "file": "tail.normal.f32",
      "count": 1200,
      "width": 3,
      "bytes": 14400,
      "sha256": "1c742136df1aecf6b1aed3aedaf5d72b5116a2881bcda6d34370363a082e9e3c",
      "type": "f32"
    },
    {
      "name": "color",
      "file": "tail.color.f32",
      "count": 1200,
      "width": 3,
      "bytes": 14400,
      "sha256": "0d5db77279d700e9f59ea2cbe6efd574988e5f99cd2570fdfc919acc7ad1852a",
      "type": "f32"
    },
    {
      "name": "uv",
      "file": "tail.uv.f32",
      "count": 1200,
      "width": 2,
      "bytes": 9600,
      "sha256": "e9a15a094703faaea3fdf53af7e04da21717008ab4bb228799712b2fced03c65",
      "type": "f32"
    },
    {
      "name": "topFlag",
      "file": "tail.topFlag.f32",
      "count": 1200,
      "width": 1,
      "bytes": 4800,
      "sha256": "24ddaa4710480313757f965c38d60208a334556cb244f830d5006a893edd8da7",
      "type": "f32"
    },
    {
      "name": "facadeStyle",
      "file": "tail.facadeStyle.u8",
      "count": 1200,
      "width": 1,
      "bytes": 1200,
      "sha256": "655a3ef0465a9f30fddf25f4dde0c19a05c6f9069b83961800c1944165955273",
      "type": "u8"
    }
  ],
  "oldCount": 28686,
  "totalCount": 29886,
  "physicalOpenings": 20,
  "keeper": [
    {
      "eye": [
        -33728.833411952466,
        65.60998317114354,
        7022.772497153665
      ],
      "V": [
        -0.9997934103012085,
        0.002135935239493847,
        -0.020214058458805084,
        0,
        -4.336808689942018e-19,
        0.9944636821746826,
        0.10508082062005997,
        0,
        0.02032659389078617,
        0.10505910962820053,
        -0.9942582249641418,
        0,
        -33864.61328125,
        -731.0103759765625,
        6293.75830078125,
        1
      ],
      "P": [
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
      "raf": 46
    },
    {
      "eye": [
        -33728.09578567359,
        65.70890962005808,
        7036.467590404493
      ],
      "V": [
        -0.9997947812080383,
        0.002133456524461508,
        -0.020144570618867874,
        0,
        1.734723475976807e-18,
        0.9944385886192322,
        0.10531827807426453,
        0,
        0.02025723084807396,
        0.10529666393995285,
        -0.9942345023155212,
        0,
        -33863.71484375,
        -734.3026123046875,
        6309.54052734375,
        1
      ],
      "P": [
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
      "raf": 50
    }
  ]
} as const;
