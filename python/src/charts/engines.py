"""Builders for pandas, Polars and DuckDB that push the heavy part into the engine.

Small tables (up to `SMALL_ROWS`) are read as they are and go through the pure builder, so a data frame gives the
same payload as the same rows as a list. Large tables never leave the engine as a whole:

- grouped charts (`aggregate`, `time_unit`, `bin`, `group_by`, `top_n`) ask the engine for partial aggregates per
  index key and group (count, sum, min, max), which merge exactly into sums, means, minima, maxima and counts;
- long raw series ask the engine for the first, last, lowest and highest point of every bucket (M4), at most four
  rows per bucket and measure, which the builder then thins out with LTTB or min-max as usual;
- the window, the extent, the step of the points in time and the count/sum/min/max/mean per measure are computed by
  the engine too.

`median`, `first` and `last` cannot be merged from partials: for them the engine filters the window and returns
the needed columns only.

Each engine is imported only when its data arrives; none is a dependency of the package.
"""

from __future__ import annotations

import math
from typing import Any

from .build import ORDERED_TYPES, _roles, build_from_columns, nice_step
from .errors import PayloadError, closest, option_error
from .time import format_time, granularity_of, time_value

SMALL_ROWS = 200_000
MERGEABLE = ("sum", "mean", "min", "max", "count")


def engine_for(data: Any) -> Engine | None:
    """The engine for a data frame or relation, or None for plain Python data."""
    module = type(data).__module__ or ""
    if module.startswith("pandas"):
        return PandasEngine(data)
    if module.startswith("polars"):
        return PolarsEngine(data)
    if module.startswith("duckdb") or module.startswith("_duckdb"):
        return DuckDBEngine(data)
    if module.startswith("pyarrow"):
        import pyarrow as pa  # type: ignore[import-not-found]

        if isinstance(data, pa.Table):
            return PolarsEngine.from_arrow(data) if _has("polars") else PandasEngine(data.to_pandas())
    return None


def _has(module: str) -> bool:
    import importlib.util

    return importlib.util.find_spec(module) is not None


