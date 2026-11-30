import {resolve} from 'node:path';
const player=process.env.PLAYER_ROOT;
if(!player)throw Error('PLAYER_ROOT is required to link the exact Three.js road shader.');
export default {resolve:{alias:{'@stock-road-surface':resolve(player,'src/render/road-surface.ts')}}};
