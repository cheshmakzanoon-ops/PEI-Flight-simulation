import{writeFileSync}from'node:fs';
import {BRIDGE_LENGTH as L,BRIDGE_SUPPORTS,BRIDGE_DECK_CONTROLS,bridgeAt,visualBridgeAt,bridgeGirderDepth} from '../../../src/sim/confederation.ts';
import {geographic} from '../../../src/sim/geo.ts';
const root=process.argv[2];if(!root)throw Error('Usage: node export-controls.mjs OUTPUT_DIR');
const points=[];for(let d=-2750;d<=0;d++){const p=bridgeAt(L+d),{lon,lat}=geographic(p.x,p.z);points.push([d,lon,lat,p.y,p.dx,p.dz,p.x,p.z]);}
writeFileSync(root+'/profile-control.json',JSON.stringify({length:L,control:BRIDGE_DECK_CONTROLS,supports:BRIDGE_SUPPORTS.filter(p=>p.station>L-2750).map(x=>({...x,d:x.station-L,depth:bridgeGirderDepth(x.station)})),points}));
const profile=[];for(let d=-2250;d<=0;d+=.125)profile.push([d,bridgeAt(L+d).y,visualBridgeAt(L+d).y]);writeFileSync(root+'/product-profile.json',JSON.stringify(profile));
