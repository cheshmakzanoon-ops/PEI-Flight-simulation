import assert from 'node:assert/strict';
import{test}from'node:test';
import{ordinaryCohortExpansion as next,frameSettler} from '../src/render/summerside-building/dispatch-continuity.ts';
test('normal-only pre-dispatch progress old whole/wharf/station modes cannot regress or substitute a bank',()=>{
 assert(next('whole','near-wharf-ordinary'));assert(next('whole','station-ordinary'));
 assert(next('near-wharf-ordinary','wharf-and-station-ordinary'));assert(next('station-ordinary','wharf-and-station-ordinary'));
 assert(!next('near-wharf-ordinary','station-ordinary'));assert(!next('wharf-and-station-ordinary','whole'));
 assert(!next('whole','whole'));assert(!next('foreign','near-wharf-ordinary'));
});
test('stale readiness cannot be read across incomplete or switched original paint epochs',()=>{
 const o={},b={},a=frameSettler(3);
 assert.equal(a.ready(true,o),false);
 a.paint(true,o);a.paint(true,o);assert.equal(a.ready(true,o),false);
 a.paint(true,o);assert.equal(a.ready(true,o),true);
 assert.equal(a.ready(false,o),false);
 a.paint(true,b);assert.equal(a.ready(true,o),false);assert.equal(a.ready(true,b),false);
 a.paint(true,b);a.paint(false,b);a.paint(true,b);a.paint(true,b);assert.equal(a.ready(true,b),false);
 a.paint(true,b);assert.equal(a.ready(true,b),true);
 a.clear();assert.equal(a.ready(true,b),false);
});
