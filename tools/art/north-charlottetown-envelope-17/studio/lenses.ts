export const cameras={
 front:{eye:[-16.2,16.2,40.4],look:[15.1,4.9,-2.3]},
 wing:{eye:[51.5,14.6,33.6],look:[15.5,4.9,-2.7]},
 roof:{eye:[49.0,42.8,-44.7],look:[16.5,4.7,-2.9]},
 detail:{eye:[-3.5,5.4,10.0],look:[4.2,4.5,-0.5]},
} as const;
export const lensSpec=Object.freeze({fov:38,width:1200,height:760,near:.15,far:195});
