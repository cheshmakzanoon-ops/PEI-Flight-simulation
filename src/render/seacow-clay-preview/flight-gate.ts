/** A material-only flight lease. A warmed program may not alter a flight
 * after the pilot has trusted Begin with the old frame on screen.
 */
export type SceneStamp = Readonly<{
  inSupportedDispatchOrFlight: boolean;
  validatedStockReceiver: object | undefined;
  linkedMaterial: object | undefined;
  contextHealthy: boolean;
}>;
type Pair = readonly [object,object];
const pair = (s:SceneStamp):Pair|undefined =>
  s.inSupportedDispatchOrFlight && s.contextHealthy&&s.validatedStockReceiver&&s.linkedMaterial
  ? [s.validatedStockReceiver,s.linkedMaterial] : undefined;
const same=(a:Pair|undefined,b:Pair|undefined)=>
  !!a&&!!b&&a[0]===b[0]&&a[1]===b[1];

export class MaterialFlightGate {
  private presented:Pair|undefined;
  private chosen:Pair|undefined;
  private state:'dispatch'|'committed'|'failed'='dispatch';

  /** Call only after the ordinary Dispatch render actually completed. */
  dispatchShown(s:SceneStamp){
    this.state='dispatch';this.chosen=undefined;this.presented=pair(s);
  }
  /** Use at the trusted begin transition, not a load-promise then callback. */
  begin(s:SceneStamp){
    if(this.state!=='dispatch')return false;
    const next=pair(s),match=same(this.presented,next);
    this.state=match?'committed':'failed';
    this.chosen=match?next:undefined;
    this.presented=undefined;
    return match;
  }
  /** Once a structural conflict occurs the rest of this flight stays stock. */
  canDraw(s:SceneStamp){
    if(this.state!=='committed')return false;
    if(!same(this.chosen,pair(s))){
      this.state='failed';this.chosen=undefined;return false;
    }
    return true;
  }
  /** Destruction, alternate profiles, and context loss cannot revive mid-air. */
  clear(){
    this.state='failed';this.chosen=undefined;this.presented=undefined;
  }
}
