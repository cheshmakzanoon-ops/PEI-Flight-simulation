# Tignish stock-vegetation source audit

The three /262 obstructions are real stock shader inputs in older original 280/308/476 captures, not three remotely mapped trees. ORIGIN.json independently regenerates exact roots and scalar words from the actual stock code, cross-checks each prior uploaded typed bank and envelope row, and independently verifies current Q803 and archived source equality for the relevant eleven files.

| Stable cell ID | Seed (i,j) | Model H×W m | Historical archive slots 280/308/476 | Stock N112 nominal below terrain |
| --- | --- | --- | --- | --- |
| 398111236 | −5340,−4240 | 14.502×14.929 | 10305/10305/12180 | 0.306m |
| 397587173 | −5339,−4242 | 15.336×16.920 | 7779/7779/9580 | 0.140m |
| 397587189 | −5339,−4241 | 18.307×21.234 | 7783/7783/9584 | 0.199m |

One shared inherited broad tree-class pixel, no positive signed EFI tap and no local pilot. The canonical WorldCover resample plus PRNG governs location and full size; old geometry's conservative fully opaque forecast cannot establish any actual tree existence, absence, or foliage alpha. Preservation of all real or uncertain canopy is the default. AREA-CONTRACT.md is a proposed area-wide evidence contract, not a threshold established by newer raw data. The previous lens/three-house plan and all capture decisions remain unchanged and held.

Reproduce using Node 24, no GL or browser:
    node --disable-warning=ExperimentalWarning stem-origin.mjs EXACT_CANONICAL EXACT_WING_AUDIT EXACT_STOCK_ARCHIVE | cmp - ORIGIN.json
    sha256sum -c SOURCE.sha256

This tool reads existing public terrain/cover/EFI asset hashes and local historical archive only. Paired future CanElevation/ground evidence, acquisition identifiers and CRS are external authority not consumed here. Stock N112 contact is replayed from the prior signed CPU mesh, not newly measured current ground.
