/** Preview idle binding. The global world-stream promises gate the original
 * warm proof only. After warm, readiness depends on people-visible route
 * and the exact local scene owners; unrelated requests don't yank the hint. */
export type GeorgetownIdle = Readonly<{
 site:string;mode:string;view:number;agl:number;dispatchBound:boolean;dispatchSettle:boolean;
 peers:boolean;time:number;travel:number;sim:string;
}>;
export function isBoundPreviewDispatch(a:GeorgetownIdle):boolean{
 return a.dispatchBound&&a.site==='georgetown-low'&&a.mode==='dispatch'&&a.view===0&&a.peers&&
   a.time===0&&a.travel===0&&a.sim==='flying'&&Number.isFinite(a.agl)&&a.agl>=35&&a.agl<=165;
}
export function canProvePreviewWarm(a:GeorgetownIdle):boolean{
 return a.dispatchSettle&&isBoundPreviewDispatch(a);
}
export function mayAcceptPreviewStart(a:GeorgetownIdle,trusted:boolean,localNativeReady:boolean):boolean{
 return trusted&&localNativeReady&&isBoundPreviewDispatch(a);
}
