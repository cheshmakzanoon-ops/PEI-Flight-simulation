import {EDGES} from './shell.ts';
import {ENTRY} from './entry.ts';
const e=EDGES[ENTRY.side];
export const studioGradeM=1.11;
export const lenses=Object.freeze({
 street:{eye:[48,12.6,38],look:[15.0,2.62,-9.5]},
 front:{eye:[15.8,9.6,32.5],look:[15.8,2.58,-3]},
 roof:{eye:[41,42,23],look:[15.5,2.37,-10.3]},
 entry:{eye:e.point(7.45,3.93,7.6),look:e.point(4.25,2.19,0)},
 detail:{eye:[17.4,4.4,13.3],look:[13.4,2.31,0]},
} as const);
export const lensSpec=Object.freeze({fov:48,width:1200,height:760,near:.15,far:150});
