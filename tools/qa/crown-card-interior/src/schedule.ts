export const schedule=[
 {key:'calibration-center',caseNo:0,eye:[0,0,-10],block:0},
 {key:'lateral-left',caseNo:0,eye:[-.90,0,-10],block:0},{key:'lateral-step-l',caseNo:0,eye:[-.45,0,-10],block:0,step:true},{key:'lateral-center',caseNo:0,eye:[0,0,-10],block:0,step:true},{key:'lateral-step-r',caseNo:0,eye:[.45,0,-10],block:0,step:true},{key:'lateral-right',caseNo:0,eye:[.90,0,-10],block:0},
 ...[1,2,3,4,5,6,7,8,9].map(n=>({key:'advance-'+n,caseNo:1,eye:[0,0,-10+.5*n],block:0,step:true})),
 {key:'calibration-advance',caseNo:1,eye:[0,0,-5],block:0},
 {key:'oblique',caseNo:2,eye:[1.25,3,-7],block:0},
 {key:'foreground15',caseNo:3,eye:[0,0,-10],block:15},
 {key:'behind16',caseNo:4,eye:[0,0,-10],block:16},
 {key:'foreign12',caseNo:5,eye:[0,0,-10],block:0},
 {key:'stale-and-poison',caseNo:6,eye:[0,0,-10],block:0},
 {key:'wrong-and-tie',caseNo:7,eye:[0,0,-10],block:0}
];
