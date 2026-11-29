// A continuous CPU certificate, not a GPU sampler or a current shoreline
// claim. Values of two bilinear fields attain their extrema at the corners
// of any rectangle cut at both texel-centre grids.
const finite = Number.isFinite;
const list = (value, n) => Array.isArray(value) && value.length === n && value.every(finite);

function validate(field, binary = false) {
  if (!field || !list(field.origin, 2) || !list(field.spacing, 2) ||
      !field.spacing.every(v => v > 0) ||
      !Number.isSafeInteger(field.width) || !Number.isSafeInteger(field.height) ||
      field.width < 1 || field.height < 1 || !Number.isSafeInteger(field.width * field.height) ||
      !ArrayBuffer.isView(field.values) || field.values.length !== field.width * field.height)
    throw new TypeError('Invalid field grid or value count');
  for (const v of field.values)
    if (!finite(v) || (binary && v !== 0 && v !== 1)) throw new TypeError('Invalid scalar or authority value');
  return field;
}

function breakpoints(min, max, axis, specs) {
  const values = new Set([min, max]);
  for (const [f, shift] of specs) {
    const o = f.origin[axis], d = f.spacing[axis], n = axis ? f.height : f.width;
    for (let i = Math.max(0, Math.floor((min-o)/d-shift)); i <= (shift===0?n:n-1) && o+(i+shift)*d < max; i++) {
      const k = o+(i+shift)*d;
      if (k > min) values.add(k);
    }
  }
  return [...values].sort((a, b) => a-b);
}

function axisIndex(f, coordinate, axis) {
  const n = axis ? f.height : f.width, t = Math.min(n-1, Math.max(0,
    (coordinate-f.origin[axis])/f.spacing[axis]-.5));
  const lo = Math.floor(t);
  return [lo, Math.min(lo+1,n-1), t-lo];
}

function value(f, x, y) {
  const [i, i1, u] = x, [j, j1, v] = y, w = f.width, a = f.values;
  return (a[j*w+i]*(1-u)+a[j*w+i1]*u)*(1-v) + (a[j1*w+i]*(1-u)+a[j1*w+i1]*u)*v;
}
function extremum(f, xs, ys, i, j, which) {
  return which(value(f,xs[i],ys[j]), value(f,xs[i+1],ys[j]),
    value(f,xs[i],ys[j+1]), value(f,xs[i+1],ys[j+1]));
}

function permitted(f, x, z) {
  const i = Math.floor((x-f.origin[0])/f.spacing[0]), j = Math.floor((z-f.origin[1])/f.spacing[1]);
  return i >= 0 && j >= 0 && i < f.width && j < f.height && f.values[j*f.width+i] === 1;
}

/**
 * Sensitive case: proposed wet value strictly above wetThreshold and old
 * ground value at or above dryThreshold outside the independently sealed
 * authority. A rectangle with possible independent maxima is conservatively
 * unresolved, even if the two maxima do not occur at the same point.
 *
 * Coordinates are world-space metres. Origin is the before-first-texel edge;
 * bilinear fields use clamped edge texels inside the supplied audit bounds.
 * The caller must audit the entire effect bounds and apply any shader/native
 * numerical margins. Authority is piecewise constant in its own square grid.
 */
export function certifyWetScope(inputs) {
  const p=certifyChange(inputs,false);
  return {rectangles:p.rectangles,possibleWet:p.possible,unauthorizedWet:p.unauthorized,
    unresolved:p.unresolved,areaUpperBound:p.areaUpperBound,maxOldOnUnauthorized:p.extremeOld};
}

/**
 * The converse check for a newly land-capable bank. Stock is wet strictly
 * below its land threshold and the candidate is land at or above its own
 * threshold. A boundary roundoff cannot silently turn water into contact.
 * As with the wet certificate this is only a conservative continuous CPU
 * scope bound, not a real shoreline, render, grade or hardware proof.
 */
export function certifyDryScope({stockLandThreshold,candidateLandThreshold,...inputs}) {
  const p=certifyChange({...inputs,dryThreshold:stockLandThreshold,wetThreshold:candidateLandThreshold},true);
  return {rectangles:p.rectangles,possibleDry:p.possible,unauthorizedDry:p.unauthorized,
    unresolved:p.unresolved,areaUpperBound:p.areaUpperBound,minOldOnUnauthorized:p.extremeOld};
}

