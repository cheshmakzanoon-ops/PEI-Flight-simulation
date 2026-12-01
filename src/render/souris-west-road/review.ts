// This gate identifies the independently judged isolated road finish only.
// Normal combined and optional-Q HTTP failure trials belong in release proof,
// not this runtime gate. It makes no combined native or release claim.
const R_ONLY_OPTICAL_RECEIPT='4522be5feb6a4efd8d53060f989aa6bd1b1cfe1903e392d70bf9a47670a19687' as const;
export const SOURIS_WEST_ROAD_REVIEWED:typeof R_ONLY_OPTICAL_RECEIPT|null=R_ONLY_OPTICAL_RECEIPT;
export const hasSourisWestRoadReview=()=>SOURIS_WEST_ROAD_REVIEWED===R_ONLY_OPTICAL_RECEIPT;
