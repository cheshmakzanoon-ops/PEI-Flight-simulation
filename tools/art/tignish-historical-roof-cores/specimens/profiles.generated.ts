/** Generated deterministic source from the exact no-height support receipt. */
export const COVERAGE_RECEIPT="8c33d9198e73ff5c640b5226373913ddd97f0f8ce2a3fde600f75ace48476bbe";
export const TIGNISH_HISTORICAL_CORE_ORDINALS=Object.freeze([48,354,371] as const);
export const TIGNISH_HISTORICAL_UNMODELED=Object.freeze([90,237,262,573] as const);
const P=Object.freeze({
 48:Object.freeze({ordinal:48,cells:Object.freeze([-6, 19, -7, 7] as const),coefficients:Object.freeze([-0.005127308994138596, 0.3442902184937543, 0.39699825899949304] as const)}),
 354:Object.freeze({ordinal:354,cells:Object.freeze([-10, 10, -7, 7] as const),coefficients:Object.freeze([0.0019450135367008112, 0.5210521021700095, 0.5010831171930329] as const)}),
 371:Object.freeze({ordinal:371,cells:Object.freeze([-9, 9, -5, 3] as const),coefficients:Object.freeze([-0.001490964004100786, 0.3968039511601409, 0.399719970902441] as const)}),
} as const);
export function profileFor(ordinal:number){
 return Number.isSafeInteger(ordinal)&&Object.hasOwn(P, ordinal)?P[ordinal as keyof typeof P]:undefined;
}
