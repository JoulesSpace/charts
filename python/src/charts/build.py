"""The payload builder in pure Python: rows or columns in, a small chart payload out.

It follows the TypeScript builder (lib/core/payload/build.ts) step by step with the same arithmetic, so both
write the same payload for the same data (checked on the shared fixtures in tests/payload-fixtures/):

  1. sort by the index and cut out the window (one point beyond each edge),
  2. round points in time down to a calendar unit (time_unit) or cut numbers into bins (bin),
  3. aggregate per index value (sum, mean, median, min, max, count, first, last),
  4. one series per category of a long table (group_by, at most max_series, the rest as "Others"),
  5. keep the largest categories (top_n, the rest as "Others"),
  6. sort, 7. thin out long series to `points` (LTTB, min-max, bucket means with an envelope, stride),
  8. write rows or columns with field meta, the steps taken and count/sum/min/max/mean per measure.

Data frames and DuckDB relations go through `charts.engines`, which pushes the heavy part into the engine first.
"""

from __future__ import annotations

import math
import re
import unicodedata
from collections.abc import Iterable, Mapping, Sequence
from datetime import UTC, date, datetime
from typing import Any

from ._models import AGGREGATES, CHART_NAMES, DOWNSAMPLE_METHODS, PAYLOAD_VERSION, SCHEMA_URL
from .downsample import mean_buckets, series_indices, stride_indices
from .errors import PayloadError, closest, option_error
from .time import floor_time, format_time, is_time_like, time_granularity, time_value

__version__ = "0.1.0"
GENERATOR = f"charts-python {__version__}"

NAN = float("nan")
MEASURE_TYPES = ("quantitative", "currency", "percent", "duration")
ORDERED_TYPES = ("temporal", *MEASURE_TYPES)
NAME_CHARTS = ("pie", "radial", "pictogram")
LTTB_CHARTS = ("line", "area", "composed")
ERRORS_CHARTS = ("line", "bar")


# ---- keys and values ----------------------------------------------------------------------------------------------

_SAFE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


def is_safe_key(key: str) -> bool:
    return _SAFE.match(key) is not None


def safe_key(name: str, taken: set[str] | None = None) -> str:
    """A key that works as a CSS variable name: "Einwohner in Tsd." becomes "einwohner_in_tsd"."""
    taken = set() if taken is None else taken
    if is_safe_key(name) and name not in taken:
        taken.add(name)
        return name
    safe = unicodedata.normalize("NFKD", name)
    safe = re.sub("[̀-ͯ]", "", safe).replace("ß", "ss")
    safe = re.sub(r"[^A-Za-z0-9_]+", "_", safe)
    safe = re.sub(r"^_+|_+$", "", safe).lower()
    if not safe or safe[0].isdigit():
        safe = f"field_{safe}"
    unique = safe
    i = 2
    while unique in taken:
        unique = f"{safe}_{i}"
        i += 1
    taken.add(unique)
    return unique


def is_missing(v: Any) -> bool:
    if v is None or (isinstance(v, str) and v == ""):
        return True
    if isinstance(v, float) and not math.isfinite(v):
        return True
    return False


def _is_number(v: Any) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def _is_pair(v: Any) -> bool:
    return isinstance(v, (list, tuple)) and len(v) == 2 and all(_is_number(p) for p in v)


def field_type(values: Iterable[Any]) -> str:
    """The basic type of a field, the same in TypeScript and Python: yes/no, number, point in time, else category."""
    total = numbers = times = flags = 0
    for v in values:
        if is_missing(v):
            continue
        total += 1
        if isinstance(v, bool):
            flags += 1
        elif _is_number(v) or _is_pair(v):
            numbers += 1
        elif is_time_like(v):
            times += 1
    if total == 0:
        return "unknown"
    if flags == total:
        return "boolean"
    if numbers == total:
        return "quantitative"
    if times == total:
        return "temporal"
    return "nominal"


