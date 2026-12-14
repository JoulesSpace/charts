"""Large tables take the engine path (partial aggregates, M4) and still agree with the pure builder."""

import math

import duckdb
import numpy as np
import pandas as pd
import polars as pl
import pytest

import charts
from charts import engines

CON = duckdb.connect()
N = 300_000  # above engines.SMALL_ROWS
T0 = np.datetime64("2026-01-01T00:00:00", "ms")


@pytest.fixture(scope="module")
def table():
    rng = np.random.default_rng(3)
    i = np.arange(N)
    value = np.sin(i / 4000) * 20 + rng.normal(0, 1, N)
    value[123_456] = 400.0  # one spike that must survive every reduction
    return pd.DataFrame(
        {
            "time": T0 + i.astype("timedelta64[m]"),
            "value": value,
            "load": rng.uniform(0, 100, N),
            "region": np.array(["North", "South", "East", "West"])[i % 4],
            "shop": np.array([f"Shop {k:02d}" for k in range(30)])[(i * 7) % 30],
        }
    )


@pytest.fixture(scope="module")
def plain(table):
    """The same table as Python lists (epoch ms for the times), for the pure builder."""
    return {
        "time": (table["time"].astype("int64") // 1).astype("float64").tolist(),
        "value": table["value"].tolist(),
        "load": table["load"].tolist(),
        "region": table["region"].tolist(),
        "shop": table["shop"].tolist(),
    }


def frame(table, engine):
    if engine == "pandas":
        return table
    if engine == "polars":
        return pl.from_pandas(table)
    return CON.from_arrow(pl.from_pandas(table).to_arrow())


def pure(plain, **options):
    fields = {**options.pop("fields", {}), "time": {"type": "temporal"}}
    return charts.build_from_columns(plain, {**options, "fields": fields})


def close(a, b):
    if isinstance(a, dict):
        return a.keys() == b.keys() and all(close(a[k], b[k]) for k in a)
    if isinstance(a, list):
        return len(a) == len(b) and all(close(x, y) for x, y in zip(a, b, strict=True))
    if isinstance(a, float) or isinstance(b, float):
        return a is not None and b is not None and math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)
    return a == b


def test_threshold():
    assert engines.SMALL_ROWS < N


@pytest.mark.parametrize("engine", ["pandas", "polars", "duckdb"])
def test_grouped_by_month_and_region(engine, table, plain):
    options = {"chart": "bar", "index": "time", "series": "value", "group_by": "region", "time_unit": "month", "aggregate": "mean"}
    got = charts.build_payload(frame(table, engine), **options)
    want = pure(plain, **options)
    assert close(got["data"], want["data"])
    assert got["meta"]["transforms"] == want["meta"]["transforms"]
    assert got["meta"]["extent"] == want["meta"]["extent"]
    assert close(got["aggregates"], want["aggregates"])
    assert got["meta"]["sourceRows"] == N


@pytest.mark.parametrize("engine", ["pandas", "polars", "duckdb"])
def test_top_shops(engine, table, plain):
    options = {"chart": "bar", "index": "shop", "series": ["load"], "top_n": 5}
    got = charts.build_payload(frame(table, engine), **options)
    want = pure(plain, **options)
    assert close(got["data"], want["data"])
    assert got["data"]["rows"][-1]["shop"] == "Others"


@pytest.mark.parametrize("engine", ["pandas", "polars", "duckdb"])
def test_long_series_is_reduced_in_the_engine(engine, table, plain):
    options = {"chart": "line", "index": "time", "series": ["value"], "points": 500}
    got = charts.build_payload(frame(table, engine), **options)
    rows = got["data"]["rows"]
    assert len(rows) <= 500
    assert max(r["value"] for r in rows) == 400.0  # the spike
    ops = [t["op"] for t in got["meta"]["transforms"]]
    assert ops == ["prereduce", "downsample"]
    assert got["meta"]["transforms"][0]["from"] == N
    want = pure(plain, **options)
    assert got["meta"]["extent"] == want["meta"]["extent"]
    assert got["aggregates"]["value"]["count"] == N
    assert close(got["aggregates"]["value"]["max"], 400.0)


@pytest.mark.parametrize("engine", ["pandas", "polars", "duckdb"])
def test_window(engine, table, plain):
    window = ["2026-02-01T00:00:00Z", "2026-02-02T00:00:00Z"]
    options = {"chart": "line", "index": "time", "series": ["value"], "points": 400, "window": window}
    got = charts.build_payload(frame(table, engine), **options)
    want = pure(plain, **options)
    assert got["meta"]["window"] == want["meta"]["window"] == ["2026-02-01T00:00", "2026-02-02T00:00"]
    assert got["meta"]["transforms"][0] == want["meta"]["transforms"][0]
    rows = got["data"]["rows"]
    assert rows[0]["time"] < "2026-02-01T00:00" < rows[1]["time"]
    assert rows[-1]["time"] > "2026-02-02T00:00"
    assert got["aggregates"]["value"]["count"] == want["aggregates"]["value"]["count"]


def test_median_falls_back_to_reading_the_columns(table, plain):
    options = {"chart": "bar", "index": "region", "series": ["load"], "aggregate": "median"}
    got = charts.build_payload(frame(table, "duckdb"), **options)
    want = pure(plain, **options)
    assert close(got["data"], want["data"])
