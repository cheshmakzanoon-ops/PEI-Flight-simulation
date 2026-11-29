Initial input polling run hit a trusted input timing assertion before
the first image was opened/scored. Raw result and log are preserved as
an invalid run. This second transport uses closer polling and an
earlier observation target to account for renderer scheduling delay,
with exactly the same allowed real trusted input windows from LOCK.md.
It checks the real recorded keyboard event times immediately after
keyup, before viewing or accepting either pose. No camera changes,
material changes, output-dependent steering, or threshold changes.