def text_of(v: Any) -> str:
    """A value as text for a category, written as JavaScript writes it."""
    if isinstance(v, str):
        return v
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, float):
        if v.is_integer() and abs(v) < 1e21:
            return str(int(v))
        return repr(v)
    if isinstance(v, datetime):
        dt = v if v.tzinfo else v.replace(tzinfo=UTC)
        return dt.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S.") + f"{dt.microsecond // 1000:03d}Z"
    if isinstance(v, date):
        return f"{v.isoformat()}T00:00:00.000Z"
    return str(v)


def _out_value(v: Any) -> Any:
    if v is None:
        return None
    if isinstance(v, bool) or isinstance(v, str):
        return v
    if _is_number(v):
        return v if math.isfinite(v) else None
    if _is_pair(v):
        return [v[0], v[1]]
    if isinstance(v, (datetime, date)):
        return text_of(v)
    return str(v)


def _num(v: Any) -> float:
    return float(v) if _is_number(v) and math.isfinite(v) else NAN


def _rounder(digits: int | None):
    if digits is None:
        return lambda v: v
    f = math.pow(10, digits)
    return lambda v: math.floor(v * f + 0.5) / f


def nice_step(span: float, max_bins: int) -> float:
    """A step for about `max_bins` bins: 1, 2 or 5 times a power of ten."""
    if not span > 0:
        return 1
    raw = span / max(1, max_bins)
    power = math.pow(10, math.floor(math.log10(raw)))
    for m in (1, 2, 5, 10):
        if raw <= m * power:
            return m * power
    return 10 * power


# ---- input --------------------------------------------------------------------------------------------------------


def to_columns(data: Any) -> tuple[dict[str, list[Any]], int]:
    """Rows (a list of dicts) or columns (a dict of lists, tuples or arrays) as a dict of lists."""
    if isinstance(data, Mapping):
        columns = {str(k): (v.tolist() if hasattr(v, "tolist") else list(v)) for k, v in data.items()}
        lengths = {len(v) for v in columns.values()}
        if len(lengths) > 1:
            raise option_error("data", "every column must have the same length")
        return columns, (lengths.pop() if lengths else 0)
    if isinstance(data, Sequence) and not isinstance(data, (str, bytes)):
        keys: list[str] = []
        seen: set[str] = set()
        for row in data:
            for key in row:
                if key not in seen:
                    seen.add(key)
                    keys.append(key)
        return {key: [row.get(key) for row in data] for key in keys}, len(data)
    raise PayloadError("CHART_E_DATA_NOT_ARRAY", {"chart": "payload", "found": type(data).__name__})


# ---- aggregation --------------------------------------------------------------------------------------------------


class _Acc:
    __slots__ = ("sum", "count", "min", "max", "first", "last", "values")

    def __init__(self, median: bool) -> None:
        self.sum = 0.0
        self.count = 0
        self.min = math.inf
        self.max = -math.inf
        self.first = NAN
        self.last = NAN
        self.values: list[float] | None = [] if median else None

    def add(self, v: float) -> None:
        if v != v:
            return
        self.sum += v
        if self.count == 0:
            self.first = v
        self.count += 1
        self.last = v
        if v < self.min:
            self.min = v
        if v > self.max:
            self.max = v
        if self.values is not None:
            self.values.append(v)

    def add_partial(self, count: float, total: float, low: float, high: float) -> None:
        if not count:
            return
        self.sum += total
        self.count += int(count)
        if low < self.min:
            self.min = low
        if high > self.max:
            self.max = high

    def merge(self, other: _Acc) -> None:
        if other.count == 0:
            return
        if self.count == 0:
            self.first = other.first
        self.sum += other.sum
        self.count += other.count
        self.last = other.last
        if other.min < self.min:
            self.min = other.min
        if other.max > self.max:
            self.max = other.max
        if self.values is not None and other.values is not None:
            self.values.extend(other.values)


def _result(acc: _Acc | None, fn: str) -> float | None:
    if fn == "count":
        return acc.count if acc else 0
    if acc is None or acc.count == 0:
        return None
    if fn == "sum":
        return acc.sum
    if fn == "mean":
        return acc.sum / acc.count
    if fn == "min":
        return acc.min
    if fn == "max":
        return acc.max
    if fn == "first":
        return acc.first
    if fn == "last":
        return acc.last
    values = sorted(acc.values or [])
    mid = len(values) // 2
    return values[mid] if len(values) % 2 else (values[mid - 1] + values[mid]) / 2


# ---- roles --------------------------------------------------------------------------------------------------------


def _series_list(series: Any) -> list[str]:
    if series is None:
        return []
    if isinstance(series, str):
        return [series]
    return [item if isinstance(item, str) else item["key"] for item in series]


def _roles(o: dict[str, Any], columns: dict[str, list[Any]], type_of) -> dict[str, Any]:
    chart = o["chart"]
    errors = o.get("errors") or {}
    if chart == "scatter":
        if not o.get("x") or not o.get("y"):
            raise option_error("y" if o.get("x") else "x", "a scatter chart needs `x` and `y`")
        extras = ([{"key": o["group"], "prop": "group"}] if o.get("group") else []) + [
            {"key": key, "prop": "error"} for key in errors.values()
        ]
        measures = [o["y"]] + ([o["size"]] if o.get("size") else [])
        return {"dim": o["x"], "dim_prop": "x", "measures": measures, "measure_prop": "y", "extras": extras}
    if chart in NAME_CHARTS:
        dim = o.get("name_key") or o.get("index")
        if not dim:
            raise option_error("nameKey", f"a {chart} chart needs `nameKey`")
        value = o.get("value_key") or next(iter(_series_list(o.get("series"))), None)
        return {"dim": dim, "dim_prop": "nameKey", "measures": [value] if value else [], "measure_prop": "valueKey", "extras": []}
    if not o.get("index"):
        raise option_error("index", f"a {chart} chart needs `index`")
    measures = _series_list(o.get("series"))
    if not measures and o.get("aggregate") != "count":
        measures = [
            key
            for key in columns
            if key != o["index"] and key != o.get("group_by") and key not in errors.values() and type_of(key) in MEASURE_TYPES
        ]
    extras = [{"key": key, "prop": "error"} for key in errors.values()]
    return {"dim": o["index"], "dim_prop": "index", "measures": measures, "measure_prop": "series", "extras": extras}


# ---- the builder --------------------------------------------------------------------------------------------------

_OPTION_NAMES = {
    "chart",
    "index",
    "series",
    "name_key",
    "value_key",
    "x",
    "y",
    "size",
    "group",
    "errors",
    "group_by",
    "max_series",
    "aggregate",
    "time_unit",
    "bin",
    "top_n",
    "sort",
    "window",
    "points",
    "downsample",
    "layout",
    "fields",
    "aggregates",
    "digits",
    "props",
    "others_label",
}

_CAMEL = {
    "nameKey": "name_key",
    "valueKey": "value_key",
    "groupBy": "group_by",
    "maxSeries": "max_series",
    "timeUnit": "time_unit",
    "topN": "top_n",
    "othersLabel": "others_label",
}


def options_from_json(options: Mapping[str, Any]) -> dict[str, Any]:
    """Builder options as the TypeScript builder writes them (camelCase) in Python names."""
    return {_CAMEL.get(key, key): value for key, value in options.items()}


class _Col:
    __slots__ = ("name", "out", "role", "meta", "get")

    def __init__(self, name: str, out: str, role: str, meta: dict[str, Any], get) -> None:
        self.name = name
        self.out = out
        self.role = role
        self.meta = meta
        self.get = get


class _Work:
    __slots__ = ("n", "x", "keys", "cols", "others")

    def __init__(self, n: int, x: list[float] | None, keys: list[str] | None, cols: list[_Col], others: int) -> None:
        self.n = n
        self.x = x
        self.keys = keys
        self.cols = cols
        self.others = others


def _pick(work: _Work, idx: Sequence[int]) -> _Work:
    def wrap(col: _Col) -> _Col:
        get = col.get
        return _Col(col.name, col.out, col.role, col.meta, lambda i: get(idx[i]))

    return _Work(
        len(idx),
        [work.x[i] for i in idx] if work.x is not None else None,
        [work.keys[i] for i in idx] if work.keys is not None else None,
        [wrap(c) for c in work.cols],
        idx.index(work.others) if work.others in idx else -1,
    )


def build_payload(data: Any, chart: str | None = None, **options: Any) -> dict[str, Any]:
    """Builds a chart payload from rows, columns, a pandas or Polars DataFrame or a DuckDB relation.

    Options (all keyword): index, series, name_key, value_key, x, y, size, group, errors, group_by, max_series,
    aggregate, time_unit, bin, top_n, sort, window, points (default 1000), downsample, layout ("rows" or
    "columns"), fields, aggregates, digits, props, others_label. Raises PayloadError with a catalogue code.
    """
    if chart is not None:
        options["chart"] = chart
    from .engines import engine_for  # a frame or relation: push the heavy part into the engine

    engine = engine_for(data)
    if engine is not None:
        return engine.build(options)
    return build_from_columns(data, options)


def build_from_columns(data: Any, options: dict[str, Any], hints: dict[str, Any] | None = None) -> dict[str, Any]:
    """The builder on plain Python data. `hints` (from the engines): field types, partial aggregates, overrides."""
    o = dict(options)
    hints = hints or {}
    unknown = set(o) - _OPTION_NAMES
    if unknown:
        raise option_error(sorted(unknown)[0], f"unknown option; known: {', '.join(sorted(_OPTION_NAMES))}")
    chart = o.get("chart")
    if chart not in CHART_NAMES:
        raise option_error("chart", f'unknown chart "{chart}"; one of {", ".join(CHART_NAMES)}')
    if o.get("aggregate") and o["aggregate"] not in AGGREGATES:
        raise option_error("aggregate", f"one of {', '.join(AGGREGATES)}")
    columns, source_rows = to_columns(data)
    fields_in = list(columns)
    given_fields: dict[str, dict[str, Any]] = o.get("fields") or {}
    hint_types: dict[str, str] = hints.get("types", {})
    type_cache: dict[str, str] = {}

    def type_of(key: str) -> str:
        if key not in type_cache:
            type_cache[key] = given_fields.get(key, {}).get("type") or hint_types.get(key) or field_type(columns[key])
        return type_cache[key]

    roles = _roles(o, columns, type_of)
    partials = bool(hints.get("partials"))

    def missing(prop: str, field: str) -> None:
        if field in columns or (partials and prop in ("series", "valueKey", "y")):
            return
        raise PayloadError(
            "CHART_E_FIELD_MISSING",
            {"chart": chart, "prop": prop, "field": field, "fields": ", ".join(fields_in), "suggestion": closest(field, fields_in)},
        )

    missing(roles["dim_prop"], roles["dim"])
    for m in roles["measures"]:
        missing(roles["measure_prop"], m)
    for e in roles["extras"]:
        missing(e["prop"], e["key"])
    if o.get("group_by"):
        missing("groupBy", o["group_by"])

    dim = roles["dim"]
    measures: list[str] = roles["measures"]
    dim_type = type_of(dim)
    ordered = dim_type in ORDERED_TYPES
    temporal = dim_type == "temporal"
    transforms: list[dict[str, Any]] = []
    rnd = _rounder(o.get("digits"))
    others_label = o.get("others_label") or "Others"

    # ---- 1. index values, sort, window
    dim_col = columns[dim]
    xs: list[float] | None = None
    extent: tuple[float, float] | None = None
    source: tuple[str, bool] | None = None
    if ordered:
        values: list[float] = []
        is_sorted = True
        prev = -math.inf
        for raw in dim_col:
            if temporal:
                t = time_value(raw)
                v = float(t) if t is not None else NAN
            else:
                v = float(raw) if _is_number(raw) and math.isfinite(raw) else NAN
            values.append(v)
            if v == v:
                if v < prev:
                    is_sorted = False
                prev = v
        order = [i for i, v in enumerate(values) if v == v]
        if not is_sorted:
            order.sort(key=lambda i: (values[i], i))
        xs = values
        if order:
            extent = (values[order[0]], values[order[-1]])
        if temporal:
            source = hints.get("granularity") or time_granularity(values)
    else:
        order = [i for i, v in enumerate(dim_col) if not is_missing(v)]
    if hints.get("extent") is not None:
        extent = hints["extent"]

    def as_source_text(v: float) -> Any:
        return format_time(v, source[0], source[1]) if temporal and source else _plain(v)

    window = o.get("window")
    window_out: tuple[float, float] | None = None
    if window and ordered and xs is not None:

        def parse_index(v: Any) -> float:
            t = time_value(v) if temporal else (v if _is_number(v) else _float_or_none(v))
            if t is None or not math.isfinite(t):
                raise option_error("window", f'"{v}" is not a position on the index axis')
            return float(t)

        lo_v, hi_v = parse_index(window[0]), parse_index(window[1])
        if lo_v > hi_v:
            lo_v, hi_v = hi_v, lo_v
        lo = 0
        while lo < len(order) and xs[order[lo]] < lo_v:
            lo += 1
        end = lo
        while end < len(order) and xs[order[end]] <= hi_v:
            end += 1
        order = order[max(0, lo - 1) : min(len(order), end + 1)]
        window_out = (lo_v, hi_v)
        transforms.append({"op": "window", "field": dim, "from": as_source_text(lo_v), "to": as_source_text(hi_v), "rows": len(order)})
    elif window and not ordered:
        raise option_error("window", "needs an index of numbers or points in time")

    # ---- precomputed aggregates over every row in the window
    measure_accs = [_Acc(False) for _ in measures]
    if not partials:
        for i in order:
            for m, name in enumerate(measures):
                v = columns[name][i]
                if _is_number(v):
                    measure_accs[m].add(float(v))

    # ---- keys
    taken: set[str] = set()

    def key_for(name: str) -> str:
        return safe_key(name, taken)

    dim_out = key_for(dim)

    def field_meta(name: str, kind: str) -> dict[str, Any]:
        given = given_fields.get(name, {})
        meta: dict[str, Any] = {"type": given.get("type") or kind}
        for prop in ("label", "unit", "format", "color"):
            if given.get(prop) is not None:
                meta[prop] = given[prop]
        return meta

    def labelled(meta: dict[str, Any], name: str, out: str) -> dict[str, Any]:
        return {**meta, "label": name} if "label" not in meta and name != out else meta

    # ---- 2-5. buckets, aggregation, pivot, top-N
    bin_option = {} if o.get("bin") is True else (o.get("bin") or None)
    time_unit = o.get("time_unit")
    if time_unit and not temporal:
        raise option_error("timeUnit", "needs an index of points in time")
    if bin_option is not None and (not ordered or temporal):
        raise option_error("bin", "needs an index of numbers")
    top_n = {"n": o["top_n"]} if isinstance(o.get("top_n"), (int, float)) else o.get("top_n")
    if top_n and ordered:
        raise option_error("topN", "works on categories; use `window` or `downsample` for an axis of numbers or time")
    grouping = bool(o.get("aggregate") or time_unit or bin_option is not None or o.get("group_by") or top_n)
    if o.get("group_by") and len(measures) > 1:
        raise option_error("groupBy", 'takes one value field (or `aggregate: "count"`)')

    granularity = source[0] if source else "day"
    with_ms = source[1] if source else False
    others_row = -1

    if not grouping:
        cols: list[_Col] = []
        for name in measures:
            col = columns[name]
            out = key_for(name)

            def get_measure(i: int, col=col) -> Any:
                v = _out_value(col[order[i]])
                return rnd(v) if _is_number(v) else v

            cols.append(_Col(name, out, "measure", labelled(field_meta(name, type_of(name)), name, out), get_measure))
        for extra in roles["extras"]:
            if any(c.name == extra["key"] for c in cols):
                continue
            col = columns[extra["key"]]
            out = key_for(extra["key"])
            cols.append(
                _Col(
                    extra["key"],
                    out,
                    "extra",
                    labelled(field_meta(extra["key"], type_of(extra["key"])), extra["key"], out),
                    lambda i, col=col: _out_value(col[order[i]]),
                )
            )
        keys = None if ordered else [text_of(dim_col[i]) for i in order]
        work_x = [xs[i] for i in order] if xs is not None else None
        work = _Work(len(order), work_x, keys, cols, -1)
    else:
        fn = o.get("aggregate") or ("count" if bin_option is not None else "sum")
        median = fn == "median"
        counting = len(measures) == 0
        if counting and fn != "count":
            raise option_error("series", 'no value field; name one, or use `aggregate: "count"`')
        step = 0.0
        bin_start = 0.0
        if bin_option is not None and extent:
            step = bin_option.get("step") or nice_step(extent[1] - extent[0], bin_option.get("maxBins") or 20)
            if not step > 0:
                raise option_error("bin", "`step` must be above zero")
            bin_start = math.floor(extent[0] / step) * step

        def dim_key(i: int) -> Any:
            if xs is None:
                return text_of(dim_col[i])
            v = xs[i]
            if partials:
                return v
            if time_unit:
                return float(floor_time(v, time_unit))
            if step:
                return bin_start + math.floor((v - bin_start) / step) * step
            return v

        group_col = columns[o["group_by"]] if o.get("group_by") else None
        n_acc = 1 if counting else len(measures)
        groups: dict[Any, dict[str, list[_Acc]]] = {}
        group_totals: dict[str, float] = {}
        for i in order:
            key = dim_key(i)
            by_group = groups.get(key)
            if by_group is None:
                by_group = groups[key] = {}
            if group_col is not None:
                g = None if is_missing(group_col[i]) else text_of(group_col[i])
            else:
                g = ""
            if g is None:
                continue
            accs = by_group.get(g)
            if accs is None:
                accs = by_group[g] = [_Acc(median) for _ in range(n_acc)]
                group_totals.setdefault(g, 0.0)
            if partials:
                if counting:
                    accs[0].add_partial(columns["\0n"][i], columns["\0n"][i], 1, 1)
                else:
                    for m, name in enumerate(measures):
                        accs[m].add_partial(
                            columns[f"{name}\0count"][i], columns[f"{name}\0sum"][i], columns[f"{name}\0min"][i], columns[f"{name}\0max"][i]
                        )
            elif counting:
                accs[0].add(1.0)
            else:
                for m, name in enumerate(measures):
                    v = columns[name][i]
                    if _is_number(v):
                        accs[m].add(float(v))
        if time_unit:
            granularity = time_unit
            transforms.append({"op": "timeUnit", "field": dim, "unit": time_unit})
        dim_keys = list(groups)
        if ordered:
            dim_keys.sort()
        if step and dim_keys:
            first, last = dim_keys[0], dim_keys[-1]
            count = round((last - first) / step) + 1
            filled = [first + b * step for b in range(count)]
            for key in filled:
                groups.setdefault(key, {})
            dim_keys = filled
            transforms.append({"op": "bin", "field": dim, "step": _plain(step), "bins": count})
        value_names = ["count"] if counting else measures
        group_by = [dim] + ([o["group_by"]] if o.get("group_by") else [])
        transforms.append({"op": "aggregate", "groupBy": group_by, "fn": fn, "fields": value_names})

        series_names = value_names
        series_of_group: dict[str, str] | None = None
        if group_col is not None:
            for by_group in groups.values():
                for g, accs in by_group.items():
                    group_totals[g] = group_totals.get(g, 0.0) + (_result(accs[0], fn) or 0)
            ranked = sorted(group_totals, key=lambda g: -group_totals[g])
            limit = o.get("max_series")
            limit = limit if limit and limit > 0 else math.inf
            keep = ranked[: int(limit)] if len(ranked) > limit else ranked
            keep_set = set(keep)
            series_of_group = {g: (g if g in keep_set else others_label) for g in ranked}
            series_names = [*keep, others_label] if len(ranked) > limit else keep
            transforms.append({"op": "pivot", "field": o["group_by"], "value": value_names[0], "series": series_names})

        cells: dict[Any, list[_Acc]] = {}
        for key in dim_keys:
            accs = [_Acc(median) for _ in series_names]
            for g, group_accs in groups.get(key, {}).items():
                if series_of_group is not None:
                    accs[series_names.index(series_of_group.get(g, others_label))].merge(group_accs[0])
                else:
                    for m, acc in enumerate(group_accs):
                        accs[m].merge(acc)
            cells[key] = accs

        if top_n:
            n = max(0, math.floor(top_n["n"]))
            by_name = top_n.get("by") or series_names[0]
            if by_name not in series_names:
                raise option_error("topN", f"`by` must name a value field ({', '.join(series_names)})")
            by = series_names.index(by_name)

            def score(key: Any) -> float:
                accs = cells.get(key)
                r = _result(accs[by] if accs else None, fn)
                return -math.inf if r is None else r

            ranked_keys = sorted(dim_keys, key=lambda k: -score(k))
            keep_keys = set(ranked_keys[:n])
            rest = [k for k in dim_keys if k not in keep_keys]
            others = False if top_n.get("others") is False else (top_n.get("others") or others_label)
            dim_keys = ranked_keys[:n]
            if rest and others is not False:
                accs = [_Acc(median) for _ in series_names]
                for key in rest:
                    for s, acc in enumerate(cells.get(key, [])):
                        accs[s].merge(acc)
                cells[others] = accs
                dim_keys.append(others)
                others_row = len(dim_keys) - 1
            record: dict[str, Any] = {"op": "topN", "field": dim, "n": n, "by": by_name}
            if others is not False:
                record["others"] = others
            transforms.append(record)

        value_type = "quantitative" if counting else type_of(measures[0])
        cols = []
        for s, name in enumerate(series_names):
            out = key_for(name)
            if series_of_group is not None:
                meta = {**field_meta(value_names[0], value_type), "label": name}
            elif counting:
                meta = {"type": "quantitative"}
            else:
                meta = labelled(field_meta(name, type_of(name)), name, out)
            if fn == "count":
                meta["type"] = "quantitative"

            def get_cell(i: int, s=s) -> Any:
                accs = cells.get(dim_keys[i])
                v = _result(accs[s] if accs else None, fn)
                return None if v is None else rnd(v)

            cols.append(_Col(name, out, "measure", meta, get_cell))
        work = _Work(
            len(dim_keys),
            [float(k) for k in dim_keys] if ordered else None,
            None if ordered else [str(k) for k in dim_keys],
            cols,
            others_row,
        )

    # ---- 6. sort
    sort = o.get("sort") or ("value-desc" if top_n else "none")
    if sort not in ("none", "index"):
        first_col = next((c for c in work.cols if c.role == "measure"), None)
        if first_col is not None:
            sign = -1 if sort == "value-desc" else 1
            vals = [_num(first_col.get(i)) for i in range(work.n)]
            others_at = work.others

            def sort_key(i: int) -> tuple:
                if i == others_at:
                    return (2, 0.0, i)
                v = vals[i]
                if v != v:
                    return (1, 0.0, i)
                return (0, sign * v, i)

            idx = sorted(range(work.n), key=sort_key)
            work = _pick(work, idx)
            transforms.append({"op": "sort", "by": first_col.out, "order": sort})
    elif sort == "index":
        if not ordered and work.keys is not None:
            keys_now = work.keys
            others_at = work.others
            idx = sorted(range(work.n), key=lambda i: (1, "", i) if i == others_at else (0, keys_now[i], i))
            work = _pick(work, idx)
        transforms.append({"op": "sort", "by": dim_out, "order": "index"})

    # ---- 7. downsample
    points = max(3, math.floor(o.get("points") or 1000))
    ds = o.get("downsample")
    if ds is None:
        ds = "lttb" if chart in LTTB_CHARTS else ("stride" if chart == "scatter" else False)
    method = False if ds is False else (ds if isinstance(ds, str) else ds["method"])
    if method and method not in DOWNSAMPLE_METHODS:
        raise option_error("downsample", f"one of {', '.join(DOWNSAMPLE_METHODS)}")
    envelope = isinstance(ds, dict) and ds.get("envelope") is True
    if envelope and (method != "mean" or chart not in ERRORS_CHARTS):
        raise option_error("downsample", '`envelope` needs the method "mean" and a chart with an `errors` channel (line, bar)')
    range_keys: dict[str, str] | None = None
    if method and work.n > points and (work.x is not None or method == "stride"):
        before = work.n
        measure_cols = [c for c in work.cols if c.role == "measure"]
        if method == "stride":
            work = _pick(work, stride_indices(work.n, points))
        else:
            x = work.x
            ys = [[_num(c.get(i)) for i in range(work.n)] for c in measure_cols]
            if method == "mean":
                buckets = mean_buckets(x, ys, points)
                base = _pick(work, [b["first"] for b in buckets])
                outs = [m.out for m in measure_cols]
                new_cols: list[_Col] = []
                for c in base.cols:
                    if c.out not in outs:
                        new_cols.append(c)
                        continue
                    s = outs.index(c.out)

                    def get_mean(i: int, s=s) -> Any:
                        v = buckets[i]["mean"][s]
                        return None if v is None else rnd(v)

                    new_cols.append(_Col(c.name, c.out, c.role, c.meta, get_mean))
                if envelope:
                    range_keys = {}
                    for s, m in enumerate(measure_cols):
                        out = key_for(f"{m.out}_range")
                        range_keys[m.out] = out

                        def get_range(i: int, s=s) -> Any:
                            b = buckets[i]
                            mean, low, high = b["mean"][s], b["min"][s], b["max"][s]
                            if mean is None or low is None or high is None:
                                return None
                            return [rnd(mean - low), rnd(high - mean)]

                        new_cols.append(
                            _Col(out, out, "range", {"type": "quantitative", "label": f"{m.meta.get('label', m.out)} (range)"}, get_range)
                        )
                work = _Work(base.n, base.x, base.keys, new_cols, base.others)
            else:
                work = _pick(work, series_indices(method, x, ys, points))
        transforms.append({"op": "downsample", "field": dim_out, "method": method, "from": before, "to": work.n})

    # ---- 8. write
    def index_text(v: float) -> Any:
        return format_time(v, granularity, with_ms) if temporal else _plain(v)

    dim_values = [index_text(v) for v in work.x] if work.x is not None else list(work.keys or [])
    dim_meta = labelled(field_meta(dim, dim_type), dim, dim_out)
    if temporal:
        dim_meta["granularity"] = granularity
    fields: dict[str, Any] = {dim_out: dim_meta}
    for c in work.cols:
        fields[c.out] = c.meta
    out_cols: dict[str, list[Any]] = {dim_out: dim_values}
    for c in work.cols:
        out_cols[c.out] = [c.get(i) for i in range(work.n)]
    names = list(out_cols)
    if o.get("layout") == "columns":
        payload_data: dict[str, Any] = {"columns": out_cols}
    else:
        payload_data = {"rows": [{key: out_cols[key][i] for key in names} for i in range(work.n)]}

    measure_out = [c.out for c in work.cols if c.role == "measure"]

    def out_of(name: str) -> str:
        return next((c.out for c in work.cols if c.name == name), name)

    if chart == "scatter":
        encoding: dict[str, Any] = {"x": dim_out, "y": out_of(measures[0])}
        if o.get("size"):
            encoding["size"] = out_of(o["size"])
        if o.get("group"):
            encoding["group"] = out_of(o["group"])
    elif chart in NAME_CHARTS:
        encoding = {"nameKey": dim_out, "valueKey": measure_out[0] if measure_out else ""}
    else:
        encoding = {"index": dim_out, "series": measure_out}
        errors_enc: dict[str, str] = {}
        if not grouping and o.get("errors"):
            for key, field in o["errors"].items():
                errors_enc[out_of(key)] = out_of(field)
        if range_keys:
            errors_enc.update(range_keys)
        if errors_enc:
            encoding["errors"] = errors_enc

    aggregates: dict[str, Any] = {}
    if o.get("aggregates") is not False and measures:
        given_aggs = hints.get("aggregates")
        for m, name in enumerate(measures):
            out = next((c.out for c in work.cols if c.name == name), None) or safe_key(name)
            if given_aggs is not None:
                aggregates[out] = given_aggs[name]
                continue
            acc = measure_accs[m]
            aggregates[out] = {
                "count": acc.count,
                "sum": rnd(acc.sum),
                "min": rnd(acc.min) if acc.count else None,
                "max": rnd(acc.max) if acc.count else None,
                "mean": rnd(acc.sum / acc.count) if acc.count else None,
            }

    meta: dict[str, Any] = {
        "fields": fields,
        "rows": work.n,
        "sourceRows": hints.get("source_rows", source_rows),
        "transforms": transforms,
        "generator": GENERATOR,
    }
    if extent:
        e = (floor_time(extent[0], time_unit), floor_time(extent[1], time_unit)) if time_unit else extent
        meta["extent"] = [index_text(e[0]), index_text(e[1])]
    if window_out:
        meta["window"] = [index_text(window_out[0]), index_text(window_out[1])]

    payload: dict[str, Any] = {
        "$schema": SCHEMA_URL,
        "version": PAYLOAD_VERSION,
        "chart": chart,
        "encoding": encoding,
        "data": payload_data,
        "meta": meta,
    }
    if aggregates:
        payload["aggregates"] = aggregates
    if range_keys:
        payload["props"] = {**({"errorStyle": "band"} if chart == "line" else {}), **(o.get("props") or {})}
    elif o.get("props"):
        payload["props"] = dict(o["props"])
    return payload


def _plain(v: float) -> float | int:
    """A number as JSON writes it in JavaScript: whole numbers without ".0"."""
    if isinstance(v, float) and v.is_integer() and abs(v) < 2**53:
        return int(v)
    return v


def _float_or_none(v: Any) -> float | None:
    try:
        return float(v)
    except (TypeError, ValueError):
        return None
