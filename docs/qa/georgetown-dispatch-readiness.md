# Georgetown: check streaming readiness in Dispatch only

Setting up the Georgetown façade detail uses global building and terrain
readiness while the aircraft is still in Dispatch. After takeoff, the
renderer already uses the current local scenery owners and the native
draw checks. It no longer counts terrain tile states or collects building
streaming diagnostics for that preflight check during ordinary flight.

The admitted route, viewport, window geometry, handling and fallback
remain the same. This change eliminates repeated work; it is not a device
frame-rate claim and does not widen window support to 1280 × 720.

The paired scope check compares the old and new behavior against the
actual Dispatch readiness helpers in 32,256 combinations. The ordinary
Standard Chase and early-departure runs separately verify the existing
physical geometry, linked program, and network behavior. See the
[machine-readable checks](georgetown-dispatch-readiness.json).
