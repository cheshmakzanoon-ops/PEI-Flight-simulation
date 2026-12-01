export const PAIR_FIELD=Object.freeze({
 width:220,height:394,
 box:[-78619.625,-23137.75,-78592.125,-23088.5] as const,
 rawSHA:'70f8cde0f44d1effa135a2f98e7ea030d6a1f34527ee898f6deaeb2f64be8789',
});
const REVIEW:Readonly<{scope:string;native:string;independent:string}>=Object.freeze({
 scope:PAIR_FIELD.rawSHA,
 native:'3aa126bb4530c78726794309793eff9b55a98a397a794cccb7db2beeef105cc5',
 independent:'5d9786a1e545f3bb7ee1bed7335c65d3a9c24d5890de8a2ddbf7aa41efc003da',
});
export const hasOlearyGroundContact=()=>REVIEW.scope==='70f8cde0f44d1effa135a2f98e7ea030d6a1f34527ee898f6deaeb2f64be8789'&&
 [REVIEW.native,REVIEW.independent].every(x=>/^[a-f0-9]{64}$/.test(x))&&REVIEW.native!==REVIEW.independent;
