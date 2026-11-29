#!/usr/bin/env python3
"""Read only OSM replication and last-write version/timestamps for selected crossing IDs."""
import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path
import struct
import zlib

def uint(b, off):
    value = shift = 0
    while off < len(b) and shift <= 63:
        w = b[off]
        off += 1
        value |= (w & 127) << shift
        if w < 128:
            return value, off
        shift += 7
    raise ValueError("malformed varint")

def fields(b):
    pos = 0
    while pos < len(b):
        key, pos = uint(b, pos)
        number, wire = divmod(key, 8)
        if wire == 0:
            value, pos = uint(b, pos)
        elif wire in (1, 2, 5):
            if wire == 2:
                nbytes, pos = uint(b, pos)
            else:
                nbytes = 4 if wire == 5 else 8
            end = pos + nbytes
            if end > len(b):
                raise ValueError("truncated field")
            value, pos = b[pos:end], end
        else:
            raise ValueError("unsupported protobuf wire")
        yield number, value

def ints(data, signed=False, delta=False):
    off = prev = 0
    while off < len(data):
        v, off = uint(data, off)
        if signed:
            v = (v >> 1) ^ -(v & 1)
        if delta:
            prev += v
            v = prev
        yield v

def iso(value, granularity=1000):
    if value is None:
        return None
    return dt.datetime.fromtimestamp(value * granularity / 1000, dt.timezone.utc).isoformat().replace("+00:00", "Z")

def read(pbf, rows):
    way_ids = {r["way"] for r in rows}
    node_ids = {r["node"] for r in rows}
    assert len(way_ids) == len(node_ids) == len(rows)
    node, way, header = {}, {}, None
    with pbf.open("rb") as file:
        while length := file.read(4):
            if len(length) != 4:
                raise ValueError("truncated blob header")
            n = struct.unpack(">I", length)[0]
            assert 0 < n <= 64 * 1024
            h = dict(fields(file.read(n)))
            payload = dict(fields(file.read(h[3])))
            raw = payload.get(1) or zlib.decompress(payload[3])
            assert raw and len(raw) == payload.get(2, len(raw))
            if h[1] == b"OSMHeader":
                m = dict(fields(raw))
                header = {
                    "replicationSequence": m.get(33),
                    "replicationTimestamp": iso(m.get(32)),
                    "replicationBase": m.get(34, b"").decode("utf-8"),
                }
                continue
            if h[1] != b"OSMData":
                continue
            blocks = list(fields(raw))
            gran = next((v for k, v in blocks if k == 18), 1000)
            for key, group in blocks:
                if key != 2:
                    continue
                for shape, body in fields(group):
                    if shape in (1, 3):
                        attr = dict(fields(body))
                        idx = attr[1] if shape == 3 else (attr[1] >> 1) ^ -(attr[1] & 1)
                        ids, dst = (way_ids, way) if shape == 3 else (node_ids, node)
                        if idx not in ids:
                            continue
                        meta = dict(fields(attr.get(4, b"")))
                        assert idx not in dst
                        dst[idx] = {"version": meta.get(1), "lastEdit": iso(meta.get(2), gran)}
                    if shape == 2:
                        attr = dict(fields(body))
                        found = [(i, n) for i, n in enumerate(ints(attr[1], True, True)) if n in node_ids]
                        if not found:
                            continue
                        meta = dict(fields(attr.get(5, b"")))
                        times = list(ints(meta.get(2, b""), True, True))
                        versions = list(ints(meta.get(1, b"")))
                        for i, idx in found:
                            assert idx not in node
                            node[idx] = {
                                "version": versions[i] if i < len(versions) else None,
                                "lastEdit": iso(times[i], gran) if i < len(times) else None,
                            }
    assert header and set(way) == way_ids and set(node) == node_ids
    return header, [
        {"way": q["way"], "node": q["node"], "wayMetadata": way[q["way"]], "nodeMetadata": node[q["node"]]}
        for q in rows
    ]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path)
    parser.add_argument("selected", type=Path)
    parser.add_argument("--excluded", type=int, nargs="*", default=[])
    parser.add_argument("--expect-sha256", default="a194019961a640669474f9679a23a8fb9a7522d3ff08f0852e61c4d20d6d4bd7")
    a = parser.parse_args()
    with a.pbf.open("rb") as file:
        source_hash = hashlib.file_digest(file, "sha256").hexdigest()
    assert source_hash == a.expect_sha256
    rows = json.loads(a.selected.read_text())
    assert set(a.excluded) <= {r["way"] for r in rows}
    header, edits = read(a.pbf, [r for r in rows if r["way"] not in a.excluded])
    coherent = sum(x["wayMetadata"]["lastEdit"] is not None and x["nodeMetadata"]["lastEdit"] == x["wayMetadata"]["lastEdit"] for x in edits)
    print(json.dumps({
        "sourceSha256": source_hash, "header": header, "matchingLastEditSeconds": coherent,
        "retained": len(edits), "excludedWays": a.excluded,
        "meaning": "A record's latest edit date is not its source survey, age, edit content, or current paint validation. Matching way/node sources are not independent evidence.",
        "edits": edits,
    }, indent=2))
if __name__ == "__main__":
    main()