class Engine:
    """What the builder needs from an engine. Points in time travel as epoch milliseconds."""

    def columns(self) -> list[str]: ...
    def rows(self) -> int: ...
    def types(self) -> dict[str, str]: ...
    def fetch(self, fields: list[str], temporal: set[str]) -> dict[str, list[Any]]: ...
    def extent(self, dim: str, temporal: bool) -> tuple[float, float] | None: ...
    def granularity(self, dim: str) -> tuple[str, bool]: ...
    def edges(self, dim: str, temporal: bool, lo: float, hi: float) -> tuple[float, float, int]: ...
    def stats(self, measures: list[str], where: tuple[str, bool, float, float] | None) -> dict[str, dict[str, float]]: ...
    def partials(self, spec: dict[str, Any]) -> dict[str, list[Any]]: ...
    def m4(self, spec: dict[str, Any]) -> dict[str, list[Any]]: ...

    # ---- the orchestration, the same for every engine ----------------------------------------------------------

    def build(self, options: dict[str, Any]) -> dict[str, Any]:
        o = dict(options)
        names = self.columns()
        types = self.types()
        fake = {name: [] for name in names}

        def type_of(key: str) -> str:
            given = (o.get("fields") or {}).get(key, {}).get("type")
            return given or types.get(key) or "nominal"

        if o.get("chart") is None:
            raise option_error("chart", "name a chart")
        roles = _roles(o, fake, type_of)
        dim = roles["dim"]
        measures: list[str] = roles["measures"]
        # name the value fields, so the builder does not look for them among partial columns
        if o["chart"] in ("pie", "radial", "pictogram"):
            if measures and not o.get("value_key"):
                o["value_key"] = measures[0]
        elif o["chart"] != "scatter" and not o.get("series"):
            o["series"] = list(measures)
        used = [dim, *measures, *[e["key"] for e in roles["extras"]], *([o["group_by"]] if o.get("group_by") else [])]
        for field in used:
            if field not in names:
                raise PayloadError(
                    "CHART_E_FIELD_MISSING",
                    {
                        "chart": o["chart"],
                        "prop": roles["dim_prop"] if field == dim else "series",
                        "field": field,
                        "fields": ", ".join(names),
                        "suggestion": closest(field, names),
                    },
                )
        used = list(dict.fromkeys(used))
        dim_type = type_of(dim)
        temporal_fields = {f for f in used if type_of(f) == "temporal"}
        hint_types = {f: types[f] for f in used if f in types}
        n = self.rows()
        fn = o.get("aggregate") or ("count" if o.get("bin") else "sum")
        grouping = bool(o.get("aggregate") or o.get("time_unit") or o.get("bin") or o.get("group_by") or o.get("top_n"))
        ordered = dim_type in ORDERED_TYPES
        if n <= SMALL_ROWS or (grouping and fn not in MERGEABLE) or (not grouping and not ordered):
            return build_from_columns(self.fetch(used, temporal_fields), o, {"types": hint_types})

        temporal = dim_type == "temporal"
        extent = self.extent(dim, temporal) if ordered else None
        granularity = self.granularity(dim) if temporal else None
        window = o.pop("window", None)
        where: tuple[str, bool, float, float] | None = None
        window_transform: dict[str, Any] | None = None
        window_num: tuple[float, float] | None = None
        if window and ordered:
            lo, hi = (_index_number(v, temporal) for v in window)
            if lo > hi:
                lo, hi = hi, lo
            edge_lo, edge_hi, count = self.edges(dim, temporal, lo, hi)
            where = (dim, temporal, edge_lo, edge_hi)
            window_num = (lo, hi)

            def text(v: float) -> Any:
                return format_time(v, granularity[0], granularity[1]) if temporal and granularity else _plain(v)

            window_transform = {"op": "window", "field": dim, "from": text(lo), "to": text(hi), "rows": count}
        elif window:
            raise option_error("window", "needs an index of numbers or points in time")

        stats = self.stats(measures, where) if measures and o.get("aggregates") is not False else None
        aggregates = _round_stats(stats, o.get("digits")) if stats else None
        hints: dict[str, Any] = {"types": hint_types, "source_rows": n, "extent": extent, "granularity": granularity}
        if aggregates is not None:
            hints["aggregates"] = aggregates
        extra_transforms: list[dict[str, Any]] = []
        if window_transform:
            extra_transforms.append(window_transform)

        if grouping:
            spec: dict[str, Any] = {
                "dim": dim,
                "temporal": temporal,
                "group": o.get("group_by"),
                "measures": measures,
                "where": where,
                "ordered": ordered,
            }
            if o.get("time_unit"):
                if not temporal:
                    raise option_error("timeUnit", "needs an index of points in time")
                spec["key"] = ("time", o["time_unit"])
            elif o.get("bin"):
                if not ordered or temporal or extent is None:
                    raise option_error("bin", "needs an index of numbers")
                bin_option = {} if o["bin"] is True else o["bin"]
                step = bin_option.get("step") or nice_step(extent[1] - extent[0], bin_option.get("maxBins") or 20)
                spec["key"] = ("bin", math.floor(extent[0] / step) * step, step)
            else:
                spec["key"] = ("raw",)
            data = self.partials(spec)
            hints["partials"] = True
        else:
            span = (where[2], where[3]) if where else extent
            buckets = max(1, int(o.get("points") or 1000))
            data = self.m4(
                {
                    "dim": dim,
                    "temporal": temporal,
                    "measures": measures,
                    "extras": [e["key"] for e in roles["extras"]],
                    "where": where,
                    "lo": span[0],
                    "hi": span[1],
                    "buckets": buckets,
                }
            )
            rows_in = window_transform["rows"] if window_transform else n
            extra_transforms.append(
                {"op": "prereduce", "field": dim, "method": "m4", "buckets": buckets, "from": rows_in, "to": len(data[dim])}
            )
        payload = build_from_columns(data, o, hints)
        meta = payload["meta"]
        meta["transforms"] = extra_transforms + meta["transforms"]
        if window_num:
            unit = o.get("time_unit")
            gran = unit or (granularity[0] if granularity else "day")
            with_ms = granularity[1] if granularity else False
            meta["window"] = [format_time(v, gran, with_ms) if temporal else _plain(v) for v in window_num]
            # keep the key order of the TypeScript builder: window after extent
            meta["window"] = meta.pop("window")
        return payload


def _index_number(v: Any, temporal: bool) -> float:
    t = time_value(v) if temporal else (float(v) if isinstance(v, (int, float, str)) else None)
    if t is None or not math.isfinite(t):
        raise option_error("window", f'"{v}" is not a position on the index axis')
    return float(t)


