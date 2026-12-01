import {ART}from './asset.generated.ts';
import {MATERIAL}from './material.generated.ts';
export type ReleasedAdmission=Readonly<{base:string;packet:string;buildScope:string;stockReceipt:string;editedReceipt:string}>;
/** Optical approval pins the exact source and two original-player views.
 * Runtime admission still checks the live geometry, original road and program. */
const REVIEWED:ReleasedAdmission={
 base:'7b30f26ce4563b2bb4d4a3c68ac1b6434d706fff',
 packet:'5877bb564e26fe6497d9d483e8fc0d97e258d50a98d1abee215b2ef3ff67e56c',
 buildScope:'a6f8d60ae2c2ba5bf5bb64242e64c881936e85bb19ff753a4a16e7c60e92a0af',
 stockReceipt:'4475a93935f866d658cd50b64aa02c3c1fb9a00f51a306bae28410d42d30125d',
 editedReceipt:'7841f7b4e64c00089fc10811c215bb3a3f9e26df5811f3aa5d49402d9244e766',
};
const digest=(v:string)=>/^[a-f0-9]{64}$/.test(v);
export function accepted(x:ReleasedAdmission|null){
 return !!x&&x.base===ART.worldBase&&x.packet===ART.wireSHA&&x.buildScope===MATERIAL.assetAndProgramCurve&&digest(x.stockReceipt)&&digest(x.editedReceipt)&&
  x.stockReceipt!==x.editedReceipt&&x.stockReceipt!==ART.sourceArt&&x.editedReceipt!==ART.sourceArt;
}
export const hasIndependentOlearyExteriorApproval=()=>accepted(REVIEWED);
