/** Detached fixed studio lenses, not the in-game Chase/Wide or geographic poses. */
export const cameras={
 front:{eye:[-11.2,8.5,22.0],look:[6.8,2.8,-5.5]},
 wing:{eye:[26.0,8.4,17.6],look:[7.8,2.78,-5.4]},
 roof:{eye:[25.5,30.9,-28.5],look:[7.7,3.25,-6.8]},
 detail:{eye:[-8.8,4.8,-6.5],look:[.05,1.93,-6.82]},
} as const;
export const lensSpec=Object.freeze({fov:38,width:1200,height:760,near:.15,far:150});