def _plain(v: float) -> float | int:
    return int(v) if isinstance(v, float) and v.is_integer() else v


def _round_stats(stats: dict[str, dict[str, float]], digits: int | None) -> dict[str, dict[str, Any]]:
    f = math.pow(10, digits) if digits is not None else None

    def rnd(v: float) -> float:
        return math.floor(v * f + 0.5) / f if f else v

    out = {}
    for name, s in stats.items():
        count = int(s["count"] or 0)
        total = float(s["sum"] or 0.0)
        out[name] = {
            "count": count,
            "sum": rnd(total),
            "min": rnd(float(s["min"])) if count else None,
            "max": rnd(float(s["max"])) if count else None,
            "mean": rnd(total / count) if count else None,
        }
    return out


def _flags_to_granularity(with_ms: bool, minute: bool, hour: bool, day: bool, month: bool, year: bool) -> tuple[str, bool]:
    return granularity_of({"year": year, "month": month, "day": day, "hour": hour, "minute": minute}), with_ms


# ---- DuckDB -------------------------------------------------------------------------------------------------------


def _quote(name: str) -> str:
    return '"' + name.replace('"', '""') + '"'


class DuckDBEngine(Engine):
    """A DuckDB relation (`con.sql("select ...")`, `con.table("t")`, `duckdb.read_parquet(...)`)."""

    def __init__(self, relation: Any) -> None:
        self.rel = relation
        self._types = {name: str(t) for name, t in zip(relation.columns, relation.types, strict=True)}

    def _q(self, sql: str) -> list[tuple]:
        return self.rel.query("src", sql).fetchall()

    def columns(self) -> list[str]:
        return list(self.rel.columns)

    def rows(self) -> int:
        return int(self._q("SELECT count(*) FROM src")[0][0])

    def types(self) -> dict[str, str]:
        out = {}
        for name, t in self._types.items():
            t = t.upper()
            if t == "BOOLEAN":
                out[name] = "boolean"
            elif t.startswith(("TIMESTAMP", "DATE")):
                out[name] = "temporal"
            elif t.startswith(
                (
                    "TINYINT",
                    "SMALLINT",
                    "INTEGER",
                    "BIGINT",
                    "HUGEINT",
                    "UTINYINT",
                    "USMALLINT",
                    "UINTEGER",
                    "UBIGINT",
                    "FLOAT",
                    "DOUBLE",
                    "DECIMAL",
                    "REAL",
                )
            ):
                out[name] = "quantitative"
        return out

    def _x(self, name: str, temporal: bool) -> str:
        col = _quote(name)
        if temporal:
            return f"epoch_ms({self._ts(name)})"
        return f"{col}::DOUBLE"

    def _ts(self, name: str) -> str:
        """A time column as TIMESTAMP (DATE, TIMESTAMP_S/MS/NS from Arrow); time zone aware ones stay as they are."""
        col = _quote(name)
        t = self._types[name].upper()
        return col if "TIME ZONE" in t or t == "TIMESTAMPTZ" else f"{col}::TIMESTAMP"

    def _value(self, name: str) -> str:
        t = self._types[name].upper()
        if t.startswith(("TIMESTAMP", "DATE")):
            return self._x(name, True)
        if t.startswith("DECIMAL") or t == "HUGEINT":
            return f"{_quote(name)}::DOUBLE"
        return _quote(name)

    @staticmethod
    def _where(where: tuple[str, bool, float, float] | None, x: str) -> str:
        return f" AND {x} BETWEEN {where[2]!r} AND {where[3]!r}" if where else ""

    def fetch(self, fields: list[str], temporal: set[str]) -> dict[str, list[Any]]:
        exprs = ", ".join(self._value(f) for f in fields)
        rows = self._q(f"SELECT {exprs} FROM src")
        return {f: [row[i] if not (f in temporal and row[i] is not None) else float(row[i]) for row in rows] for i, f in enumerate(fields)}

    def extent(self, dim: str, temporal: bool) -> tuple[float, float] | None:
        x = self._x(dim, temporal)
        lo, hi = self._q(f"SELECT min({x}), max({x}) FROM src")[0]
        return None if lo is None else (float(lo), float(hi))

    def granularity(self, dim: str) -> tuple[str, bool]:
        x = self._x(dim, True)
        row = self._q(
            f"SELECT bool_and(x % 1000 = 0), bool_and(x % 60000 = 0), bool_and(x % 3600000 = 0), bool_and(x % 86400000 = 0),"
            f" bool_and(x % 86400000 = 0 AND day(to_timestamp(x / 1000)) = 1),"
            f" bool_and(x % 86400000 = 0 AND day(to_timestamp(x / 1000)) = 1 AND month(to_timestamp(x / 1000)) = 1)"
            f" FROM (SELECT {x} AS x FROM src) WHERE x IS NOT NULL"
        )[0]
        no_ms, minute, hour, day, month, year = (bool(v) for v in row)
        return _flags_to_granularity(not no_ms, minute, hour, day, month, year)

    def edges(self, dim: str, temporal: bool, lo: float, hi: float) -> tuple[float, float, int]:
        x = self._x(dim, temporal)
        below, above = self._q(
            f"SELECT max(x) FILTER (WHERE x < {lo!r}), min(x) FILTER (WHERE x > {hi!r}) FROM (SELECT {x} AS x FROM src)"
        )[0]
        edge_lo = float(below) if below is not None else lo
        edge_hi = float(above) if above is not None else hi
        count = self._q(f"SELECT count(*) FROM src WHERE {x} BETWEEN {edge_lo!r} AND {edge_hi!r}")[0][0]
        return edge_lo, edge_hi, int(count)

    def stats(self, measures, where):
        x = self._x(where[0], where[1]) if where else None
        parts = ", ".join(
            f"count({self._value(m)}), sum({self._value(m)}::DOUBLE), min({self._value(m)}::DOUBLE), max({self._value(m)}::DOUBLE)"
            for m in measures
        )
        row = self._q(f"SELECT {parts} FROM src WHERE true{self._where(where, x) if where else ''}")[0]
        return {
            m: {"count": row[4 * i], "sum": row[4 * i + 1], "min": row[4 * i + 2], "max": row[4 * i + 3]} for i, m in enumerate(measures)
        }

    def partials(self, spec):
        dim, temporal = spec["dim"], spec["temporal"]
        x = self._x(dim, temporal) if spec["ordered"] else None
        kind = spec["key"]
        if kind[0] == "time":
            key = f"epoch_ms(date_trunc('{kind[1]}', {self._ts(dim)}))::DOUBLE"
        elif kind[0] == "bin":
            key = f"({kind[1]!r} + floor(({x} - {kind[1]!r}) / {kind[2]!r}) * {kind[2]!r})"
        elif spec["ordered"]:
            key = f"{x}::DOUBLE"
        else:
            key = f"CAST({_quote(dim)} AS VARCHAR)"
        group = f"CAST({_quote(spec['group'])} AS VARCHAR)" if spec["group"] else "''"
        aggs = ", ".join(
            f"count({self._value(m)}), sum({self._value(m)}::DOUBLE), min({self._value(m)}::DOUBLE), max({self._value(m)}::DOUBLE)"
            for m in spec["measures"]
        )
        not_null = f"{_quote(dim)} IS NOT NULL" + (f" AND {_quote(spec['group'])} IS NOT NULL" if spec["group"] else "")
        where = self._where(spec["where"], x) if spec["where"] else ""
        columns = f"{key} AS k, {group} AS g, count(*) AS n" + (f", {aggs}" if aggs else "")
        rows = self._q(f"SELECT {columns} FROM src WHERE {not_null}{where} GROUP BY ALL ORDER BY k, g")
        return _partial_columns(rows, dim, spec)

    def m4(self, spec):
        dim, temporal = spec["dim"], spec["temporal"]
        x = self._x(dim, temporal)
        lo, hi, buckets = spec["lo"], spec["hi"], spec["buckets"]
        span = hi - lo if hi > lo else 1.0
        values = [self._value(m) + "::DOUBLE" for m in spec["measures"]]
        extras = [self._value(e) for e in spec["extras"]]
        picks = ["min(x)", "max(x)"] + [p for i in range(len(values)) for p in (f"arg_min(x, m{i})", f"arg_max(x, m{i})")]
        measure_cols = ", ".join(f"{v} AS m{i}" for i, v in enumerate(values))
        extra_cols = "".join(f", {e} AS e{i}" for i, e in enumerate(extras))
        sql = (
            f"WITH b AS (SELECT {x}::DOUBLE AS x, {measure_cols}{extra_cols},"
            f" least({buckets - 1}, floor((({x}::DOUBLE) - {lo!r}) / {span!r} * {buckets}))::BIGINT AS bucket"
            f" FROM src WHERE {x} BETWEEN {lo!r} AND {hi!r}),"
            f" p AS (SELECT DISTINCT unnest([{', '.join(picks)}]) AS x FROM b GROUP BY bucket)"
            f" SELECT x, {', '.join(f'm{i}' for i in range(len(values)))}{''.join(f', e{i}' for i in range(len(extras)))}"
            f" FROM b WHERE x IN (SELECT x FROM p) ORDER BY x"
        )
        rows = self._q(sql)
        out: dict[str, list[Any]] = {dim: [r[0] for r in rows]}
        for i, m in enumerate(spec["measures"]):
            out[m] = [r[1 + i] for r in rows]
        for i, e in enumerate(spec["extras"]):
            out[e] = [r[1 + len(values) + i] for r in rows]
        return out


