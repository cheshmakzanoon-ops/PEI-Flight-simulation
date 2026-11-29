"""Exact unpadded immutable-byte reader for offline geodata approvals.

The caller authenticates each response (same object/ETag, exact 206 range and
body) and never hands an unverified HTTP response into this standalone cache.
"""
from bisect import bisect_right
from hashlib import sha256
from io import RawIOBase
from threading import Lock


def plan_node_union(size: int, ranges) -> tuple[tuple[int, int], ...]:
    """Borrowed COPC node offsets to merged [start, end) with no gap padding."""
    if type(size) is not int or size <= 0:
        raise ValueError("invalid immutable object extent")
    checked = []
    for offset, length in ranges:
        if type(offset) is not int or type(length) is not int or not 0 <= offset < offset+length <= size:
            raise ValueError("node or local hierarchy interval leaves immutable object")
        checked.append((offset, offset+length))
    out = []
    for a,b in sorted(checked):
        if out and a <= out[-1][1]:
            c,d = out[-1]
            out[-1] = (c,max(b,d))
        else:
            out.append((a,b))
    return tuple(out)


class BodyBudget:
    """Shared authorization across all readers of one frozen survey fold."""
    def __init__(self, maximum: int, already_read: int = 0):
        if type(maximum) is not int or type(already_read) is not int or not 0 <= already_read <= maximum:
            raise ValueError("invalid survey body limit")
        self.maximum, self.used, self._mutex = maximum, already_read, Lock()

    def reserve(self, remaining_read_bytes: int) -> None:
        if type(remaining_read_bytes) is not int or remaining_read_bytes < 0:
            raise ValueError("invalid transfer reservation")
        with self._mutex:
            if self.used + remaining_read_bytes > self.maximum:
                raise OSError("approved immutable survey body budget exceeded")
            # Conservatively account even for a response subsequently lost or rejected.
            self.used += remaining_read_bytes


class ExactRangeReader(RawIOBase):
    """One immutable object, no unsolicited bytes and no saved payload on disk."""
    def __init__(self, size: int, budget: BodyBudget, fetch, *, prefix: bytes = b"", max_fetch=2_000_000):
        super().__init__()
        if type(size) is not int or size <= 0 or type(max_fetch) is not int or max_fetch <= 0 or len(prefix) > size:
            raise ValueError("invalid object extent or fetch limit")
        if not isinstance(prefix, bytes):
            raise TypeError("cached prefix must already be immutable bytes")
        self.size, self.budget, self.fetch, self.max_fetch = size, budget, fetch, max_fetch
        self.pos = 0
        self._starts = [0] if prefix else []
        self._data = {0: prefix} if prefix else {}
        # Prefix comes from a prior authorization read charged in already_read.
        self._receipt = [(0, len(prefix), sha256(prefix).hexdigest())] if prefix else []

    @property
    def receipt(self):
        return tuple(self._receipt)

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        self._checkClosed()
        return self.pos

    def seek(self, offset, whence=0):
        self._checkClosed()
        if type(offset) is not int or whence not in (0, 1, 2):
            raise ValueError("finite seek origin and integer offset required")
        pos = (0, self.pos, self.size)[whence] + offset
        if not 0 <= pos <= self.size:
            raise OSError("seek leaves the approved object")
        self.pos = pos
        return pos

    def _pieces(self, a, b):
        i = max(0, bisect_right(self._starts, a) - 1)
        s = a
        while s < b:
            if i >= len(self._starts):
                yield s, b, None
                break
            start = self._starts[i]
            if start > s:
                end = min(start, b)
                yield s, end, None
                s = end
                continue
            data = self._data[start]
            end = min(b, start + len(data))
            if end > s:
                yield s, end, data[s-start:end-start]
                s = end
            i += 1

    def read(self, count=-1):
        self._checkClosed()
        if type(count) is not int or not 0 <= count <= self.max_fetch:
            raise ValueError("only bounded nonnegative reads are allowed")
        b = min(self.pos + count, self.size)
        blocks = list(self._pieces(self.pos, b))
        # Verify the entire call fits before making the first remote request.
        self.budget.reserve(sum(y-x for x,y,v in blocks if v is None))
        chunks = []
        for x,y,value in blocks:
            if value is None:
                value = self.fetch(x, y)
                if not isinstance(value, bytes) or len(value) != y-x:
                    raise OSError("source did not return its exact authenticated range")
                self._starts.insert(bisect_right(self._starts, x), x)
                self._data[x] = value
                self._receipt.append((x, y-x, sha256(value).hexdigest()))
            chunks.append(value)
        self.pos = b
        return b"".join(chunks)

    def readinto(self, buf):
        view = memoryview(buf).cast("B")
        b = self.read(len(view))
        view[:len(b)] = b
        return len(b)