function certifyChange({
  stock, candidate, authority, bounds, dryThreshold, wetThreshold,
  stockMargin = 0, candidateMargin = 0, maxRectangles = 2_000_000,
},makeDry) {
  [stock, candidate].forEach(f => validate(f)); validate(authority,true);
  if (!list(bounds,4) || bounds[0] >= bounds[2] || bounds[1] >= bounds[3] ||
      ![dryThreshold,wetThreshold,stockMargin,candidateMargin].every(finite) ||
      stockMargin < 0 || candidateMargin < 0 || !Number.isSafeInteger(maxRectangles) || maxRectangles < 1)
    throw new RangeError('Invalid scope bounds, thresholds or rectangle ceiling');
  const specs = [[stock,.5],[candidate,.5],[authority,0]];
  const x = breakpoints(bounds[0],bounds[2],0,specs), z = breakpoints(bounds[1],bounds[3],1,specs);
  const rectangles = (x.length-1)*(z.length-1);
  if (!Number.isSafeInteger(rectangles) || rectangles > maxRectangles)
    throw new RangeError('Rectangle ceiling exceeded');
  const cx = x.map(v=>axisIndex(candidate,v,0)), cz = z.map(v=>axisIndex(candidate,v,1));
  const sx = x.map(v=>axisIndex(stock,v,0)), sz = z.map(v=>axisIndex(stock,v,1));
  let possible=0, unauthorized=0, unresolved=0, areaUpperBound=0;
  let extremeOld=makeDry?Infinity:-Infinity;
  const oldLimit=makeDry?Math.min:Math.max;
  for(let j=0;j<z.length-1;j++)for(let i=0;i<x.length-1;i++){
    const newer=extremum(candidate,cx,cz,i,j,Math.max)+candidateMargin;
    if(makeDry?newer<wetThreshold:newer<=wetThreshold)continue;
    possible++;
    if(permitted(authority,(x[i]+x[i+1])*.5,(z[j]+z[j+1])*.5))continue;
    unauthorized++;
    const old=extremum(stock,sx,sz,i,j,oldLimit);
    extremeOld=oldLimit(extremeOld,old);
    if(makeDry?old-stockMargin<dryThreshold:old+stockMargin>=dryThreshold){
      unresolved++;
      areaUpperBound+=(x[i+1]-x[i])*(z[j+1]-z[j]);
    }
  }
  return {rectangles,possible,unauthorized,unresolved,areaUpperBound,extremeOld:finite(extremeOld)?extremeOld:null};
}

/**
 * Necessary exact topological witness for joining two bilinear interpolation
 * cells at one registered level. x/z are native integer sample-grid offsets,
 * corners are 00, 10, 01, 11. Does not claim either in-cell contour is the
 * connected branch a caller intends or that the coastline is real.
 */
export function sharedBilinearIsolineEdge(a,b,level) {
  const valid=c=>c&&Number.isSafeInteger(c.x)&&Number.isSafeInteger(c.z)&&list(c.corners,4);
  if(!valid(a)||!valid(b)||!finite(level))throw new TypeError('Invalid shared bilinear cells or level');
  if(a.x===b.x&&a.z===b.z)throw new RangeError('This witness needs two distinct cells');
  const common=[];
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const x=a.x+i,z=a.z+j,k=x-b.x,l=z-b.z;
    if(k<0||k>1||l<0||l>1)continue;
    const p=a.corners[j*2+i],q=b.corners[l*2+k];
    if(p!==q)throw new Error('Shared sample bytes disagree');
    common.push({x,z,value:p});
  }
  if(!common.length)return {kind:'disjoint',intersects:false};
  if(common.length===1){
    const [corner]=common;
    return {kind:'corner',intersects:corner.value===level,corner};
  }
  const [p,q]=common;
  const aLevel=p.value-level,bLevel=q.value-level;
  if(aLevel===0&&bLevel===0)return {kind:'edge',intersects:true,entire:true,start:p,end:q};
  if(aLevel*bLevel>0||p.value===q.value)return {kind:'edge',intersects:false,entire:false,start:p,end:q};
  const t=(level-p.value)/(q.value-p.value);
  return {kind:'edge',intersects:true,entire:false,start:p,end:q,at:[p.x+(q.x-p.x)*t,p.z+(q.z-p.z)*t]};
}
