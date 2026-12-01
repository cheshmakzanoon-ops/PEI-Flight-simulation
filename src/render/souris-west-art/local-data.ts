import coreURL from './west-sash-core.swr?url';
export async function readWestCore(signal:AbortSignal){
 if(signal.aborted)return;
 const response=await fetch(coreURL,{signal,cache:'default'});
 if(!response.ok)return;
 const payload=await response.arrayBuffer();
 if(!signal.aborted&&payload.byteLength===28816)return payload;
}