def _partial_columns(rows: list[tuple], dim: str, spec: dict[str, Any]) -> dict[str, list[Any]]:
    out: dict[str, list[Any]] = {dim: [r[0] for r in rows], "\0n": [r[2] for r in rows]}
    if spec["group"]:
        out[spec["group"]] = [r[1] for r in rows]
    for i, m in enumerate(spec["measures"]):
        base = 3 + 4 * i
        out[f"{m}\0count"] = [r[base] or 0 for r in rows]
        out[f"{m}\0sum"] = [r[base + 1] if r[base + 1] is not None else 0.0 for r in rows]
        out[f"{m}\0min"] = [r[base + 2] if r[base + 2] is not None else math.inf for r in rows]
        out[f"{m}\0max"] = [r[base + 3] if r[base + 3] is not None else -math.inf for r in rows]
    return out


# ---- pandas -------------------------------------------------------------------------------------------------------


class PandasEngine(Engine):
    """A pandas DataFrame."""

    def __init__(self, df: Any) -> None:
        import pandas as pd  # type: ignore[import-not-found]

        self.pd = pd
        self.df = df
        self._ms: dict[str, Any] = {}

    def columns(self) -> list[str]:
        return [str(c) for c in self.df.columns]

    def rows(self) -> int:
        return len(self.df)

    def types(self) -> dict[str, str]:
        api = self.pd.api.types
        out = {}
        for name in self.df.columns:
            s = self.df[name]
            if api.is_bool_dtype(s):
                out[str(name)] = "boolean"
            elif api.is_datetime64_any_dtype(s):
                out[str(name)] = "temporal"
            elif api.is_numeric_dtype(s):
                out[str(name)] = "quantitative"
        return out

    def _x(self, name: str, temporal: bool):
        import numpy as np  # type: ignore[import-not-found]

        if not temporal:
            return self.df[name].astype("float64").to_numpy()
        if name not in self._ms:
            s = self.df[name]
            if getattr(s.dt, "tz", None) is not None:
                s = s.dt.tz_convert("UTC").dt.tz_localize(None)
            ms = s.astype("datetime64[ms]").astype("int64").astype("float64").to_numpy().copy()
            ms[s.isna().to_numpy()] = np.nan
            self._ms[name] = ms
        return self._ms[name]

    def fetch(self, fields: list[str], temporal: set[str]) -> dict[str, list[Any]]:
        out = {}
        for f in fields:
            if f in temporal and self.pd.api.types.is_datetime64_any_dtype(self.df[f]):
                out[f] = [None if v != v else float(v) for v in self._x(f, True).tolist()]
            else:
                s = self.df[f]
                values = s.astype(object).where(s.notna(), None).tolist()
                out[f] = [None if v is self.pd.NA else v for v in values]
        return out

    def extent(self, dim: str, temporal: bool):
        import numpy as np  # type: ignore[import-not-found]

        x = self._x(dim, temporal)
        if np.isnan(x).all():
            return None
        return float(np.nanmin(x)), float(np.nanmax(x))

    def granularity(self, dim: str):
        import numpy as np  # type: ignore[import-not-found]

        x = self._x(dim, True)
        ms = x[~np.isnan(x)].astype("int64")
        dates = ms.astype("datetime64[ms]")
        days = dates.astype("datetime64[D]")
        first_of_month = days == days.astype("datetime64[M]").astype("datetime64[D]")
        first_of_year = days == days.astype("datetime64[Y]").astype("datetime64[D]")
        day = bool((ms % 86_400_000 == 0).all())
        return _flags_to_granularity(
            not bool((ms % 1000 == 0).all()),
            bool((ms % 60_000 == 0).all()),
            bool((ms % 3_600_000 == 0).all()),
            day,
            day and bool(first_of_month.all()),
            day and bool(first_of_year.all()),
        )

    def edges(self, dim: str, temporal: bool, lo: float, hi: float):
        x = self._x(dim, temporal)
        below = x[x < lo]
        above = x[x > hi]
        edge_lo = float(below.max()) if below.size else lo
        edge_hi = float(above.min()) if above.size else hi
        return edge_lo, edge_hi, int(((x >= edge_lo) & (x <= edge_hi)).sum())

    def _mask(self, where):
        if not where:
            return None
        x = self._x(where[0], where[1])
        return (x >= where[2]) & (x <= where[3])

    def stats(self, measures, where):
        mask = self._mask(where)
        out = {}
        for m in measures:
            s = self.df[m].astype("float64")
            if mask is not None:
                s = s[mask]
            out[m] = {
                "count": int(s.count()),
                "sum": float(s.sum()),
                "min": float(s.min()) if s.count() else None,
                "max": float(s.max()) if s.count() else None,
            }
        return out

    def partials(self, spec):
        import numpy as np  # type: ignore[import-not-found]

        pd = self.pd
        dim = spec["dim"]
        frame = pd.DataFrame(index=self.df.index)
        kind = spec["key"]
        if kind[0] == "time":
            ms = self._x(dim, True)
            ts = pd.Series(pd.to_datetime(ms, unit="ms"), index=self.df.index)
            unit = kind[1]
            if unit in ("day", "hour", "minute", "second"):
                floored = ts.dt.floor({"day": "D", "hour": "h", "minute": "min", "second": "s"}[unit])
            else:
                period = {"year": "Y", "quarter": "Q", "month": "M", "week": "W-SUN"}[unit]
                floored = ts.dt.to_period(period).dt.start_time
            key = floored.astype("datetime64[ms]").astype("int64").astype("float64")
            key[ts.isna()] = np.nan
            frame["k"] = key
        elif kind[0] == "bin":
            x = self._x(dim, False)
            frame["k"] = kind[1] + np.floor((x - kind[1]) / kind[2]) * kind[2]
        elif spec["ordered"]:
            frame["k"] = self._x(dim, spec["temporal"])
        else:
            frame["k"] = self.df[dim].map(_text, na_action="ignore")
        frame["g"] = self.df[spec["group"]].map(_text, na_action="ignore") if spec["group"] else ""
        for i, m in enumerate(spec["measures"]):
            frame[f"m{i}"] = self.df[m].astype("float64")
        mask = self._mask(spec["where"])
        if mask is not None:
            frame = frame[mask]
        frame = frame.dropna(subset=["k", "g"])
        grouped = frame.groupby(["k", "g"], sort=True)
        result = grouped.size().to_frame("n")
        for i in range(len(spec["measures"])):
            col = grouped[f"m{i}"]
            result[f"c{i}"] = col.count()
            result[f"s{i}"] = col.sum()
            result[f"lo{i}"] = col.min()
            result[f"hi{i}"] = col.max()
        result = result.reset_index()
        rows = []
        for r in result.itertuples(index=False):
            vals = list(r)
            row = [vals[0], vals[1], int(vals[2])]
            for i in range(len(spec["measures"])):
                c, s, lo, hi = vals[3 + 4 * i : 7 + 4 * i]
                row += [int(c), float(s), None if lo != lo else float(lo), None if hi != hi else float(hi)]
            rows.append(tuple(row))
        return _partial_columns(rows, dim, spec)

    def m4(self, spec):
        import numpy as np  # type: ignore[import-not-found]

        x = self._x(spec["dim"], spec["temporal"])
        lo, hi, buckets = spec["lo"], spec["hi"], spec["buckets"]
        span = hi - lo if hi > lo else 1.0
        mask = (x >= lo) & (x <= hi)
        idx = np.flatnonzero(mask)
        xs = x[idx]
        bucket = np.minimum(buckets - 1, np.floor((xs - lo) / span * buckets)).astype("int64")
        frame = self.pd.DataFrame({"b": bucket, "x": xs, "i": idx})
        picked = set(frame.loc[frame.groupby("b")["x"].idxmin(), "i"]) | set(frame.loc[frame.groupby("b")["x"].idxmax(), "i"])
        for m in spec["measures"]:
            frame["v"] = self.df[m].astype("float64").to_numpy()[idx]
            valid = frame.dropna(subset=["v"])
            if len(valid):
                picked |= set(valid.loc[valid.groupby("b")["v"].idxmin(), "i"]) | set(valid.loc[valid.groupby("b")["v"].idxmax(), "i"])
        rows = np.array(sorted(picked, key=lambda i: (x[i], i)), dtype="int64")
        out: dict[str, list[Any]] = {spec["dim"]: x[rows].tolist()}
        for m in spec["measures"]:
            out[m] = self.df[m].astype("float64").to_numpy()[rows].tolist()
        for e in spec["extras"]:
            s = self.df[e].iloc[rows]
            out[e] = s.astype(object).where(s.notna(), None).tolist()
        return out


