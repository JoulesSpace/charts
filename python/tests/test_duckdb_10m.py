"""Ten million rows in DuckDB become small payloads quickly: the reduction runs inside the database.

Run with `pytest -s tests/test_duckdb_10m.py` to see the timings.
"""

import time

import duckdb
import pytest

import charts

ROWS = 10_000_000


@pytest.fixture(scope="module")
def big():
    con = duckdb.connect()
    started = time.perf_counter()
    # one reading per second for about 116 days: a slow wave, noise, a daily rhythm and four sensors
    con.execute(
        f"""
        CREATE TABLE readings AS
        SELECT TIMESTAMP '2026-01-01' + to_seconds(i) AS time,
               sin(i / 400000.0) * 20 + sin(i / 13751.0) * 5 + (hash(i) % 1000) / 250.0 AS value,
               ['north', 'south', 'east', 'west'][1 + (i % 4)::INTEGER] AS sensor
        FROM range({ROWS}) r(i)
        """
    )
    print(f"\n  made {ROWS:,} rows in {time.perf_counter() - started:.2f} s")
    yield con
    con.close()


def timed(label, fn):
    started = time.perf_counter()
    payload = fn()
    seconds = time.perf_counter() - started
    size = charts.payload_bytes(payload)
    print(f"  {label}: {seconds:.2f} s, {payload['meta']['rows']} rows, {size / 1024:.1f} KB")
    return payload, seconds, size


@pytest.mark.slow
def test_long_line(big):
    rel = big.table("readings")
    payload, seconds, size = timed(
        "line, 1000 points", lambda: charts.build_payload(rel, "line", index="time", series=["value"], points=1000, digits=2)
    )
    assert payload["meta"]["sourceRows"] == ROWS
    assert payload["meta"]["rows"] <= 1000
    assert size < 64 * 1024
    assert seconds < 30
    assert [t["op"] for t in payload["meta"]["transforms"]] == ["prereduce", "downsample"]
    assert payload["aggregates"]["value"]["count"] == ROWS
    charts.validate(payload)


@pytest.mark.slow
def test_daily_mean_per_sensor(big):
    rel = big.table("readings")
    payload, seconds, size = timed(
        "daily mean per sensor",
        lambda: charts.build_payload(
            rel, "line", index="time", series="value", group_by="sensor", time_unit="day", aggregate="mean", digits=3
        ),
    )
    assert payload["encoding"]["series"] == ["north", "west", "east", "south"] or len(payload["encoding"]["series"]) == 4
    assert payload["meta"]["rows"] == 116
    assert size < 32 * 1024
    assert seconds < 30


@pytest.mark.slow
def test_zoom_into_one_hour(big):
    rel = big.table("readings")
    window = ["2026-02-10T12:00:00Z", "2026-02-10T13:00:00Z"]
    payload, seconds, size = timed(
        "zoom to one hour", lambda: charts.build_payload(rel, "line", index="time", series=["value"], points=1000, window=window, digits=2)
    )
    assert payload["meta"]["window"] == ["2026-02-10T12:00:00", "2026-02-10T13:00:00"]
    assert payload["meta"]["transforms"][0]["rows"] == 3603  # 3601 seconds plus one beyond each edge
    assert size < 64 * 1024
    assert seconds < 30


@pytest.mark.slow
def test_arrow_export(big):
    rel = big.table("readings")
    payload = charts.build_payload(rel, "line", index="time", series=["value"], points=1000, digits=2, layout="columns")
    arrow = len(charts.to_arrow(payload))
    print(f"  columns as JSON: {charts.payload_bytes(payload) / 1024:.1f} KB, as Arrow IPC: {arrow / 1024:.1f} KB")
    assert arrow > 0
