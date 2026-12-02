/** Offline evidence screen, not a plant placement rule or a terrain shader. */
export type DateCell=Readonly<{red:number;nir:number;sceneClass:number}>;
export type PointSupport=Readonly<{firstHigh:number;secondHigh:number;multiHigh:number;ground:number}>;
export type Cell=Readonly<{
 /** One registered 1 m game-space reference centre, not a 1 m optical observation. */
 x:number;z:number;surfaceM:number;terrainM:number;landClassSupported:boolean;
 /** Maps either the existing infrastructure intersection or an unverified guard. */
 protect:boolean;
 early:DateCell;late:DateCell;points?:PointSupport;
}>;
export type Window=Readonly<{
 earlyId:string;lateId:string;earlyDate:string;lateDate:string;
 redNirMetres:10;sceneClassMetres:20;terrainMetres:1;
 earlyBoaAlreadyApplied:true;lateBoaAlreadyApplied:true;reflectanceGain:0.0001;remainingOffsetDN:0;
}>;
export type Hypothesis='retained'|'low-vegetation-context'|'potential-vegetation-mass';
export type Evidence=Readonly<{x:number;z:number;kind:Hypothesis;why:string;opticalIndices?:readonly [number,number];
 terrainResidualM?:number}>;
const validPixel=(x:number)=>Number.isInteger(x)&&x>=0&&x<=65535;
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
function utc(s:string){
 if(!datePattern.test(s))return;
 const t=Date.parse(s+'T00:00:00.000Z');
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==s)return;
 return t;
}
/** Date identity and calibration are checked at the window, not guessed from pixels.
 * License/identity/CRS/geometry custody still belongs to the acquisition. */
export function assertWindow(w:Window){
 const a=utc(w.earlyDate),b=utc(w.lateDate);
 if(typeof w.earlyId!=='string'||typeof w.lateId!=='string'||!w.earlyId.trim()||!w.lateId.trim()||
    w.earlyId.trim()===w.lateId.trim()||a===undefined||b===undefined||b-a<21*864e5||
    w.redNirMetres!==10||w.sceneClassMetres!==20||w.terrainMetres!==1||
    w.earlyBoaAlreadyApplied!==true||w.lateBoaAlreadyApplied!==true||w.reflectanceGain!==.0001||w.remainingOffsetDN!==0)throw Error('Unregistered spectral window');
}
function index(p:DateCell){
 if(!validPixel(p.red)||!validPixel(p.nir)||!validPixel(p.sceneClass)||p.sceneClass>11)
  throw Error('Invalid literal optical cell');
 if(p.red===0||p.nir<=1000||p.sceneClass!==4)return;
 // Inputs are COG values with BOA offset already applied; do not subtract
 // the older product offset again. The common gain cancels from NDVI.
 return (p.nir-p.red)/(p.nir+p.red);
}
function support(p:PointSupport|undefined){
 return !!p&&[p.firstHigh,p.secondHigh,p.multiHigh,p.ground].every(n=>Number.isSafeInteger(n)&&n>=0)&&
  p.firstHigh>=12&&p.secondHigh>=12&&p.multiHigh>=8&&p.ground>=10&&p.multiHigh<=p.firstHigh+p.secondHigh;
}
export function admitCell(c:Cell):Evidence{
 if(!Number.isFinite(c.x)||!Number.isFinite(c.z)||!Number.isFinite(c.surfaceM)||!Number.isFinite(c.terrainM)||
  typeof c.protect!=='boolean'||typeof c.landClassSupported!=='boolean')throw Error('Invalid registered geometric cell');
 const old=(why:string):Evidence=>({x:c.x,z:c.z,kind:'retained',why});
 if(c.protect||!c.landClassSupported)return old('guarded or unmapped');
 const a=index(c.early),b=index(c.late);
 if(a===undefined||b===undefined)return old('two clear calibrated optical cells required');
 const delta=c.surfaceM-c.terrainM;
 const lock={x:c.x,z:c.z,opticalIndices:[a,b]as const,terrainResidualM:delta};
 if(c.surfaceM<=0||c.terrainM<=0)return old('non-positive elevation is outside this screening protocol');
 if(a>.43&&b>.49&&Math.abs(delta)<=.55)return {...lock,kind:'low-vegetation-context',why:'two clear dates and low relief'};
 if(a>.48&&b>.51&&delta>2.8&&delta<22){
  if(support(c.points))return {...lock,kind:'potential-vegetation-mass',why:'raised volume with ground and two point-source groups'};
  return old('raised surface lacks required point support');
 }
 return old('no independent evidence threshold passed');
}
/** Deterministic row-major output with no repeated coordinates. */
export function screen(w:Window,rows:readonly Cell[]){
 assertWindow(w);
 if(!rows.length||rows.length>250_000)throw Error('Unexpected reference window size');
 const output:Evidence[]=[];
 let x=-Infinity,z=-Infinity;
 for(const cell of rows){
  if(cell.z<z||cell.z===z&&cell.x<=x)throw Error('Unordered or duplicate centre');
  output.push(admitCell(cell));
  x=cell.x;z=cell.z;
 }
 return output;
}
