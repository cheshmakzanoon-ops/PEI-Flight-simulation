# Opposed binary pixel roles for detached QA

Do not average a numeric window ID across samples. If a four-sample
pixel contains IDs 17, 21, 21, and 21, their arithmetic average is 20.
The resolved pixel would appear to report a real but unrelated role.

Assign unique, nonzero, predeclared role codes. In one separate
readback pair for each three code bits, the authorized role writes
0 or 255 per RGB channel, then the exact complement under otherwise
identical ownership, inputs, shader and view. A bit qualifies only if
the two stored channels are exactly opposite endpoints. Any unresolved
mixture of different bit values or an uncovered unchanged sample
produces an interior value in at least one arm. A one-hot or signed
width class can be encoded in a separate plane; accept the pixel only
if both the role ID and width class certify. An opaque original alpha,
no alpha change, valid full RGBA shape, legal code roster and zero
unused bits are mandatory.

`mark.glsl` is an opt-in diagnostic snippet for an already registered
opaque fragment receiver. It must execute after the ordinary color
transforms, without bypassing original coverage, blending or depth.
`endpoints.py` is its conservative readback checker. This still needs
the independent actual-owner geometry and optics, original-coowner
guards, matched camera and queue, original/off/restore and test-specific
control comparisons. Missing/ambiguous pixels are never interpreted
as that role, and this tool does not identify exact sample locations or
certify an artistic change on its own.

Run modeled four-sample refusal and exact-code fixtures using NumPy:

```sh
python fixtures.py
```

The synthetic proofs are not a device benchmark. This method is for a
new prospectively designed observer; it does not revise prior
evidence, authorize field acquisition or change Standard.
