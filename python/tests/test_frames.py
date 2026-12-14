"""pandas, Polars and DuckDB give the same payload as the same rows as a list (small tables)."""

import duckdb
import pandas as pd
import polars as pl
import pytest
from conftest import CASES, without_generator

import charts

# columns of mixed types do not fit a Polars or DuckDB column
MIXED = {"types"}


def frame_cases():
    return [c for c in CASES if c[0] not in MIXED]


@pytest.mark.parametrize("name,case,expected", CASES, ids=[c[0] for c in CASES])
def test_pandas(name, case, expected):
    df = pd.DataFrame(case["input"])
    payload = charts.build_payload(df, **charts.options_from_json(case["options"]))
    assert without_generator(payload) == without_generator(expected)


@pytest.mark.parametrize("name,case,expected", frame_cases(), ids=[c[0] for c in frame_cases()])
def test_polars(name, case, expected):
    df = pl.DataFrame(case["input"], strict=False)
    payload = charts.build_payload(df, **charts.options_from_json(case["options"]))
    assert without_generator(payload) == without_generator(expected)


@pytest.mark.parametrize("name,case,expected", frame_cases(), ids=[c[0] for c in frame_cases()])
def test_duckdb(name, case, expected):
    con = duckdb.connect()
    rel = con.from_arrow(pl.DataFrame(case["input"], strict=False).to_arrow())
    payload = charts.build_payload(rel, **charts.options_from_json(case["options"]))
    assert without_generator(payload) == without_generator(expected)


def test_typed_columns_are_read_by_type():
    df = pd.DataFrame(
        {"t": pd.date_range("2026-01-01", periods=4, freq="D", tz="Europe/Berlin"), "v": [1, 2, 3, 4], "ok": [True, False, True, True]}
    )
    payload = charts.build_payload(df, "line", index="t", series=["v"])
    assert payload["meta"]["fields"]["t"] == {"type": "temporal", "granularity": "hour"}
    assert payload["data"]["rows"][0]["t"] == "2025-12-31T23:00"
    rel = duckdb.sql("SELECT DATE '2026-01-01' + INTERVAL (i) MONTH AS d, i * 1.5 AS v FROM range(3) t(i)")
    payload = charts.build_payload(rel, "bar", index="d", series=["v"])
    assert [r["d"] for r in payload["data"]["rows"]] == ["2026-01", "2026-02", "2026-03"]
