type Status='open'|'baseline'|'option'|'closed';
type Candidate=Readonly<{eligible:()=>boolean;release:()=>void}>;

/**
 * Offer an independently prepared enhancement without delaying trusted Start
 * or tying incumbent readiness to its request. The phase only moves forward.
 * No upgrade or retry after sealing. A no-longer-live option can only degrade
 * to baseline; the owner releases its own baseline separately.
 */
export function makeSealOnlyOption<T extends Candidate>() {
  let phase:Status='open';
  let candidate:T|undefined;
  const canUse=(o:T|undefined)=>{
    try{return o?.eligible()===true;}catch{return false;}
  };
  const release=(value:T|undefined)=>{try{value?.release();}catch{/* cleanup cannot block baseline */}};
  const drop=()=>{
    const saved=candidate;
    candidate=undefined;
    release(saved);
  };
  return {
    mayPrepare:()=>phase==='open',
    offer(value:T) {
      if (candidate===value) return phase==='open';
      if (phase!=='open'||candidate||!canUse(value)){release(value);return false;}
      candidate=value;
      return true;
    },
    seal() {
      if(phase!=='open')return false;
      phase=canUse(candidate)?'option':'baseline';
      if(phase==='baseline')drop();
      return true;
    },
    current(keep=(o:T)=>o.eligible()) {
      if(phase!=='option'||!candidate)return undefined;
      let ok=false;
      try{ok=keep(candidate);}catch{/* One-way degradation. */}
      if(ok)return candidate;
      phase='baseline';drop();return undefined;
    },
    close() {
      if(phase==='closed')return;
      phase='closed';drop();
    },
    status:()=>phase as Status
  };
}
