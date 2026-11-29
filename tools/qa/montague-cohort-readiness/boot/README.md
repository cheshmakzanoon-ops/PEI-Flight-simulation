# Detached Montague boot selection prototype

**No runtime integration.** This prototype selects either a complete optional
assembly or the existing stock bundle by reference. It doesn't install or
dispose anything, mutate the live scene, alter URLs, or prove that a mesh
renders correctly.

The contract binds a signed foundation, exact road source and owning
tile, the two measured geography components and all eight constructed
bridge meshes. Assembling only some of these parts cannot return a
measured selection. Exceptions, an expired deadline, a cancelled request,
and malformed records each keep the original whole stock bundle.
The construction callback must work on a truly detached scene and
observe its cancellation signal where possible. If it finishes late,
the rejected replacement remains detached and is the caller's responsibility
to dispose. Nothing in this helper can make a callback with live-scene side
effects safe.

The [real road rehearsal](actual-detached-transaction.json) exercises the
same factory and already licensed assets used in the ordinary simulator.
Complete optional construction was selected. An exception after validating
the optional terrain and an actual complete-but-late construction both
left the same original terrain, cover, and road scene selected as a unit.
Those are CPU results, not native actor or ground/sky visibility evidence.
The old [whole-scene appearance hold](../) remains in force.

Replay with the locked repository dependencies and exact current sources:

```sh
node --experimental-strip-types --test boot-cohort.test.mjs
node --experimental-strip-types real-cohort-transaction.mjs /path/to/repo /tmp/actual-detached-rehearsal.json
```
