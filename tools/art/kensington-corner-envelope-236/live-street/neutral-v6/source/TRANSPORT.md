# V4 request failures remain unresolved

The immutable V4 NEUTRAL-NATIVE/receipt.json SHA is
83eaa68bb7065a12bb331bf81d2c26a33645a81a664eff8e667f8b1b1f840c89.
It records these two requestfailed entries before its existing terminal
assertion, separately from the original aggregate proof refusal:

| Request path | Actual browser result | Exact file listed by frozen server |
| --- | --- | --- |
| /world/detail/index.json | net::ERR_ABORTED | a92bad71e77dfb72cf02c7e4934543a86f9ac528f0cee057ddcdb16c724e1207 |
| /world/woodland/hedgerows-v1/hedge-01.pack | net::ERR_ABORTED | 58b859fd7359939f54b2cf8518339d3b77642415bb483b45b090b1127ab45b0b |

* src/render/detail.ts: DetailImagery fetches detail catalogue/body with
  AbortSignal.timeout(6500). It clears the shared pending catalogue in
  finally and the existing terrain scheduler may retry temporary failures.
  There is no captured successful catalogue receipt or known retry here.
* src/sim/hedge-stream.ts: ordinary HedgeStream prefetches bounded range
  chunks, with AbortSignal.timeout(8000), then independently gzip-decodes
  and checks the tile's raw digest. Its wrapped fetch turns a timeout during
  initial request into a TypeError; only AbortError/TimeoutError while
  consuming the 206 body can use the original read retry path. A cancellation
  may leave a missing transparent vegetation co-owner and is not cosmetic
  background noise. Exact per-range identity/cause is unknown in this run.

The driver stored only failure URL+string and a whole allowlisted server
inventory, not response start/end, requested range, body digest or native
cohort readiness per request. Its HTTP handler can ignore an actual client
write interruption; available bytes are not proof of browser receipt.
Both aborts are consistent with existing timeouts or another interruption,
not evidence of either specific timeout. Byte-identical old/restored RGBA,
the absence of JS errors and prior CAST assets do not resolve them.

A separate future transport observer may record every request, monotone
time, range, response/end or failure, exact relevant body digest and real
ground/detail and hedge cohort at the selected ordinary frame. Preserve and
export every failure even if a separate authentic request succeeds. If
existing required paths abort or the real relevant co-owner remains
unattested, retain HOLD; do not allowlist ERR_ABORTED, fake cached
completion, disable streamers, widen deadlines or move a frozen frame.
No driver or transport was altered by this patch.
