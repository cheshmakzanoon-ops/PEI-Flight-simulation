export const lenses={
 front:{eye:[-1.8,18.2,44.5],look:[9.2,4.65,-1.4]},
 street:{eye:[-24,14.5,34.4],look:[7.3,4.72,-1.5]},
 roof:{eye:[36.8,43.8,32.1],look:[8.4,4.61,-1.1]},
 entry:{eye:[-13.8,5.6,-7.7],look:[-3.89,3.05,-5.15]},
 detail:{eye:[-.25,4.9,10.55],look:[3.05,2.44,.03]},
} as const;
export const lensSpec=Object.freeze({fov:38,width:1200,height:760,near:.15,far:170});
