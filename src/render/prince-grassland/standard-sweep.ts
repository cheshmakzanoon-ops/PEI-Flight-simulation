import {DEFAULT_FLIGHT_CONDITIONS,FIXED_STEP,SURVEY_AIRFRAME} from '../../sim/flight.ts';

// Outward-rounded enclosure of the 23 exact Float32 q7-8 parent cells.
// The highest of their signed old contact/raised faces is 15.562857m.
const X0=-54403,X1=-54075,Z0=-16720,Z1=-16457;
const horizontalReserve=16,groundCeiling=15.58,verticalReserve=2;
// The capped 12-step ordinary frame cannot move farther than this even if
// the lease is lost before any of the current frame's contact points exist.
const budget=12*FIXED_STEP;
const prospectiveTravel=budget*(160+Math.hypot(DEFAULT_FLIGHT_CONDITIONS.windEastMps,DEFAULT_FLIGHT_CONDITIONS.windNorthMps));
const prospectiveDrop=budget*145*Math.sin(.95);
type Point={x:number;y:number;z:number;status:string};

/** Loss may return to stock only if no pending physics step could have
 * touched the patch differently. Include every solver endpoint: the
 * ordinary solver samples contact at each of these exact positions. */
export class PrinceStandardSweep{
 private x0=Infinity;private x1=-Infinity;
 private z0=Infinity;private z1=-Infinity;
 private vertical=Infinity;
 private allAir=true;private valid=true;private n=0;
 constructor(p:Point){this.include(p);}
 include(p:Point){
  if(![p.x,p.y,p.z].every(Number.isFinite)){this.valid=false;return;}
  this.n++;
  this.x0=Math.min(this.x0,p.x);this.x1=Math.max(this.x1,p.x);
  this.z0=Math.min(this.z0,p.z);this.z1=Math.max(this.z1,p.z);
  this.vertical=Math.min(this.vertical,p.y);
  this.allAir&&=p.status==='flying';
 }
 canRetire(beforeSolver=false):boolean{
  if(!this.valid||!this.n)return false;
  const reach=horizontalReserve+(beforeSolver?prospectiveTravel:0);
  if(this.x1+reach<X0||this.x0-reach>X1||this.z1+reach<Z0||this.z0-reach>Z1)return true;
  return this.allAir&&this.vertical-(beforeSolver?prospectiveDrop:0)>groundCeiling+SURVEY_AIRFRAME.gearHeightM+verticalReserve;
 }
}