def _text(v: Any) -> str:
    from .build import text_of

    if hasattr(v, "item"):
        v = v.item()
    return text_of(v)


# ---- Polars -------------------------------------------------------------------------------------------------------


class PolarsEngine(Engine):
    """A Polars DataFrame or LazyFrame."""

    def __init__(self, df: Any) -> None:
        import polars as pl  # type: ignore[import-not-found]

        self.pl = pl
        self.lf = df.lazy() if hasattr(df, "lazy") else df
        self.schema = dict(self.lf.collect_schema()) if hasattr(self.lf, "collect_schema") else dict(self.lf.schema)

    @classmethod
    def from_arrow(cls, table: Any) -> PolarsEngine:
        import polars as pl  # type: ignore[import-not-found]

        return cls(pl.from_arrow(table))

    def columns(self) -> list[str]:
        return list(self.schema)

    def rows(self) -> int:
        return int(self.lf.select(self.pl.len()).collect().item())

    def types(self) -> dict[str, str]:
        pl = self.pl
        out = {}
        for name, dtype in self.schema.items():
            if dtype == pl.Boolean:
                out[name] = "boolean"
            elif dtype == pl.Date or isinstance(dtype, pl.Datetime) or dtype == pl.Datetime:
                out[name] = "temporal"
            elif dtype.is_numeric():
                out[name] = "quantitative"
        return out

    def _x(self, name: str, temporal: bool):
        pl = self.pl
        col = pl.col(name)
        if temporal:
            dtype = self.schema[name]
            if isinstance(dtype, pl.Datetime) and getattr(dtype, "time_zone", None):
                col = col.dt.convert_time_zone("UTC").dt.replace_time_zone(None)
            return col.cast(pl.Datetime("ms")).dt.epoch("ms").cast(pl.Float64)
        return col.cast(pl.Float64)

    def _filtered(self, where):
        if not where:
            return self.lf
        x = self._x(where[0], where[1])
        return self.lf.filter((x >= where[2]) & (x <= where[3]))

    def fetch(self, fields: list[str], temporal: set[str]) -> dict[str, list[Any]]:
        exprs = [self._x(f, True).alias(f) if f in temporal else self.pl.col(f) for f in fields]
        return self.lf.select(exprs).collect().to_dict(as_series=False)

    def extent(self, dim: str, temporal: bool):
        x = self._x(dim, temporal)
        lo, hi = self.lf.select(x.min().alias("lo"), x.max().alias("hi")).collect().row(0)
        return None if lo is None else (float(lo), float(hi))

    def granularity(self, dim: str):
        pl = self.pl
        x = self._x(dim, True).cast(pl.Int64)
        ts = x.cast(pl.Datetime("ms"))
        day = (x % 86_400_000 == 0).all()
        row = (
            self.lf.select(
                (x % 1000 == 0).all().alias("s"),
                (x % 60_000 == 0).all().alias("m"),
                (x % 3_600_000 == 0).all().alias("h"),
                day.alias("d"),
                (day & (ts.dt.day() == 1).all()).alias("mo"),
                (day & (ts.dt.day() == 1).all() & (ts.dt.month() == 1).all()).alias("y"),
            )
            .collect()
            .row(0)
        )
        no_ms, minute, hour, day_v, month, year = (bool(v) for v in row)
        return _flags_to_granularity(not no_ms, minute, hour, day_v, month, year)

    def edges(self, dim: str, temporal: bool, lo: float, hi: float):
        pl = self.pl
        x = self._x(dim, temporal)
        below, above = self.lf.select(x.filter(x < lo).max().alias("below"), x.filter(x > hi).min().alias("above")).collect().row(0)
        edge_lo = float(below) if below is not None else lo
        edge_hi = float(above) if above is not None else hi
        count = self.lf.filter((x >= edge_lo) & (x <= edge_hi)).select(pl.len()).collect().item()
        return edge_lo, edge_hi, int(count)

    def stats(self, measures, where):
        pl = self.pl
        exprs = []
        for i, m in enumerate(measures):
            col = pl.col(m).cast(pl.Float64)
            exprs += [col.count().alias(f"c{i}"), col.sum().alias(f"s{i}"), col.min().alias(f"lo{i}"), col.max().alias(f"hi{i}")]
        row = self._filtered(where).select(exprs).collect().row(0)
        return {
            m: {"count": row[4 * i], "sum": row[4 * i + 1], "min": row[4 * i + 2], "max": row[4 * i + 3]} for i, m in enumerate(measures)
        }

    def partials(self, spec):
        pl = self.pl
        dim = spec["dim"]
        kind = spec["key"]
        if kind[0] == "time":
            every = {
                "year": "1y",
                "quarter": "1q",
                "month": "1mo",
                "week": "1w",
                "day": "1d",
                "hour": "1h",
                "minute": "1m",
                "second": "1s",
            }[kind[1]]
            key = self._x(dim, True).cast(pl.Int64).cast(pl.Datetime("ms")).dt.truncate(every).dt.epoch("ms").cast(pl.Float64)
        elif kind[0] == "bin":
            x = self._x(dim, False)
            key = kind[1] + ((x - kind[1]) / kind[2]).floor() * kind[2]
        elif spec["ordered"]:
            key = self._x(dim, spec["temporal"])
        else:
            key = pl.col(dim).map_elements(_text, return_dtype=pl.String) if self.schema[dim] not in (pl.String, pl.Utf8) else pl.col(dim)
        group = pl.col(spec["group"]).cast(pl.String) if spec["group"] else pl.lit("")
        aggs = [pl.len().alias("n")]
        for i, m in enumerate(spec["measures"]):
            col = pl.col(m).cast(pl.Float64)
            aggs += [col.count().alias(f"c{i}"), col.sum().alias(f"s{i}"), col.min().alias(f"lo{i}"), col.max().alias(f"hi{i}")]
        lf = self._filtered(spec["where"]).with_columns(key.alias("__k"), group.alias("__g")).drop_nulls(["__k", "__g"])
        result = lf.group_by(["__k", "__g"]).agg(aggs).sort(["__k", "__g"]).collect()
        return _partial_columns([tuple(r) for r in result.iter_rows()], dim, spec)

    def m4(self, spec):
        pl = self.pl
        x = self._x(spec["dim"], spec["temporal"])
        lo, hi, buckets = spec["lo"], spec["hi"], spec["buckets"]
        span = hi - lo if hi > lo else 1.0
        values = [pl.col(m).cast(pl.Float64).alias(f"m{i}") for i, m in enumerate(spec["measures"])]
        extras = [pl.col(e).alias(f"e{i}") for i, e in enumerate(spec["extras"])]
        base = self.lf.with_columns(x.alias("__x")).filter((pl.col("__x") >= lo) & (pl.col("__x") <= hi))
        base = base.select([pl.col("__x"), *values, *extras]).with_columns(
            pl.min_horizontal(pl.lit(buckets - 1), ((pl.col("__x") - lo) / span * buckets).floor()).cast(pl.Int64).alias("__b")
        )
        picks = [pl.col("__x").min().alias("p0"), pl.col("__x").max().alias("p1")]
        for i in range(len(values)):
            picks += [
                pl.col("__x").get(pl.col(f"m{i}").arg_min()).alias(f"a{i}"),
                pl.col("__x").get(pl.col(f"m{i}").arg_max()).alias(f"z{i}"),
            ]
        picked = base.group_by("__b").agg(picks).collect()
        keep = set()
        for col in picked.columns[1:]:
            keep.update(v for v in picked[col].to_list() if v is not None)
        rows = base.filter(pl.col("__x").is_in(sorted(keep))).sort("__x").collect()
        out: dict[str, list[Any]] = {spec["dim"]: rows["__x"].to_list()}
        for i, m in enumerate(spec["measures"]):
            out[m] = rows[f"m{i}"].to_list()
        for i, e in enumerate(spec["extras"]):
            out[e] = rows[f"e{i}"].to_list()
        return out
