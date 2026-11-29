"""Conservative, palette-independent decode of opposed binary role render arms.

This checks one existing material/renderer receiver under its independently
frozen depth, sample, queue and restoration controls. It does not identify
areas outside the certified pixel support or individual hardware samples.
"""
from collections.abc import Sequence

import numpy as np

Pair = tuple[np.ndarray, np.ndarray]


def decode(
    opposed: Sequence[Pair], stock_alpha: np.ndarray, *,
    allowed: Sequence[int], bits: int,
) -> tuple[np.ndarray, np.ndarray]:
    """Decode exact complementary RGB endpoints or refuse the whole pixel.

    Each color plane carries three consecutive little-endian bits. Marker
    arms write a channel value 0 or 255 *after* the ordinary color transforms.
    On opposite arms only the same signed shader role reverses the endpoint.
    Residual high bits must be zero when fewer than three bits remain.
    Alpha must stay identical to stock across all measured readbacks.
    Only original fully opaque pixels qualify; partial alpha is unproven.
    """
    if type(bits) is not int or not 1 <= bits <= 24 or len(opposed) != (bits + 2) // 3:
        raise ValueError("wrong binary role plane count")
    if not isinstance(stock_alpha, np.ndarray) or stock_alpha.ndim != 2 or stock_alpha.dtype != np.uint8:
        raise ValueError("expected original two-dimensional uint8 alpha")
    codes = tuple(allowed)
    if not codes or any(type(x) is not int or not 0 < x < 1 << bits for x in codes) or len(set(codes)) != len(codes):
        raise ValueError("invalid signed role code roster")
    x = np.zeros(stock_alpha.shape, dtype=np.uint32)
    good = stock_alpha == 255
    for plane, (forward, reverse) in enumerate(opposed):
        for arm in (forward, reverse):
            if not isinstance(arm, np.ndarray) or arm.shape != stock_alpha.shape + (4,) or arm.dtype != np.uint8:
                raise ValueError("wrong native RGBA frame shape")
            if not np.array_equal(arm[:, :, 3], stock_alpha):
                raise ValueError("role readback altered stock alpha")
        fx, rx = forward[:, :, :3], reverse[:, :, :3]
        hi = (fx == 255) & (rx == 0)
        lo = (fx == 0) & (rx == 255)
        good &= (hi | lo).all(axis=2)
        for channel in range(3):
            k = 3 * plane + channel
            if k < bits:
                x |= hi[:, :, channel].astype(np.uint32) << k
            else:
                good &= lo[:, :, channel]
    good &= np.isin(x, np.asarray(codes, dtype=np.uint32))
    return np.where(good, x, 0), good


def decode_chart_and_band(
    chart_planes: Sequence[Pair], width_plane: Pair, alpha: np.ndarray,
    signed_cells: Sequence[int], signed_bands: Sequence[int],
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Fence both identity and width, rather than pooling differently sized samples."""
    chart, a = decode(chart_planes, alpha, allowed=signed_cells, bits=6)
    band, b = decode([width_plane], alpha, allowed=signed_bands, bits=3)
    exact = a & b
    return np.where(exact, chart, 0), np.where(exact, band, 0), exact
