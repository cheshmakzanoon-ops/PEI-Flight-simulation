# Assemble portable binaries

The two sealed GLBs and the matching base-color PNG are stored in small,
ordered binary parts. This changes distribution only, not a geometry or
pixel byte. In a writable scratch copy of this directory, run:

```sh
python hydrate-binary.py
sha256sum -c SOURCE.sha256
sha256sum -c OUTPUT.sha256
```

The assembler verifies each part, the combined size and hash, and the
original producer-declared SHA-256 before writing. It will not overwrite a
different file. Open the resulting `east-193-inset-sheltered-course.glb`
directly in a glTF viewer. This portable East Point model is detached;
it is not a flyable scenery package. See the [static comparison](studio/).
