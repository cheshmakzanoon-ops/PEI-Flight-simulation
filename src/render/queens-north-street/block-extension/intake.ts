import {loadSignedTail,optionalSigned} from '../../summerside-block/tail-reader.ts';
import {EXTENT_406} from './extent.generated.ts';

export function read406(u:URL,signal:AbortSignal,origin=location.origin,request=fetch){
 return optionalSigned(signal,s=>loadSignedTail(u,EXTENT_406.pack,'NS406001',s,origin,request),8000);
}
