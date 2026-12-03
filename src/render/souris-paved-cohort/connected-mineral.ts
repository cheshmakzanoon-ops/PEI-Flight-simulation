import {prepareWestRoad} from '../souris-west-road/prepare-west-road.ts';
import {trialPavedSource} from './trial-material.ts';
import witness from './TRIAL-WITNESS.json';
export function prepareConnectedMineral(request:Parameters<typeof prepareWestRoad>[0]){
 return prepareWestRoad({...request,compoundFinish:{build:(v,f)=>trialPavedSource(v,f,8424),
   checks:witness.patched as [string,string],name:'souris-connected-mineral-v2'}});
}
