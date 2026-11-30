import type {Material,WebGLRenderer} from 'three';

export type AggregateEpoch={handle?:WebGLTexture};
type Route={material:Material;unit:number;events:WebGLTexture[]};
export type AggregateBind=Readonly<{unit:number;target:number;observedNativeBind:boolean}>;
type Bind=WebGLRenderer['state']['bindTexture'];

/** No texture binds of our own. Observe the stock r187 public state method
 * and its literal native outgoing binding synchronous at one owned leaf. */
export function observeInactiveAggregate(r:WebGLRenderer,g:WebGL2RenderingContext,
 selected:()=>Material|undefined,epoch:AggregateEpoch){
 const s=r.state,base=s?.bindTexture,bind=g.bindTexture;
 if(typeof base!=='function'||typeof bind!=='function')throw Error('no original renderer 2D sampler state');
 const ledger:Route[]=[];
 let route:Route|undefined,broken=false;
 const native:typeof bind=function(this:WebGL2RenderingContext,...a){
  if(route){
   if(this!==g||a[0]!==g.TEXTURE_2D||!a[1]||g.getParameter(g.ACTIVE_TEXTURE)!==g.TEXTURE0+route.unit||
      route.events.length)broken=true;
   else route.events.push(a[1]);
  }
  Reflect.apply(bind,this,a);
 };
 const stock:Bind=function(this:typeof s,...a:Parameters<Bind>){
  const t=selected();
  if(!t||a[0]!==g.TEXTURE_2D||a[1]!==undefined)return Reflect.apply(base,this,a);
  const slot=a[2];
  if(this!==s||!Number.isInteger(slot)||Number(slot)<g.TEXTURE0||
     Number(slot)>=g.TEXTURE0+Number(g.getParameter(g.MAX_COMBINED_TEXTURE_IMAGE_UNITS))||route||ledger.length>=32){
   broken=true;return Reflect.apply(base,this,a);
  }
  const row:Route={material:t,unit:Number(slot)-g.TEXTURE0,events:[]};ledger.push(row);
  route=row;
  try{return Reflect.apply(base,this,a);}
  finally{route=undefined;}
 };
 const still=()=>!broken&&r.state===s&&s.bindTexture===stock&&g.bindTexture===native;
 const close=()=>{
  if(s.bindTexture===stock)s.bindTexture=base;
  if(g.bindTexture===native)g.bindTexture=bind;
 };
 try{
  g.bindTexture=native;s.bindTexture=stock;
  if(!still())throw Error('foreign renderer 2D sampler callback');
 }catch(e){close();throw e;}
 return Object.freeze({
  still,close,
  prove(m:Material,unit:number,handle:WebGLTexture):AggregateBind{
   // The unsigned author variable is not authority. Connect the actual r187
   // undefined-texture setter at this material/unit to its physical handle.
   const rows=ledger.filter(v=>v.material===m&&v.unit===unit);
   if(!still()||rows.length!==1)throw Error('no unique normal undefined aggregate sampler binding');
   const rs=rows[0],actual=rs.events[0];
   if((actual&&actual!==handle)||(!actual&&epoch.handle!==handle)||
      (epoch.handle!==undefined&&epoch.handle!==handle))throw Error('unknown/changed r187 inactive aggregate texture handle');
   // On the first old arm an observed real ID is mandatory. No witnesses
   // are imported from a previous browser, pose or saved receipt.
   if(!epoch.handle){
    if(!actual)throw Error('first inactive aggregate texture was only cached');
    epoch.handle=actual;
   }
   return Object.freeze({unit,target:g.TEXTURE_2D,observedNativeBind:!!actual});
  }
 });
}
export type AggregateObserver=ReturnType<typeof observeInactiveAggregate>;
