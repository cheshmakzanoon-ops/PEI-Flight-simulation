export const cameras={
 front:{eye:[-11.0,12.8,29.6],look:[11.2,3.3,-2.6]},
 wing:{eye:[38.5,12.1,26.0],look:[12.8,3.7,-2.15]},
 roof:{eye:[37.9,31.8,-33.5],look:[12.2,3.6,-3.4]},
 detail:{eye:[3.7,4.9,9.0],look:[6.5,3.5,0]},
} as const;
export const lensSpec=Object.freeze({fov:38,width:1200,height:760,near:.15,far:195});
