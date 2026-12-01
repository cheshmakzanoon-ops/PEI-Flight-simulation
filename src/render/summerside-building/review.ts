import {BROAD} from './broad-wire.ts';
import {SOURCE_264} from './signed-stock-facade.ts';
const EXACT_REVIEW={
 artwork:'f89854915fc7a4ddcb0c17b5d41eb5ddaeb1f2f5c1100c9f077815fe563f1aba',
 source:'b88c120e29513f42f5ad6e272981c21627b38634de29e5f9b3939a57a06fbe67',
 native:'f83d2759a1e7d54a0fcd687d3feafa790b594154c75fd50d2536b04b6a849a11',
 independent:'9e314680fa4e8ae1e51b6aad4e07b88625a0e49a3a16633b9b5a840d07a049a8',
};
/** Authored walls only, on the one exact source patch seen in both native
 * captures. The live road/grade/building prerequisites remain separate. */
export const reviewedSummerFacade=EXACT_REVIEW.artwork===BROAD.packed&&EXACT_REVIEW.source===SOURCE_264.chunk&&
 /^[a-f0-9]{64}$/.test(EXACT_REVIEW.native)&&/^[a-f0-9]{64}$/.test(EXACT_REVIEW.independent)&&
 EXACT_REVIEW.native!==EXACT_REVIEW.independent;
