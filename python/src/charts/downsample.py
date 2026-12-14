"""Downsampling of long series, the same arithmetic in the same order as the TypeScript builder
(lib/core/payload/downsample.ts), so both keep the same points.

- lttb: Largest-Triangle-Three-Buckets (Steinarsson 2013), buckets of equal count.
- minmax: lowest and highest point per bucket of equal width.
- mean: first x and the mean (and range) per bucket of equal width.
- stride: every k-th point.

`x` is sorted ascending; `y` holds NaN for missing values. Sums run in plain loops on purpose: Python's sum()
compensates rounding errors since 3.12 and would differ from JavaScript in the last digit.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence


def lttb_indices(x: Sequence[float], y: Sequence[float], threshold: int) -> list[int]:
    n = len(x)
    if threshold >= n or threshold < 3:
        return list(range(n))
    kept = [0]
    every = (n - 2) / (threshold - 2)
    a = 0
    for i in range(threshold - 2):
        avg_start = math.floor((i + 1) * every) + 1
        avg_end = min(math.floor((i + 2) * every) + 1, n)
        avg_x = 0.0
        avg_y = 0.0
        count = 0
        for j in range(avg_start, avg_end):
            v = y[j]
            if v != v:
                continue
            avg_x += x[j]
            avg_y += v
            count += 1
        ax = x[a]
        ay = y[a]
        if count > 0:
            avg_x /= count
            avg_y /= count
        else:
            avg_x = x[min(avg_start, n - 1)]
            avg_y = ay
        start = math.floor(i * every) + 1
        stop = math.floor((i + 1) * every) + 1
        best = start
        best_area = -1.0
        for j in range(start, stop):
            area = abs((ax - avg_x) * (y[j] - ay) - (ax - x[j]) * (avg_y - ay)) * 0.5
            if area > best_area:
                best_area = area
                best = j
        kept.append(best)
        a = best
    kept.append(n - 1)
    return kept


def _bucket_of(x: Sequence[float], buckets: int) -> Callable[[float], int]:
    lo = x[0]
    span = x[-1] - lo

    def bucket(value: float) -> int:
        return min(buckets - 1, math.floor(((value - lo) / span) * buckets)) if span > 0 else 0

    return bucket


def minmax_indices(x: Sequence[float], y: Sequence[float], threshold: int) -> list[int]:
    n = len(x)
    if threshold >= n or threshold < 4:
        return list(range(n))
    buckets = (threshold - 2) // 2
    bucket = _bucket_of(x, buckets)
    lo = [-1] * buckets
    hi = [-1] * buckets
    for i in range(n):
        v = y[i]
        if v != v:
            continue
        b = bucket(x[i])
        if lo[b] < 0 or v < y[lo[b]]:
            lo[b] = i
        if hi[b] < 0 or v > y[hi[b]]:
            hi[b] = i
    kept = {0, n - 1}
    for b in range(buckets):
        if lo[b] >= 0:
            kept.add(lo[b])
        if hi[b] >= 0:
            kept.add(hi[b])
    return sorted(kept)


def stride_indices(n: int, threshold: int) -> list[int]:
    if threshold >= n or threshold < 1:
        return list(range(n))
    step = math.ceil(n / threshold)
    return list(range(0, n, step))


def mean_buckets(x: Sequence[float], ys: Sequence[Sequence[float]], buckets: int) -> list[dict]:
    """Buckets of equal width: the index of the first point and per series the mean, lowest and highest value."""
    n = len(x)
    if n == 0:
        return []
    bucket = _bucket_of(x, max(1, buckets))
    out: list[dict] = []
    current = -1
    k = len(ys)
    sums = [0.0] * k
    counts = [0] * k
    mins = [math.inf] * k
    maxs = [-math.inf] * k

    def flush() -> None:
        last = out[-1]
        last["mean"] = [sums[s] / counts[s] if counts[s] > 0 else None for s in range(k)]
        last["min"] = [mins[s] if counts[s] > 0 else None for s in range(k)]
        last["max"] = [maxs[s] if counts[s] > 0 else None for s in range(k)]

    for i in range(n):
        b = bucket(x[i])
        if b != current:
            if out:
                flush()
            out.append({"first": i})
            current = b
            sums = [0.0] * k
            counts = [0] * k
            mins = [math.inf] * k
            maxs = [-math.inf] * k
        for s in range(k):
            v = ys[s][i]
            if v != v:
                continue
            sums[s] += v
            counts[s] += 1
            if v < mins[s]:
                mins[s] = v
            if v > maxs[s]:
                maxs[s] = v
    flush()
    return out


def series_indices(method: str, x: Sequence[float], ys: Sequence[Sequence[float]], threshold: int) -> list[int]:
    """Indices kept by LTTB or min-max for several series: the union, in order."""
    pick = lttb_indices if method == "lttb" else minmax_indices
    if len(ys) == 1:
        return pick(x, ys[0], threshold)
    each = max(3 if method == "lttb" else 4, threshold // len(ys))
    kept: set[int] = set()
    for y in ys:
        kept.update(pick(x, y, each))
    return sorted(kept)
